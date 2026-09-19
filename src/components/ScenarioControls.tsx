"use client";

import { RotateCcw } from "lucide-react";
import { SCENARIOS } from "@/lib/zones";
import { ScenarioId } from "@/lib/types";

export default function ScenarioControls({
  current,
  busy,
  onSelect,
  onReset,
}: {
  current: ScenarioId;
  busy: boolean;
  onSelect: (s: ScenarioId) => void;
  onReset: () => void;
}) {
  return (
    <div>
      <div className="scenario-grid">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            disabled={busy}
            onClick={() => onSelect(s.id)}
            className={`scenario-option ${current === s.id ? "active" : ""}`}
          >
            <span className="scenario-dot" style={{ background: s.color }} />
            <span>
              <span className="scenario-option-title">{s.label}</span>
              <div className="scenario-option-desc">{s.description}</div>
            </span>
          </button>
        ))}
      </div>

      <button className="btn btn-secondary btn-sm" style={{ width: "100%", marginTop: 14 }} onClick={onReset} disabled={busy}>
        <RotateCcw size={14} /> Reiniciar simulação
      </button>
    </div>
  );
}
