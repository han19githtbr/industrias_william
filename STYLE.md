# STYLE.md — Design System "Vision Studio"

> Extraído da aplicação **processamento-de-imagens** (Pattern Checker AI & CV
> Vision Studio). Documenta cores, tipografia, espaçamento, componentes,
> animações e padrões de layout para replicação em outros projetos
> React/Vite + CSS puro (custom properties).

---

## 1. Filosofia visual

- **Dark-first "cockpit" de dados**: fundo quase preto-azulado, painéis em
  vidro fosco (glassmorphism), acentos em degradê índigo→ciano.
- **Um tema claro completo** existe via atributo `data-theme="light"` na
  `:root`, reaproveitando os mesmos nomes de variável.
- **Tudo é token**: nenhuma cor "crua" é usada nos componentes — só
  `var(--nome-do-token)`. Isso é o que permite trocar de tema/skin sem tocar
  nos componentes.
- **Cards com blur + borda 1px translúcida + sombra grande** é o átomo
  repetido em toda a UI (painel de controle, cards de preview, modais, login).
- **Pílulas (`radius-full`) para tudo que é "estado"**: badges, toggles de
  view, presets, nav superior.
- **Micro-glow**: elementos de destaque (accent) recebem `box-shadow`
  colorido sutil (`--accent-glow`, `--shadow-glow`) em vez de apenas cor.

---

## 2. Tokens (`:root` — tema escuro, padrão)

Copie este bloco para o `globals.css` do novo projeto e ajuste só a matiz do
`--accent-color` se quiser outra cor de marca (mantendo a estrutura).

```css
:root {
  /* Marca / gradientes */
  --accent-color: #6366f1;          /* indigo-500 */
  --accent-color-hover: #4f46e5;    /* indigo-600 */
  --accent-color-dark: #4338ca;     /* indigo-700 */
  --accent-soft: rgba(99, 102, 241, 0.12);
  --accent-soft-hover: rgba(99, 102, 241, 0.2);
  --accent-border: rgba(99, 102, 241, 0.3);
  --accent-glow: 0 0 24px rgba(99, 102, 241, 0.35);

  --gradient-accent: linear-gradient(135deg, #6366f1 0%, #3b82f6 50%, #06b6d4 100%);
  --gradient-card: linear-gradient(180deg, rgba(255,255,255,.04) 0%, rgba(255,255,255,.01) 100%);
  --gradient-button: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  --gradient-button-hover: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);

  /* Cores semânticas de status */
  --status-success: #10b981;  --status-success-soft: rgba(16,185,129,.12);  --status-success-border: rgba(16,185,129,.3);
  --status-warning: #f59e0b;  --status-warning-soft: rgba(245,158,11,.12);  --status-warning-border: rgba(245,158,11,.3);
  --status-danger:  #f43f5e;  --status-danger-soft:  rgba(244,63,94,.12);   --status-danger-border:  rgba(244,63,94,.3);
  --status-info:    #0ea5e9;  --status-info-soft:    rgba(14,165,233,.12);  --status-info-border:    rgba(14,165,233,.3);

  /* Superfícies (dark) */
  --bg-page: #080b11;
  --bg-page-secondary: #0d121c;
  --bg-panel: rgba(18, 24, 38, 0.75);
  --bg-panel-solid: #0f1624;
  --bg-card: rgba(24, 32, 50, 0.6);
  --bg-card-hover: rgba(30, 41, 64, 0.75);
  --bg-card-active: rgba(36, 48, 74, 0.85);
  --bg-input: rgba(15, 22, 35, 0.8);
  --bg-input-focus: rgba(18, 27, 44, 0.95);

  /* Tipografia */
  --text-primary: #f8fafc;
  --text-secondary: #cbd5e1;
  --text-muted: #8292aa;
  --text-subtle: #57657d;
  --heading-color: #ffffff;

  /* Bordas */
  --border-subtle: rgba(255,255,255,.06);
  --border-color: rgba(255,255,255,.1);
  --border-hover: rgba(255,255,255,.2);
  --border-focus: var(--accent-color);

  /* Sombra / elevação */
  --shadow-sm: 0 2px 8px rgba(0,0,0,.25);
  --shadow: 0 10px 28px -4px rgba(0,0,0,.4);
  --shadow-lg: 0 20px 48px -8px rgba(0,0,0,.55);
  --shadow-glow: 0 0 20px rgba(99,102,241,.25);
  --glow-accent: 0 0 0 3px var(--accent-soft);

  /* Raios */
  --radius-xs: 6px;   --radius-sm: 10px; --radius-md: 14px;
  --radius: 16px;     --radius-lg: 22px; --radius-xl: 28px;
  --radius-full: 9999px;

  /* Transições */
  --transition-fast: 140ms cubic-bezier(.4,0,.2,1);
  --transition: 220ms cubic-bezier(.4,0,.2,1);
  --transition-slow: 350ms cubic-bezier(.4,0,.2,1);

  --backdrop-blur: blur(16px);
}
```

### Tema claro (`:root[data-theme='light']`)

Só reescreve marca, superfícies, texto, bordas e sombras — status e raios
ficam iguais:

```css
:root[data-theme='light'] {
  --accent-color: #4f46e5;
  --accent-color-hover: #4338ca;
  --accent-color-dark: #3730a3;
  --accent-soft: rgba(79, 70, 229, .08);
  --gradient-accent: linear-gradient(135deg, #4f46e5 0%, #2563eb 50%, #0891b2 100%);
  --gradient-card: linear-gradient(180deg, rgba(255,255,255,.9) 0%, rgba(248,250,252,.9) 100%);

  --bg-page: #f8fafc;
  --bg-panel-solid: #ffffff;
  --bg-card: rgba(255,255,255,.9);
  --bg-input: #f1f5f9;

  --text-primary: #0f172a;
  --text-secondary: #334155;
  --text-muted: #64748b;
  --heading-color: #090d16;

  --border-color: rgba(15,23,42,.1);
  --shadow: 0 10px 25px -3px rgba(15,23,42,.08);
}
```

---

## 3. Paleta visual (referência rápida)

| Papel | Hex / valor | Uso |
|---|---|---|
| Accent primário | `#6366f1` (indigo) | botões, ícones ativos, foco |
| Accent secundário no gradiente | `#3b82f6` → `#06b6d4` | gradiente de marca (3 paradas) |
| Sucesso | `#10b981` | badges "ativo/online", toggles ligados |
| Aviso | `#f59e0b` | alertas leves |
| Perigo | `#f43f5e` | erros, ações destrutivas |
| Info | `#0ea5e9` | dicas informativas |
| Fundo página | `#080b11` | quase preto com leve azul |
| Painel sólido | `#0f1624` | cards/áreas sólidas (modais, login) |
| Texto primário | `#f8fafc` | quase branco |
| Texto muted | `#8292aa` | legendas, metadados |

**Gradiente de marca** (usado em logo, botão primário, título em destaque):
`linear-gradient(135deg, #6366f1 0%, #3b82f6 50%, #06b6d4 100%)` — índigo →
azul → ciano, 135°.

---

## 4. Tipografia

Três famílias via Google Fonts, cada uma com um papel fixo:

```css
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap');
```

| Fonte | Papel | Onde |
|---|---|---|
| **Plus Jakarta Sans** | Corpo / UI geral | `body`, parágrafos, labels |
| **Space Grotesk** | Títulos (`h1`–`h6`) | headers, nomes de seção, números grandes |
| **JetBrains Mono** | Rótulos técnicos / "kicker" | eyebrows uppercase, badges de status, timestamps, `code` |

Regras de heading:
```css
h1, h2, h3, h4, h5, h6 {
  font-family: 'Space Grotesk', 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.02em; /* tracking negativo = look "moderno" */
}
```

Padrão de **título hero com destaque em gradiente** (visto na tela de
login):
```css
.login-intro h1 { font-size: clamp(2.7rem, 5vw, 4.5rem); letter-spacing: -.055em; line-height: .98; }
.login-intro h1 em {
  font-style: normal;
  color: transparent;
  background: var(--gradient-accent);
  background-clip: text;
  -webkit-background-clip: text;
}
```

Padrão de **"eyebrow" / kicker** (rótulo pequeno mono acima de um título):
```css
.eyebrow, .login-kicker {
  font: 700 .72rem 'JetBrains Mono', monospace;
  text-transform: uppercase;
  letter-spacing: .05em–.08em;
  color: var(--text-muted); /* ou --accent-color para destaque */
}
```

`html { font-size: 15px; }` — base ligeiramente menor que o padrão de 16px,
todo o resto é `rem` relativo a isso.

---

## 5. Fundo de página (assinatura visual)

O fundo não é uma cor sólida: é a cor base + 3 gradientes radiais suaves
simulando luz ambiente, fixos no scroll:

```css
body {
  background-color: var(--bg-page);
  background-image:
    radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99, 102, 241, 0.15), transparent),
    radial-gradient(circle at 100% 0%, rgba(6, 182, 212, 0.08), transparent 40%),
    radial-gradient(circle at 0% 100%, rgba(99, 102, 241, 0.06), transparent 40%);
  background-attachment: fixed;
}
```
No tema claro, as mesmas posições com opacidades ~metade.

Em telas de destaque (login) soma-se um **grid pontilhado** sutil com máscara
de fade:
```css
.login-shell::before {
  content: '';
  position: absolute; inset: 0; opacity: .24;
  background-image:
    linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: linear-gradient(to bottom, black, transparent 85%);
}
```
e círculos decorativos ("orbits") posicionados fora da viewport:
```css
.login-orbit { position: absolute; border: 1px solid rgba(99,102,241,.18); border-radius: 50%; }
.login-orbit-one { width: 520px; height: 520px; top: -300px; right: -150px; }
.login-orbit-two { width: 380px; height: 380px; bottom: -240px; left: -150px; border-color: rgba(6,182,212,.15); }
```

---

## 6. Componentes-padrão

### 6.1 Painel / Card de vidro (glassmorphism)

O bloco base reutilizado em painel de controle, cards de erro, spinner,
preview:

```css
.card-base {
  background: var(--bg-panel);            /* ou --bg-card para cards internos */
  backdrop-filter: var(--backdrop-blur);  /* blur(16px) */
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);        /* 22px em containers grandes */
  box-shadow: var(--shadow);
  animation: rise-in 400-450ms ease both; /* entra subindo + fade */
}
```

Cabeçalho de card padrão: título (Space Grotesk, 1.25rem) + ícone accent à
esquerda + "eyebrow" acima do título + badge de status à direita, com
`border-bottom: 1px solid var(--border-color)` separando do corpo.

### 6.2 Botões

```css
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 12px 16px;
  border-radius: var(--radius-sm); /* 10px */
  font-size: .92rem; font-weight: 700;
  border: 1px solid transparent;
  transition: transform var(--transition-fast), background var(--transition-fast),
              border-color var(--transition-fast), box-shadow var(--transition-fast);
}
.btn:active:not(:disabled) { transform: scale(.98); }
.btn:disabled { opacity: .45; cursor: not-allowed; }

.btn-primary {
  background: var(--gradient-button);
  color: #fff;
}
.btn-primary:hover:not(:disabled) {
  background: var(--gradient-button-hover);
  box-shadow: var(--shadow-glow);
}

.btn-secondary {
  background: var(--bg-card);
  color: var(--text-primary);
  border-color: var(--border-color);
}
.btn-secondary:hover:not(:disabled) {
  border-color: var(--accent-color);
  color: var(--accent-color);
  background: var(--accent-soft);
}
```
Botão de destaque extra (CTA principal, ex. login): soma sombra colorida
própria (`box-shadow: 0 8px 22px rgba(79,70,229,.26)`) e sobe 2px no hover
(`transform: translateY(-2px)`).

Botões ícone-apenas (ações de card): quadrado `border-radius: var(--radius-sm)`,
fundo `--bg-card`, hover `--bg-card-hover`; variante `.danger` usa
`--status-danger-soft` no hover.

### 6.3 Badges e pílulas

- **Badge de status** (ex. "conectado"): fundo `--status-success-soft`,
  borda `--status-success-border`, texto na cor do status, `radius-full`,
  com um `.badge-dot` (6px, bolinha colorida com glow) à esquerda do texto.
- **Pílula neutra** (preset, formato de arquivo): fundo `--bg-input` ou
  `--bg-card`, `radius-full`, hover vira `--accent-soft` + texto/borda accent.
- **Value pill** (valor numérico de um slider): fundo `--accent-soft`,
  `radius-full`, texto accent, fonte mono.

### 6.4 Inputs, sliders e toggles

- **Input de texto**: fundo `--bg-input`, borda `--border-color`,
  `radius-xs` (6px), foco troca borda para `--accent-color` +
  `box-shadow: var(--glow-accent)` (anel suave de 3px na cor accent).
- **Slider (`range`)**: trilho `--bg-input` com `radius-full`; thumb
  circular na `--accent-color` com glow (`box-shadow: 0 0 8px rgba(99,102,241,.6)`).
- **Toggle/checkbox custom**: pílula `radius-full`, fundo `--bg-input`,
  bolinha interna que desliza; quando marcado, fundo vira `--accent-color`
  e bolinha fica branca.
- **Cartão de opção (mode selector)**: grid de cards clicáveis, estado
  `.active` recebe `box-shadow: 0 0 0 1px var(--accent-color)` (anel fino)
  + fundo `--accent-soft` — sem mudar o layout, só "acende".

### 6.5 Dropzone (upload de arquivo)

```css
.upload-area {
  border: 2px dashed var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-card);
}
.upload-area:hover,
.upload-area.dragging {
  border-color: var(--accent-color);
  background: var(--accent-soft);
}
```
Ícone central dentro de uma caixa arredondada com fundo `--accent-soft`,
que muda de leve no hover.

### 6.6 Navegação superior (tabs / switcher)

Pílulas horizontais num container com `border-bottom`:
```css
.nav-btn {
  border-radius: var(--radius-full);
  border: 1px solid transparent;
  color: var(--text-muted);
  font-size: .82rem; font-weight: 600;
}
.nav-btn:hover { color: var(--text-primary); background: var(--bg-card-hover); }
.nav-btn.active {
  color: #fff;
  background: var(--gradient-button);
  border-color: var(--accent-border);
  box-shadow: var(--shadow-sm);
}
```

### 6.7 Mensagem de erro / estado vazio

Faixa colorida suave (não card sólido): fundo `--status-danger-soft`, borda
`--status-danger-border`, `radius` (16px), ícone + título em bold na cor do
status + texto secundário em `--text-primary`.

### 6.8 Spinner de carregamento

Círculo giratório com anel de "pulso" atrás:
```css
.spinner {
  border: 3px solid var(--border-subtle);
  border-top: 3px solid var(--accent-color);
  border-right: 3px solid var(--accent-color);
  border-radius: 50%;
  animation: spin .8s cubic-bezier(.5,.1,.4,.9) infinite;
}
.spinner-pulse {
  background: var(--accent-soft);
  border-radius: 50%;
  animation: pulse-glow 2s infinite ease-in-out;
}
```

### 6.9 Tela de login (referência de composição)

Layout de duas colunas (`grid-template-columns: minmax(280px,440px) minmax(340px,430px)`,
`gap: clamp(44px, 9vw, 140px)`):
- **Coluna esquerda**: marca (ícone em box com `--gradient-accent`), kicker
  mono, `h1` gigante com palavra em destaque via gradiente de texto,
  descrição, "signal" (bolinha verde pulsante + texto mono "status: online").
- **Coluna direita**: painel de vidro (`--bg-panel` com gradiente diagonal
  próprio + `backdrop-filter`) contendo o formulário, com o mesmo padrão de
  inputs/botão primário descrito acima.
- Em `max-width: 760px` colapsa para 1 coluna centralizada.

---

## 7. Layout geral da aplicação

- **Container principal**: `max-width: 1480px`, centralizado
  (`margin: 0 auto`), padding lateral generoso (`24px 28px 64px`).
- **Cabeçalho de seção**: logo em caixa `46×46px` com `--gradient-accent` +
  sombra colorida, título ao lado, tudo com `border-bottom` separando do
  conteúdo e animação `rise-in`.
- **Duas colunas**: painel de controle "sticky" (`position: sticky; top: 20px`)
  ao lado de uma área de conteúdo/preview principal — colapsa para 1 coluna
  em telas estreitas.
- **Grades de opções**: `grid-template-columns: repeat(2, minmax(280px, 1fr))`
  para pares de controles, `repeat(3, 1fr)` para trios (ex. modos), caindo
  para `1fr` no mobile.

---

## 8. Movimento / animação

Todas as entradas de card usam uma das duas curvas abaixo — nunca aparecem
"instantâneas":

```css
@keyframes rise-in {   /* entrada padrão de painéis */
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes result-in { /* entrada de resultados/cards de dados */
  from { opacity: 0; transform: scale(.98) translateY(8px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes pulse-glow { /* elementos "vivos" (spinner, sinal online) */
  0%, 100% { box-shadow: 0 0 12px rgba(99,102,241,.2); }
  50%      { box-shadow: 0 0 24px rgba(99,102,241,.45); }
}
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
```

Duração/curva padrão: `220ms cubic-bezier(0.4, 0, 0.2, 1)` para
hover/transições de estado; `350–550ms ease` para entradas de bloco inteiro.
Sempre respeitar `prefers-reduced-motion` (o projeto já zera as animações
nesse caso).

---

## 9. Ícones e assets

- Biblioteca: **lucide-react** (ícones de linha, leves, `size={15–20}`
  tipicamente).
- Ícones "de marca"/destaque ficam dentro de uma caixa arredondada com o
  gradiente de marca e sombra colorida — nunca soltos sobre o fundo.

---

## 10. Checklist para replicar em outro app

1. Importe as 3 fontes do Google Fonts e defina os três papéis
   (corpo / título / mono técnico).
2. Cole o bloco de tokens `:root` (seção 2) e o equivalente
   `data-theme='light'`.
3. Aplique o fundo de página com os 3 radial-gradients + `background-attachment: fixed`.
4. Monte os componentes base primeiro: `.btn` / `.btn-primary` /
   `.btn-secondary`, card de vidro genérico, badge de status, input com
   anel de foco — esses cinco cobrem ~80% da UI.
5. Use `radius-full` para qualquer coisa que represente estado (badge, tab,
   toggle) e `radius-sm/md/lg` para contêineres (10/14/22px).
6. Sempre anime a entrada dos blocos com `rise-in` e transições de hover em
   `var(--transition-fast)`.
7. Troque **só** `--accent-color` + as 3 paradas de `--gradient-accent` se
   quiser uma identidade de cor diferente — o resto do sistema (sombras,
   estados, tipografia) permanece igual.
