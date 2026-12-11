# Indústrias William — Predição e Alerta de Deslizamento de Terra

Sistema web completo e interativo para monitoramento geotécnico, simulação física de encostas, previsão hidrológica de 24 horas, ingestão de telemetria IoT (ESP32-S3) e despacho de alertas multicanal — evoluído a partir do projeto vencedor do **Hackathon Desafio Rocinha 2023**.

A aplicação combina um motor científico de geotecnia e hidrologia, integração meteorológica ao vivo via **Open-Meteo**, recepção real de pacotes IoT via API REST, persistência híbrida (**MongoDB Atlas** ou armazenamento local/serverless em JSON) e um dashboard operacional em tempo real.

---

## 1. Tecnologias Utilizadas

### Stack principal (conforme `package.json`)
- **Next.js `16.3.5`** (App Router, Turbopack e API Route Handlers em `src/app/api/*`)
- **React `19.2.8`** & **React DOM `19.2.8`**
- **TypeScript `^5`**
- **MongoDB Driver oficial (`mongodb` `^7.6.0`)** para persistência em banco de dados NoSQL
- **Recharts `^3.10.1`** para gráficos de tendência (*sparklines* por sensor e gráfico composto de projeção 24h)
- **Lucide React `^1.47.0`** para iconografia da interface
- **CSS puro com Custom Properties** (`src/app/globals.css`, baseado no design system de `STYLE.md`, sem Tailwind)
- **ESLint `^9`** + **`eslint-config-next` `16.3.5`** para análise estática

### Integrações externas e APIs nativas
- **Open-Meteo Forecast API** (`https://api.open-meteo.com/v1/forecast`): temperatura, umidade relativa, vento, precipitação atual e série horária de 24h por coordenadas de cada região, com cache em memória de 5 minutos e modo de contingência (*fallback* offline).
- **Telegram Bot API** (`https://api.telegram.org/bot<token>/sendMessage`): envio real de alertas formatados quando configurado via interface ou variáveis de ambiente.
- **Webhook HTTP (POST JSON)**: integração genérica para disparo real via WhatsApp/automação (ex.: n8n, Make, Zapier ou gateway próprio).
- **Node.js built-ins**: `crypto` (`randomUUID`), `fs/promises`, `os` e `path` para persistência local de contingência.
- **Web Audio API** (no cliente): sirene sonora opcional acionável no dashboard.

---

## 2. O que foi implementado

### 2.1 Motor científico e de simulação (`src/lib/science.ts`, `src/lib/simulation.ts`)
O risco de cada zona é calculado combinando três modelos clássicos da literatura geotécnica/hidrológica:

| Camada | Modelo | Implementação | Peso no Score |
|---|---|---|---|
| **Estabilidade** | Talude infinito com poropressão e sucção matricial simplificada (Skempton & DeLory, 1957; Iverson, 2000) | `safetyFactor()` calcula `FS = [c' + c_s + (γ z cos²β − u) tanφ'] / (γ z sinβ cosβ)` e `u = m γw z cos²β`; `failureProbability()` aplica função logística centrada em `FS = 1,15` | **70%** |
| **Gatilho pluviométrico** | Limiar intensidade–duração de chuva (Caine, 1980) | `caineThreshold()` calcula `I = 14,82 · D^-0,39` e compara com a intensidade atual (`thresholdRatio`) | **20%** |
| **Movimento / Ruptura** | Fluência acelerada e velocidade inversa (Fukuzono, 1985; Voight, 1989) | `forecastFailure()` faz regressão linear de `1/v × t` para estimar o tempo até ruptura (`ttfMin`, em minutos) quando a taxa de inclinação é significativa (`≥ 0,5°/h`, `R² ≥ 0,8`) | **10%** |

- **Classificação do score (`0–100`)**: `baixo` (`< 30`), `moderado` (`30–54`), `alto` (`55–77`) e `critico` (`≥ 78`).
- **Avanço baseado em tempo real decorrido**: a cada requisição ao backend (`GET /api/state`), o motor calcula quantos ciclos de `3s` reais (`1 ciclo = 5 min` simulados, `DT_H = 5/60`) se passaram desde `lastTickAt` e processa o histórico de forma contínua (com limite de *catch-up* de até 30 ciclos por chamada).
- **Cenários climáticos e modo real (`src/lib/zones.ts`)**:
  - **Modo Simulação**: `seco`, `chuva-leve` (5–12 mm/h), `chuva-forte` (24–54 mm/h) e `tempestade` (72–120 mm/h).
  - **Modo Clima Real**: acopla a precipitação em tempo real obtida pela Open-Meteo diretamente na evolução hidrológica das zonas.
- **Confirmação de evento e normalização**: após permanecer 5 ciclos em nível `critico`, o sistema confirma o evento (`evento-confirmado`) e aciona todos os canais + Defesa Civil; quando o risco retorna para `baixo`/`moderado`, emite alerta de normalização.
- **Projeção preditiva de 24h (`projectZone24h`)**: projeta hora a hora a umidade do solo, o Fator de Segurança (`FS`) e o score de risco com base na previsão horária da Open-Meteo e multiplicadores de estresse (`1× Real`, `2× Chuva`, `4× Temporal`).

### 2.2 Regiões monitoradas e zonas geotécnicas (`src/lib/zones.ts`)
O sistema suporta 4 regiões pré-configuradas (cada uma com 6 zonas georreferenciadas esquematicamente, parâmetros geotécnicos individuais `β`, `z`, `c'`, `φ'`, tipo de solo, famílias protegidas, limiar histórico de chuva em 24h e 2 pontos de apoio/evacuação):
- **`rocinha-rj`** — Rocinha · Encosta Sul (Rio de Janeiro/RJ)
- **`petropolis-rj`** — Alto da Serra · Petrópolis (Petrópolis/RJ)
- **`vila-sahy-sp`** — Vila Sahy · São Sebastião (São Sebastião/SP)
- **`morro-cruz-sc`** — Morro da Cruz · Maciço Central (Florianópolis/SC)

Além das zonas padrão, o usuário pode implantar **novas zonas customizadas** diretamente pelo módulo de Estudo de Solo (B2B) (`POST /api/zones`).

### 2.3 Persistência híbrida: MongoDB Atlas + fallback local (`src/lib/mongodb.ts`, `src/lib/localStore.ts`, `src/lib/store.ts`)
- **Modo MongoDB (`storageMode: "mongodb"`)**: quando `MONGODB_URI` está configurada e o cluster está acessível, utiliza o driver oficial `mongodb` (com singleton de conexão) e mantém 4 coleções:
  - `simulation_state` — estado atual da simulação, sensores e histórico recente (até 40 leituras por sensor)
  - `alerts` — histórico de alertas disparados e confirmações de leitura (`acknowledged`)
  - `subscribers` — moradores/contatos cadastrados para recebimento de avisos
  - `app_config` — configuração de despacho real (Telegram / Webhook)
- **Modo Local / Serverless (`storageMode: "local"`)**: quando `MONGODB_URI` não está definida ou falha a conexão, o sistema alterna automaticamente para `localStore.ts`:
  - Em execução local padrão, persiste em `.data/industrias-william-db.json` (ou no caminho definido por `LOCAL_DB_DIR`);
  - Em ambientes *serverless* com sistema de arquivos somente leitura (como `/var/task` na Vercel ou AWS Lambda), grava automaticamente em `os.tmpdir()/industrias-william-data/industrias-william-db.json` e mantém sincronização em cache em memória (`memoryDb`) caso o disco esteja indisponível;
  - Serializa gravações via fila assíncrona resiliente a erros (`writeQueue`).

### 2.4 API REST (`src/app/api/*`)
| Rota | Métodos | Responsabilidade |
|---|---|---|
| `/api/state` | `GET` | Avança a simulação pelo tempo decorrido, busca clima atual (Open-Meteo) e retorna o snapshot completo (`StateResponse`). |
| `/api/scenario` | `POST` | Altera o cenário climático (`scenario`), alterna entre clima real e simulação (`weatherMode`) ou troca a região ativa (`regionId`). |
| `/api/reset` | `POST` | Reinicia a simulação da região atual e limpa o histórico de alertas. |
| `/api/telemetry` | `GET`, `POST` | `GET` retorna exemplo de payload ESP32-S3; `POST` recebe telemetria real de hardware (`sensorId`, `soilMoisture`, `rainfallMm`, `tiltDeg`, `vibrationMmS`, `batteryPct`, `rssiDbm`, `firmwareVersion`), valida `IOT_API_KEY` (se configurada) e recalcula risco e alertas. |
| `/api/zones` | `POST` | Cria e adiciona uma nova zona monitorada com parâmetros geotécnicos personalizados (B2B). |
| `/api/subscribers` | `GET`, `POST`, `DELETE` | Lista, cadastra ou remove moradores/assinantes por zona e canal (`whatsapp`, `telegram`, `sms`). |
| `/api/alerts/ack` | `POST` | Marca um alerta como reconhecido pelo operador (`acknowledgedBy`). |
| `/api/alerts/config` | `POST` | Salva credenciais/configurações de despacho real (Telegram Bot Token, Chat ID, Webhook URL, ativação e nível mínimo `alto`/`critico`). |
| `/api/alerts/test` | `POST` | Dispara um alerta de teste no pipeline de notificações e registra o resultado por canal (`enviado`, `simulado` ou `erro`). |

### 2.5 Interface e páginas (`src/app/*`, `src/components/*`, `src/hooks/useSimulation.ts`)
- **`/` (`src/app/page.tsx`)**: landing page com apresentação da solução, métricas principais, diagrama animado de arquitetura (`ArchitectureDiagram.tsx`), fotos reais do desafio/protótipo/equipe (`public/images/*`) e roadmap do projeto.
- **`/sobre` (`src/app/sobre/page.tsx`)**: apresentação completa do pitch original do Hackathon Desafio Rocinha 2023 (Desafio, Solução, Hardware, Público-alvo, Roadmap e Modelo de Negócio).
- **`/dashboard` (`src/app/dashboard/page.tsx`)**: central operacional em tempo real com *polling* a cada 3 segundos (`useSimulation.ts`), indicador de armazenamento ativo (`MongoDB Atlas` ou `Persistência Local`), controle de sirene sonora no navegador, `GlobalBanner` de emergência e 4 abas:
  1. **Monitoramento ao vivo**: cards de resumo, medidor semicircular (`RiskGauge.tsx`), controles de região/clima/cenário (`ScenarioControls.tsx`), mapa topográfico SVG interativo com rotas e pontos de apoio (`TerrainMap.tsx`), inspetor de zona (`ZoneInspector.tsx`) com perfil geotécnico em corte transversal (`SlopeCrossSection.tsx`), grid de sensores (`SensorCard.tsx` + `SensorSparkline.tsx`), diagrama de pipeline e feed de alertas com reconhecimento (`AlertFeed.tsx`).
  2. **Previsão 24h & Hidrologia**: painel `Forecast24hPanel.tsx` com gráfico `ComposedChart` (`recharts`) de chuva × score de risco para 24h, simulação de multiplicadores de chuva e gráfico log-log do limiar de Caine (`ThresholdChart.tsx`).
  3. **Estudo de Solo (B2B)**: laboratório interativo (`SoilStudyLab.tsx`) com *presets* de solo, sliders de declividade/profundidade/coesão/atrito/saturação/chuva, cálculo instantâneo de `FS`, poropressão e probabilidade de ruptura, visualização em corte (`SlopeCrossSection.tsx`), parecer técnico automático, exportação de CSV, impressão de laudo e implantação direta da zona no monitoramento ao vivo.
  4. **Hardware ESP32 & Avisos**: painel `HardwareAndAlertsPanel.tsx` para envio de pacote IoT simulado para `/api/telemetry`, visualização do contrato JSON do ESP32-S3, configuração de despacho real via Telegram/Webhook, disparo de alerta de teste e cadastro comunitário de moradores.

---

## 3. Estrutura de Pastas

```text
public/
  images/                       # Imagens do protótipo ESP32, desafio e equipe
src/
  app/
    layout.tsx                  # Layout raiz (Header + Footer + metadados)
    globals.css                 # Design system completo (tokens, tema escuro, layout responsivo)
    page.tsx                    # Landing page (/)
    sobre/page.tsx              # Pitch completo (/sobre)
    dashboard/page.tsx          # Central de monitoramento em tempo real (/dashboard)
    api/
      state/route.ts            # GET  - estado atual e avanço da simulação
      scenario/route.ts         # POST - troca de cenário, modo climático ou região
      reset/route.ts            # POST - reinicialização da simulação
      telemetry/route.ts        # GET/POST - ingestão IoT ESP32-S3
      zones/route.ts            # POST - criação de zona monitorada customizada
      subscribers/route.ts      # GET/POST/DELETE - gestão de moradores inscritos
      alerts/ack/route.ts       # POST - reconhecimento de alerta pelo operador
      alerts/config/route.ts    # POST - configuração de despacho real (Telegram/Webhook)
      alerts/test/route.ts      # POST - envio de alerta de teste
  components/                   # Componentes de UI, gráficos SVG/Recharts e painéis
  hooks/
    useSimulation.ts            # Hook de polling (/api/state) e mutações da central
  lib/
    types.ts                    # Tipagens TypeScript compartilhadas
    zones.ts                    # 4 regiões, 24 zonas padrão, pontos de apoio e 4 cenários
    science.ts                  # Modelos físicos (talude infinito, Caine, velocidade inversa, 24h)
    simulation.ts               # Motor de simulação e ingestão de telemetria de hardware
    weather.ts                  # Cliente Open-Meteo com cache e fallback offline
    alerts.ts                   # Despacho de alertas (Telegram Bot API, Webhook HTTP e simulado)
    mongodb.ts                  # Conexão singleton e coleções MongoDB
    localStore.ts               # Persistência local/serverless (.data ou os.tmpdir) + fallback em memória
    store.ts                    # Camada unificada de persistência e regras de negócio
```

---

## 4. Executando Localmente

### 4.1 Pré-requisitos
- **Node.js 20+** (compatível com Next.js 16)
- **Opcional:** conta gratuita no [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) (sem `MONGODB_URI`, o projeto funciona normalmente usando `localStore.ts` em `.data/industrias-william-db.json`).

### 4.2 Variáveis de ambiente (`.env.local`)
Todas as variáveis abaixo são opcionais para execução local com fallback local:

```dotenv
# Persistência (opcional: sem ela, usa .data/industrias-william-db.json localmente)
MONGODB_URI="mongodb+srv://USUARIO:SENHA@cluster.xxxxx.mongodb.net/?retryWrites=true&w=majority"
MONGODB_DB="industrias_william"

# Diretório customizado para o JSON local (opcional)
LOCAL_DB_DIR=""

# Autenticação opcional para o endpoint POST /api/telemetry (ESP32-S3)
IOT_API_KEY="sua-chave-iot"

# Despacho real de alertas (opcional — também configurável pela aba "Hardware ESP32 & Avisos")
TELEGRAM_BOT_TOKEN=""
TELEGRAM_CHAT_ID=""
ALERT_WEBHOOK_URL=""
```

### 4.3 Instalação e scripts disponíveis

```bash
npm install
npm run dev
```

Scripts definidos em `package.json`:
- `npm run dev` — inicia o servidor de desenvolvimento (`next dev`) em `http://localhost:3000`
- `npm run build` — gera o build de produção (`next build`)
- `npm run start` — executa o build de produção (`next start`)
- `npm run lint` — executa a verificação ESLint (`eslint`)

---

## 5. Deploy na Vercel

1. Importe o repositório na [Vercel](https://vercel.com) (o framework Next.js é detectado automaticamente).
2. **(Recomendado para produção)** Em **Environment Variables**, configure `MONGODB_URI` e `MONGODB_DB`, e libere `0.0.0.0/0` em **Network Access** no MongoDB Atlas para permitir conexões das funções serverless.
   - Caso `MONGODB_URI` não seja configurada, a aplicação continuará funcionando utilizando `/tmp/industrias-william-data/industrias-william-db.json` (via `os.tmpdir()`), porém os dados serão efêmeros entre *cold starts* e não compartilhados entre múltiplas instâncias serverless.
3. Opcionalmente, adicione `IOT_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` e `ALERT_WEBHOOK_URL`.
4. Faça o deploy.

---

## 6. Escopo e Limitações Científicas

- Os parâmetros geotécnicos das zonas pré-cadastradas são representativos de solos residuais/coluviais para fins de demonstração e não substituem ensaios de campo ou laudos geotécnicos locais.
- A hidrologia utiliza acoplamento simplificado de drenagem/saturação e sucção matricial aparente, sem modelagem transiente 1D/2D de fluxo subterrâneo.
- Antes de qualquer uso operacional em campo, os limiares de chuva e de Fator de Segurança devem ser calibrados com histórico local e validados junto à Defesa Civil.

---

**Indústrias William** — *changing the world for a better future.*  
Projeto vencedor do Hackathon Desafio Rocinha 2023.
