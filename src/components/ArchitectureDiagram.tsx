const NODES = [
  { id: "sensores", x: 30, y: 148, w: 170, h: 64, label: "Sensores ESP32-S3", sub: "umidade · inclinação · vibração" },
  { id: "db", x: 315, y: 36, w: 165, h: 58, label: "Base de dados", sub: "MongoDB / histórico" },
  { id: "model", x: 315, y: 116, w: 165, h: 58, label: "Modelo inteligente", sub: "FS · Caine · Voight" },
  { id: "weather", x: 315, y: 196, w: 165, h: 58, label: "Dados meteorológicos", sub: "Open-Meteo tempo real" },
  { id: "alert", x: 315, y: 276, w: 165, h: 58, label: "Sistema de aviso (APIs)", sub: "WhatsApp · Telegram · SMS" },
  { id: "dash", x: 590, y: 148, w: 180, h: 66, label: "Central de monitoramento", sub: "dashboard + evacuação" },
];

const EDGES: Array<{ from: string; to: string }> = [
  { from: "sensores", to: "db" },
  { from: "sensores", to: "model" },
  { from: "sensores", to: "weather" },
  { from: "model", to: "alert" },
  { from: "weather", to: "model" },
  { from: "db", to: "dash" },
  { from: "model", to: "dash" },
  { from: "weather", to: "dash" },
  { from: "alert", to: "dash" },
];

function node(id: string) {
  return NODES.find((n) => n.id === id)!;
}

function edgePath(from: string, to: string) {
  const a = node(from);
  const b = node(to);
  if (from === "weather" && to === "model") {
    const cx = a.x + a.w / 2;
    return `M ${cx} ${a.y} L ${cx} ${b.y + b.h}`;
  }
  const startX = a.x + a.w;
  const startY = a.y + a.h / 2;
  const endX = b.x;
  const endY = b.y + b.h / 2;
  const midX = (startX + endX) / 2;
  return `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
}

export default function ArchitectureDiagram({ alertActive = false }: { alertActive?: boolean }) {
  return (
    <svg viewBox="0 0 800 364" className="arch-diagram" role="img" aria-label="Diagrama de arquitetura do sistema">
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Container Cloud envolvendo os 4 serviços centrais (conforme Slide 5) */}
      <rect
        x="292"
        y="12"
        width="211"
        height="338"
        rx="18"
        fill="rgba(99, 102, 241, 0.04)"
        stroke="rgba(99, 102, 241, 0.25)"
        strokeDasharray="5 4"
      />
      <text x="397" y="28" textAnchor="middle" className="arch-node-sub" style={{ fill: "var(--accent-color)" }}>
        CLOUD · PROCESSAMENTO
      </text>

      {EDGES.map((e, i) => {
        const d = edgePath(e.from, e.to);
        const speed = alertActive ? 1.8 + (i % 3) * 0.35 : 3.0 + (i % 3) * 0.55;
        const isAlertEdge = e.to === "alert" || e.from === "alert";
        return (
          <g key={i}>
            <path d={d} className="arch-path" />
            <circle
              r="3.6"
              className="arch-dot"
              style={alertActive && isAlertEdge ? { fill: "var(--status-danger)" } : undefined}
              filter="url(#glow)"
            >
              <animateMotion dur={`${speed}s`} repeatCount="indefinite" path={d} begin={`${i * 0.28}s`} />
            </circle>
          </g>
        );
      })}

      {NODES.map((n) => (
        <g key={n.id}>
          <rect
            x={n.x}
            y={n.y}
            width={n.w}
            height={n.h}
            rx="12"
            className="arch-node-box"
            style={
              alertActive && n.id === "alert"
                ? { stroke: "var(--status-danger)", fill: "var(--status-danger-soft)" }
                : undefined
            }
          />
          <text x={n.x + 12} y={n.y + n.h / 2 - 4} className="arch-node-label">
            {n.label}
          </text>
          <text x={n.x + 12} y={n.y + n.h / 2 + 14} className="arch-node-sub">
            {n.sub}
          </text>
        </g>
      ))}
    </svg>
  );
}
