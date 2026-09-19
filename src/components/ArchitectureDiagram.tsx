const NODES = [
  { id: "sensores", x: 40, y: 150, w: 160, h: 60, label: "Sensores de campo", sub: "umidade · inclinação · vibração" },
  { id: "db", x: 320, y: 40, w: 150, h: 56, label: "Base de dados", sub: "MongoDB Atlas" },
  { id: "model", x: 320, y: 118, w: 150, h: 56, label: "Modelo preditivo", sub: "score de risco 0-100" },
  { id: "weather", x: 320, y: 196, w: 150, h: 56, label: "Dados meteorológicos", sub: "chuva acumulada" },
  { id: "alert", x: 320, y: 274, w: 150, h: 56, label: "Sistema de aviso", sub: "WhatsApp · Telegram · SMS" },
  { id: "dash", x: 590, y: 150, w: 170, h: 64, label: "Central de monitoramento", sub: "dashboard em tempo real" },
];

const EDGES: Array<{ from: string; to: string }> = [
  { from: "sensores", to: "db" },
  { from: "sensores", to: "model" },
  { from: "sensores", to: "weather" },
  { from: "model", to: "alert" },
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
  const startX = a.x + a.w;
  const startY = a.y + a.h / 2;
  const endX = b.x;
  const endY = b.y + b.h / 2;
  const midX = (startX + endX) / 2;
  return `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
}

export default function ArchitectureDiagram() {
  return (
    <svg viewBox="0 0 800 360" className="arch-diagram" role="img" aria-label="Diagrama de arquitetura do sistema">
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {EDGES.map((e, i) => {
        const d = edgePath(e.from, e.to);
        return (
          <g key={i}>
            <path d={d} className="arch-path" />
            <circle r="3.4" className="arch-dot" filter="url(#glow)">
              <animateMotion dur={`${3.2 + (i % 3) * 0.6}s`} repeatCount="indefinite" path={d} begin={`${i * 0.35}s`} />
            </circle>
          </g>
        );
      })}

      {NODES.map((n) => (
        <g key={n.id}>
          <rect x={n.x} y={n.y} width={n.w} height={n.h} rx="12" className="arch-node-box" />
          <text x={n.x + 14} y={n.y + n.h / 2 - 4} className="arch-node-label">
            {n.label}
          </text>
          <text x={n.x + 14} y={n.y + n.h / 2 + 14} className="arch-node-sub">
            {n.sub}
          </text>
        </g>
      ))}
    </svg>
  );
}
