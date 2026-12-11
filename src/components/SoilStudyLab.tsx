"use client";

import { useMemo, useState } from "react";
import { Microscope, Download, Printer, PlusCircle, CheckCircle2 } from "lucide-react";
import { SensorState } from "@/lib/types";
import { safetyFactor, failureProbability, caineThreshold, computeRiskScore } from "@/lib/science";
import { riskLevelOf } from "@/lib/simulation";
import SlopeCrossSection from "./SlopeCrossSection";
import RiskBadge from "./RiskBadge";

const SOIL_PRESETS = [
  { label: "Solo residual gnáissico", cohesion: 6, friction: 28, depth: 2.0 },
  { label: "Aterro não compactado", cohesion: 3.5, friction: 25, depth: 1.8 },
  { label: "Colúvio arenoso", cohesion: 4.5, friction: 27, depth: 1.6 },
  { label: "Argila saprolítica", cohesion: 11, friction: 24, depth: 2.6 },
];

export default function SoilStudyLab({
  sensors,
  busy,
  onDeployZone,
}: {
  sensors: SensorState[];
  busy: boolean;
  onDeployZone: (zone: {
    name: string;
    description: string;
    households: number;
    slopeDeg: number;
    depth: number;
    cohesion: number;
    friction: number;
    soilType: string;
    evacuationPoint: string;
  }) => Promise<boolean>;
}) {
  const [name, setName] = useState("Talude Industrial Setor B");
  const [soilType, setSoilType] = useState("Solo residual gnáissico");
  const [slopeDeg, setSlopeDeg] = useState(32);
  const [depth, setDepth] = useState(2.0);
  const [cohesion, setCohesion] = useState(6);
  const [friction, setFriction] = useState(28);
  const [saturationPct, setSaturationPct] = useState(65);
  const [rainIntensity, setRainIntensity] = useState(35);
  const [households, setHouseholds] = useState(85);
  const [deployedOk, setDeployedOk] = useState(false);

  const analysis = useMemo(() => {
    const { fs, u } = safetyFactor({ slopeDeg, depth, cohesion, friction }, saturationPct / 100);
    const pFail = failureProbability(fs) * 100;
    const thrRatio = rainIntensity >= 1 ? rainIntensity / caineThreshold(3) : 0;
    const score = computeRiskScore(fs, thrRatio, fs < 1.15 ? 1.4 : 0.08);
    const level = riskLevelOf(score);
    let recommendation = "Talude estável para as condições ensaiadas. Manter drenagem superficial limpa.";
    if (fs < 1.0) {
      recommendation = "RUPTURA IMINENTE (FS < 1,0): interditar área imediatamente, evacuar ocupações e instalar contenção/drenagem profunda.";
    } else if (fs < 1.3) {
      recommendation = "MARGEM REDUZIDA (1,0 ≤ FS < 1,3): instalar nó sensor ESP32-S3 contínuo, executar drenos sub-horizontais e monitorar poropressão.";
    }
    return { fs, u, pFail, thrRatio, score, level, recommendation };
  }, [slopeDeg, depth, cohesion, friction, saturationPct, rainIntensity]);

  const exportCsv = () => {
    const headers = [
      "zona_id",
      "nome",
      "solo",
      "declividade_deg",
      "profundidade_m",
      "coesao_kPa",
      "atrito_deg",
      "umidade_pct",
      "chuva_acum_mm",
      "poropressao_kPa",
      "fator_seguranca",
      "score_risco",
      "nivel",
      "familias",
    ];
    const rows = sensors.map((s) =>
      [
        s.id,
        `"${s.name}"`,
        `"${s.soilType}"`,
        s.slopeDeg,
        s.depth,
        s.cohesion,
        s.friction,
        s.latest.soilMoisture.toFixed(1),
        s.latest.rainfallAccum.toFixed(1),
        s.latest.porePressure.toFixed(2),
        s.latest.fs.toFixed(3),
        s.latest.riskScore,
        s.latest.riskLevel,
        s.households,
      ].join(",")
    );
    const studyRow = [
      "estudo-b2b",
      `"${name}"`,
      `"${soilType}"`,
      slopeDeg,
      depth,
      cohesion,
      friction,
      saturationPct,
      rainIntensity,
      analysis.u.toFixed(2),
      analysis.fs.toFixed(3),
      analysis.score,
      analysis.level,
      households,
    ].join(",");

    const csv = [headers.join(","), ...rows, studyRow].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `estudo-geotecnico-industrias-william.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeploy = async () => {
    const ok = await onDeployZone({
      name,
      description: `Estudo B2B (${soilType}) · β=${slopeDeg}°, c'=${cohesion} kPa`,
      households,
      slopeDeg,
      depth,
      cohesion,
      friction,
      soilType,
      evacuationPoint: "Ponto de Apoio Corporativo / Defesa Civil",
    });
    if (ok) {
      setDeployedOk(true);
      setTimeout(() => setDeployedOk(false), 4000);
    }
  };

  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <div className="card-base">
        <div className="card-header">
          <div className="card-header-left">
            <div className="card-icon-box"><Microscope size={18} /></div>
            <div>
              <div className="card-title">Estudo de Solo &amp; Estabilidade (B2B)</div>
              <div className="text-muted" style={{ fontSize: ".76rem" }}>
                Análise geotécnica para empresas, obras e prefeituras (Modelo de Talude Infinito)
              </div>
            </div>
          </div>
          <RiskBadge level={analysis.level} />
        </div>

        <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label className="field-label">Nome da área / talude estudado</label>
              <input className="input-text" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="field-label">Famílias / colaboradores na área</label>
              <input
                type="number"
                className="input-text"
                min={1}
                value={households}
                onChange={(e) => setHouseholds(Math.max(1, Number(e.target.value)))}
              />
            </div>
          </div>

          <div>
            <label className="field-label">Presets de solo brasileiro</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
              {SOIL_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={`pill ${soilType === p.label ? "active" : ""}`}
                  onClick={() => {
                    setSoilType(p.label);
                    setCohesion(p.cohesion);
                    setFriction(p.friction);
                    setDepth(p.depth);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <SliderField label="Inclinação β (°)" value={slopeDeg} min={10} max={50} step={1} onChange={setSlopeDeg} />
            <SliderField label="Espessura do solo z (m)" value={depth} min={0.8} max={5.0} step={0.1} onChange={setDepth} />
            <SliderField label="Coesão efetiva c' (kPa)" value={cohesion} min={0} max={25} step={0.5} onChange={setCohesion} />
            <SliderField label="Ângulo de atrito φ' (°)" value={friction} min={15} max={40} step={1} onChange={setFriction} />
            <SliderField label="Saturação / umidade (%)" value={saturationPct} min={10} max={100} step={1} onChange={setSaturationPct} />
            <SliderField label="Chuva de projeto (mm/h)" value={rainIntensity} min={0} max={120} step={1} onChange={setRainIntensity} />
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 6 }}>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={handleDeploy}>
              {deployedOk ? <CheckCircle2 size={16} /> : <PlusCircle size={16} />}
              {deployedOk ? "Zona implantada no mapa!" : "Implantar no monitoramento ao vivo"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={exportCsv}>
              <Download size={16} /> Exportar CSV completo
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
              <Printer size={16} /> Imprimir laudo
            </button>
          </div>
        </div>
      </div>

      <div className="card-base">
        <div className="card-header">
          <div className="card-title">Diagnóstico geotécnico em tempo real</div>
          <span className="mono" style={{ fontSize: ".76rem", color: "var(--accent-color)" }}>
            Score {analysis.score}/100
          </span>
        </div>
        <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <SlopeCrossSection
            slopeDeg={slopeDeg}
            depth={depth}
            saturationPct={saturationPct}
            fs={analysis.fs}
            zoneName={name}
          />

          <div className="phys-strip">
            <div>
              <span>fator de segurança</span>
              <b className={analysis.fs < 1 ? "fs-fail" : analysis.fs < 1.3 ? "fs-warn" : "fs-ok"}>
                {analysis.fs.toFixed(2)}
              </b>
            </div>
            <div>
              <span>poropressão (u)</span>
              <b>{analysis.u.toFixed(1)} kPa</b>
            </div>
            <div>
              <span>prob. de ruptura</span>
              <b>{analysis.pFail.toFixed(1)}%</b>
            </div>
            <div>
              <span>chuva ÷ Caine (3h)</span>
              <b>{analysis.thrRatio.toFixed(2)}×</b>
            </div>
          </div>

          <div className={`study-verdict ${analysis.level}`}>
            <strong>Parecer automático do modelo:</strong>
            <p style={{ marginTop: 4, fontSize: ".84rem" }}>{analysis.recommendation}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="metric">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span className="metric-label">{label}</span>
        <span className="mono" style={{ fontSize: ".78rem", fontWeight: 700, color: "var(--accent-color)" }}>
          {value}
        </span>
      </div>
      <input
        type="range"
        className="range-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
