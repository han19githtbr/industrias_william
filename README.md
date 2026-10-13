# Indústrias William — Predição de Deslizamento de Terra

Simulação real, dinâmica e interativa do sistema de predição e alerta de
deslizamento de terra apresentado no pitch da **Indústrias William**, um dos
seis projetos vencedores do **Hackathon Desafio Rocinha 2023**.

O objetivo deste projeto é dar vida à proposta do pitch: uma rede de sensores
instalados em encostas de risco que alimenta um modelo preditivo, calcula um
score de risco em tempo real e dispara alertas automáticos (WhatsApp,
Telegram, SMS e sirene) antes que um deslizamento aconteça — tudo visível em
um dashboard "debaixo dos panos" para quem quiser entender exatamente como o
sistema pensa a cada segundo.

> **Importante:** como não há hardware físico instalado, este projeto
> implementa um **motor de simulação realista** que gera as leituras dos
> sensores (umidade do solo, chuva acumulada, inclinação e vibração) e as
> persiste de verdade no MongoDB, avançando sozinho com base no tempo real
> decorrido — não são números aleatórios soltos na tela, é um pipeline de
> dados funcionando de ponta a ponta.

---

## 1. O que foi implementado

### 1.1 Motor de simulação (o "cérebro" do sistema)
Arquivo principal: `src/lib/simulation.ts`.

- 6 zonas de encosta fictícias (`src/lib/zones.ts`), cada uma com um sensor
  próprio, grau de declividade e número de famílias na área.
- A cada **ciclo (tick) de ~3 segundos**, cada sensor:
  - recebe um volume de chuva de acordo com o **cenário climático ativo**
    (tempo seco, chuva leve, chuva forte ou tempestade extrema);
  - atualiza **umidade do solo**, **inclinação** e **vibração** com base
    numa física simplificada (a chuva satura o solo, o solo saturado desliza
    a inclinação e a inclinação sob tensão gera vibração);
  - recalcula o **score de risco (0–100)** a partir de uma média ponderada
    dessas quatro variáveis;
  - classifica o risco em `baixo`, `moderado`, `alto` ou `crítico`.
- Quando uma zona sobe para risco **alto** ou **crítico**, o motor gera
  automaticamente um **alerta** com os canais de disparo apropriados
  (WhatsApp → Telegram → SMS → sirene, conforme a gravidade) e um número
  simulado de moradores notificados.
- Se uma zona permanece em risco **crítico** por tempo suficiente, o sistema
  **confirma um deslizamento** naquela zona e aciona um alerta de
  emergência total (todos os canais + Defesa Civil).
- Quando o risco volta a cair, o sistema também dispara um alerta de
  **normalização**.
- Sensores têm ainda **bateria** (que drena mais rápido sob tempestade) e uma
  pequena chance de **perda de sinal**, para dar realismo de IoT em campo.
- A simulação é "preguiçosa": ela não roda em um cron/servidor dedicado —
  toda vez que alguém abre o dashboard (`GET /api/state`), o backend calcula
  quantos ciclos deveriam ter passado desde a última leitura salva e
  processa todos eles de uma vez antes de responder. Isso significa que o
  estado é **persistido de verdade no MongoDB** e evolui mesmo que ninguém
  esteja olhando.

### 1.2 Persistência (MongoDB)
Arquivos: `src/lib/mongodb.ts`, `src/lib/store.ts`.

- Uma coleção `simulation_state` guarda um único documento com o estado
  completo da simulação (todos os sensores, histórico recente de leituras,
  cenário ativo e contador de ciclos).
- Uma coleção `alerts` guarda o histórico de todos os alertas já disparados
  (mais recentes primeiro), usada para alimentar o feed de alertas do
  dashboard.
- A conexão usa um *singleton* de cliente MongoDB reaproveitado entre
  requisições (padrão recomendado para Next.js/serverless).

### 1.3 API (`src/app/api/*`)
- `GET /api/state` — avança a simulação (se necessário) e retorna o
  snapshot atual: sensores, alertas recentes e resumo agregado.
- `POST /api/scenario` — troca o cenário climático ativo (`seco`,
  `chuva-leve`, `chuva-forte`, `tempestade`).
- `POST /api/reset` — reinicia a simulação para o estado inicial (todas as
  zonas em risco baixo) e limpa o histórico de alertas.

### 1.4 Interface (muito visual, conforme pedido)
- **`/` (landing)** — hero com o pitch resumido e um diagrama de
  arquitetura em SVG animado (partículas percorrendo o caminho
  sensores → nuvem → sistema de aviso → central de monitoramento).
- **`/dashboard` (o coração do projeto)**:
  - **Gauge de risco agregado** (arco semicircular animado);
  - **Mapa esquemático da encosta** com pins coloridos por nível de risco
    (pulsando quando crítico);
  - **Cards por sensor** com métricas ao vivo (umidade, chuva, inclinação,
    vibração), barras de progresso e um **sparkline** (gráfico de área) do
    histórico de risco de cada zona, usando `recharts`;
  - **Painel de cenário** para o usuário simular chuva leve → tempestade e
    ver o sistema reagir em tempo real;
  - **Feed de alertas** ao vivo, com canal de disparo (WhatsApp/Telegram/
    SMS/sirene) e número de pessoas notificadas;
  - **Banner global** no topo quando alguma zona atinge risco crítico ou
    tem um deslizamento confirmado;
  - Todo o dashboard faz *polling* de `/api/state` a cada 3 segundos
    (`src/hooks/useSimulation.ts`), então múltiplas pessoas olhando o
    dashboard ao mesmo tempo veem exatamente o mesmo estado (compartilhado
    via MongoDB).
- **`/sobre`** — a proposta completa do pitch original: Desafio, Objetivo,
  Solução, Protótipo do hardware, Público-alvo, Roadmap e Modelo de
  negócio, além da equipe.

### 1.5 Estilo visual
Todo o design segue o design system definido em `STYLE.md` (tema escuro
"cockpit de dados", gradientes roxo/azul/ciano, cards em vidro fosco,
tipografia Space Grotesk + Plus Jakarta Sans + JetBrains Mono, badges de
status semânticas por nível de risco, microanimações de entrada e pulso).
Todo o CSS é puro, com variáveis (`src/app/globals.css`) — sem Tailwind.

---

## 2. Stack técnica

- **Next.js 16** (App Router, TypeScript, Turbopack)
- **MongoDB** (driver oficial `mongodb`) para persistência do estado da
  simulação e do histórico de alertas
- **Recharts** para os gráficos de tendência de risco
- **lucide-react** para os ícones
- CSS puro com custom properties (design system do `STYLE.md`)
- Pronto para deploy na **Vercel**

---

## 3. Estrutura de pastas

```
src/
  app/
    layout.tsx            # layout raiz (header + footer)
    globals.css            # design system completo (tokens + componentes)
    page.tsx                # landing page
    sobre/page.tsx          # pitch completo
    dashboard/page.tsx       # dashboard em tempo real (client component)
    api/
      state/route.ts        # GET — snapshot atual da simulação
      scenario/route.ts      # POST — troca o cenário climático
      reset/route.ts          # POST — reinicia a simulação
  components/                # UI: cards de sensor, mapa, gauge, feed, etc.
  hooks/useSimulation.ts     # polling do estado + ações (scenario/reset)
  lib/
    types.ts                 # tipos compartilhados
    zones.ts                 # definição das 6 zonas e dos cenários climáticos
    simulation.ts             # motor de simulação (física + risco + alertas)
    store.ts                  # camada de persistência (lê/grava no Mongo)
    mongodb.ts                 # conexão singleton com o MongoDB
```

---

## 4. Rodando o projeto localmente

### 4.1 Pré-requisitos
- Node.js 18.18+ (recomendado 20+)
- Uma conta gratuita no [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)

### 4.2 Configurando o MongoDB Atlas (passo a passo)

1. **Crie uma conta / faça login** em
   [cloud.mongodb.com](https://cloud.mongodb.com).
2. **Crie um projeto** (ex.: "Industrias William") se ainda não tiver um.
3. **Crie um cluster gratuito**:
   - Clique em **"Build a Database"**.
   - Escolha o plano **M0 (Free)**.
   - Escolha o provedor/região mais próxima de você (ex.: AWS / São Paulo).
   - Dê um nome ao cluster (ex.: `industrias-william`) e clique em
     **"Create"**.
4. **Crie um usuário de banco de dados**:
   - Em **"Security" → "Database Access"**, clique em **"Add New Database
     User"**.
   - Escolha autenticação por usuário/senha, defina um usuário (ex.:
     `iw_app`) e uma senha forte — **anote a senha**, ela vai para a
     connection string.
   - Em "Database User Privileges", selecione **"Read and write to any
     database"** (suficiente para este projeto).
5. **Libere o acesso de rede**:
   - Em **"Security" → "Network Access"**, clique em **"Add IP Address"**.
   - Para desenvolvimento local, você pode usar seu IP atual.
   - Para o deploy na Vercel funcionar (IPs dinâmicos das funções
     serverless), adicione **`0.0.0.0/0`** ("Allow access from anywhere").
     > Isso é aceitável para este projeto de demonstração; em produção
     > real, prefira Private Endpoints/VPC Peering.
6. **Pegue a connection string**:
   - Vá em **"Database"** → clique em **"Connect"** no seu cluster.
   - Escolha **"Drivers"** → **Node.js**.
   - Copie a string, algo como:
     ```
     mongodb+srv://iw_app:<password>@industrias-william.xxxxx.mongodb.net/?retryWrites=true&w=majority
     ```
   - Substitua `<password>` pela senha criada no passo 4.

### 4.3 Configurando as variáveis de ambiente

Copie o arquivo de exemplo e preencha com os seus dados:

```bash
cp .env.example .env.local
```

```dotenv
# .env.local
MONGODB_URI="mongodb+srv://iw_app:SUASENHA@industrias-william.xxxxx.mongodb.net/?retryWrites=true&w=majority"
MONGODB_DB="industrias_william"
```

> Não é necessário criar a base de dados ou as coleções manualmente — o
> próprio backend as cria automaticamente no primeiro acesso ao dashboard
> (`GET /api/state`).

### 4.4 Instalando e rodando

```bash
npm install
npm run dev
```

Acesse **http://localhost:3000**. Vá até **/dashboard** — na primeira
chamada, o backend vai criar o documento inicial da simulação no MongoDB
(todas as zonas em risco baixo) e a partir daí o dashboard começa a
atualizar sozinho a cada 3 segundos.

Experimente trocar o cenário para **"Tempestade extrema"** no painel
lateral e observe: em poucos ciclos, os cards dos sensores mudam de cor, o
mapa começa a pulsar em vermelho e o feed de alertas se enche de
notificações — exatamente o comportamento descrito no pitch original.

---

## 5. Deploy na Vercel

1. Suba o projeto para um repositório no GitHub/GitLab/Bitbucket.
2. Em [vercel.com](https://vercel.com), clique em **"Add New… → Project"**
   e importe o repositório.
3. Na tela de configuração do projeto, abra **"Environment Variables"** e
   adicione:
   - `MONGODB_URI` → a connection string do seu cluster Atlas
   - `MONGODB_DB` → `industrias_william` (ou o nome que preferir)
4. Clique em **"Deploy"**. O framework é detectado automaticamente como
   Next.js, nenhuma configuração de build adicional é necessária.
5. Depois do primeiro deploy, confirme que o **Network Access** do Atlas
   inclui `0.0.0.0/0` (passo 4.2.5) para que as funções serverless da
   Vercel consigam se conectar ao cluster.

Pronto — o link gerado pela Vercel já serve a landing page, o `/sobre` e o
`/dashboard` funcionando com o MongoDB em produção.

---

## 6. Limitações conhecidas / próximos passos

- Este projeto **simula** as leituras de sensores; não há integração com
  hardware físico (isso ficaria a cargo do firmware do protótipo ESP32
  apresentado no pitch).
- O disparo dos alertas por WhatsApp/Telegram/SMS é **visual/simulado**
  (não envia mensagens reais) — a ideia é demonstrar o fluxo de decisão do
  sistema, não integrar APIs de terceiros nesta etapa.
- O "mapa" é esquemático (curvas de nível ilustrativas), não usa
  coordenadas GPS reais, já que as zonas são fictícias.
- Próximos passos naturais: integrar hardware real via MQTT/HTTP,
  conectar a uma API meteorológica real (ex. INMET/OpenWeather) e plugar
  provedores reais de WhatsApp Business API/Telegram Bot API/SMS.

---

**Indústrias William** — changing the world for a better future.
Projeto vencedor do Hackathon Desafio Rocinha 2023.


---

## v2 — Fundamentação científica

O motor deixou de usar uma soma ponderada linear e passou a combinar três modelos clássicos
(`src/lib/science.ts`). **Ao atualizar, clique em "Reiniciar"** (ou apague a coleção `simulation_state`):
o estado salvo pela v1 não tem os novos campos, e o app o recria sozinho ao detectar isso.

| Camada | Modelo | Papel no risco |
|---|---|---|
| Estabilidade | Talude infinito com poropressão: `FS = [c′ + c_s + (γ z cos²β − u) tanφ′] / (γ z sinβ cosβ)`, `u = m γw z cos²β` (Skempton & DeLory, 1957; Iverson, 2000) | 70% — `P(ruptura)` logística centrada em FS = 1,15 |
| Gatilho | Limiar intensidade–duração `I = 14,82 · D^-0,39` (Caine, 1980; Guzzetti et al., 2008) | 20% — razão `I / limiar` |
| Movimento | Fluência acelerada `dv/dt = A·v²` (Voight, 1989) e previsão por velocidade inversa (Fukuzono, 1985) | 10% — taxa de inclinação; gera o "ruptura estimada em ~X min" |

- Cada zona tem parâmetros geotécnicos próprios (β, z, c′, φ′) em `src/lib/zones.ts`.
- Tempo simulado: 1 ciclo (3 s reais) = 5 min simulados. Intensidades dos cenários: leve 5–12 mm/h, forte 24–54 mm/h, tempestade 72–120 mm/h.
- A umidade do solo (%) é tratada como saturação relativa `m`; a sucção matricial é uma coesão aparente simplificada de até 8 kPa.

**Limitações (honestidade científica):** os parâmetros das zonas são típicos de solos residuais/coluviais, não medidos
em campo; a hidrologia é simplificada (sem infiltração transiente 1D nem fluxo lateral); os limiares de alerta precisam ser
calibrados com histórico local e validados com a Defesa Civil antes de qualquer uso operacional. Isto é uma simulação demonstrativa.

**Referências:** Caine (1980) *Geogr. Ann. A* 62; Fukuzono (1985) *Landslides Symp., Tokyo*; Voight (1989) *Rock Mech. Rock Eng.* 22;
Iverson (2000) *Water Resour. Res.* 36; Guzzetti et al. (2008) *Landslides* 5; Intrieri et al. (2013) *Nat. Hazards Earth Syst. Sci.* 13.
