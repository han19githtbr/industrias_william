import { SensorZoneDef, ScenarioDef } from "./types";

// Zonas fictícias inspiradas em comunidades de encosta — coordenadas são
// posições percentuais sobre o mapa esquemático (TerrainMap), não GPS real.
export const ZONES: SensorZoneDef[] = [
  {
    id: "z1",
    name: "Vila Alta",
    description: "Encosta íngreme na parte mais alta da comunidade, próxima à cabeceira do córrego.",
    x: 22,
    y: 18,
    slope: 0.9,
    households: 340,
  },
  {
    id: "z2",
    name: "Beco do Cascalho",
    description: "Corte de terra exposto por obra antiga, histórico de erosão.",
    x: 46,
    y: 28,
    slope: 0.75,
    households: 210,
  },
  {
    id: "z3",
    name: "Rua das Pedras",
    description: "Trecho médio da encosta, solo argiloso com drenagem precária.",
    x: 68,
    y: 22,
    slope: 0.6,
    households: 480,
  },
  {
    id: "z4",
    name: "Vielas do Mirante",
    description: "Área densamente ocupada em curva de nível acentuada.",
    x: 30,
    y: 52,
    slope: 0.7,
    households: 390,
  },
  {
    id: "z5",
    name: "Baixada do Rio",
    description: "Parte baixa, recebe o escoamento de toda a encosta acima.",
    x: 58,
    y: 66,
    slope: 0.35,
    households: 560,
  },
  {
    id: "z6",
    name: "Ladeira Nova",
    description: "Ocupação recente sobre aterro não compactado.",
    x: 80,
    y: 48,
    slope: 0.8,
    households: 150,
  },
];

export const SCENARIOS: ScenarioDef[] = [
  {
    id: "seco",
    label: "Tempo seco",
    description: "Sem chuva. O solo seca aos poucos e o risco tende a cair.",
    rainfallPerTick: [0, 0.4],
    color: "var(--status-info)",
  },
  {
    id: "chuva-leve",
    label: "Chuva leve",
    description: "Garoa constante. Umidade do solo sobe devagar.",
    rainfallPerTick: [0.8, 2.2],
    color: "var(--status-success)",
  },
  {
    id: "chuva-forte",
    label: "Chuva forte",
    description: "Temporal de intensidade alta. Risco sobe rápido nas zonas mais íngremes.",
    rainfallPerTick: [3.5, 6.5],
    color: "var(--status-warning)",
  },
  {
    id: "tempestade",
    label: "Tempestade extrema",
    description: "Volume de chuva crítico em curto período — cenário de alerta máximo.",
    rainfallPerTick: [7, 12],
    color: "var(--status-danger)",
  },
];
