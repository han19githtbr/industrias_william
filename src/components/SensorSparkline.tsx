"use client";

import { useId } from "react";
import { AreaChart, Area, ResponsiveContainer, YAxis } from "recharts";
import { SensorReading, RiskLevel } from "@/lib/types";

const COLOR: Record<RiskLevel, string> = {
  baixo: "#0ea5e9",
  moderado: "#f59e0b",
  alto: "#fb923c",
  critico: "#f43f5e",
};

export default function SensorSparkline({ history, level }: { history: SensorReading[]; level: RiskLevel }) {
  const data = history.map((h) => ({ risco: h.riskScore }));
  const color = COLOR[level];
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradId = `spark-${level}-${reactId}`;

  return (
    <div className="sparkline-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.45} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis domain={[0, 100]} hide />
          <Area
            type="monotone"
            dataKey="risco"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradId})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
