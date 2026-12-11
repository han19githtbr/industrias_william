import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Radio,
  ShieldAlert,
  Target,
  Cpu,
  Users2,
  Building2,
  CheckCircle2,
  CloudRain,
  BellRing,
} from "lucide-react";
import ArchitectureDiagram from "@/components/ArchitectureDiagram";

const ROADMAP = [
  { step: 1, title: "Dispositivo de coleta", desc: "PCB própria com ESP32-S3-WROOM-1, umidade, inclinação e vibração.", done: true },
  { step: 2, title: "Coleta de dados", desc: "Telemetria contínua via API IoT /api/telemetry para encostas monitoradas.", done: true },
  { step: 3, title: "Modelo inteligente", desc: "Talude infinito + Limiar de Caine (1980) + Velocidade inversa + previsão 24h.", done: true },
  { step: 4, title: "Interface usuário", desc: "Dashboard ao vivo com mapa topográfico e estudo geotécnico B2B.", done: true },
  { step: 5, title: "Sistema de aviso", desc: "Telegram Bot API, Webhook WhatsApp, SMS, sirene e portal comunitário.", done: true },
  { step: 6, title: "Implantação piloto", desc: "Expansão multi-região (Rocinha, Petrópolis, Vila Sahy, Morro da Cruz).", done: false },
  { step: 7, title: "Lançamento comercial", desc: "Assinatura mensal para comunidades, empresas e governos locais.", done: false },
];

export default function Home() {
  return (
    <>
      <section className="hero hero-grid">
        <div className="hero-orbit hero-orbit-one" />
        <div className="hero-orbit hero-orbit-two" />
        <div className="hero-inner">
          <div>
            <div className="eyebrow accent">
              <Radio size={13} /> vencedor hackathon desafio rocinha 2023
            </div>
            <h1>
              Predição de <span className="gradient-text">deslizamento de terra</span> em tempo real
            </h1>
            <p style={{ fontSize: "1.05rem", maxWidth: 540 }}>
              Hardware próprio baseado em <strong>ESP32-S3</strong>, meteorologia ao vivo (Open-Meteo) e física
              geotécnica calculando o risco de encostas a cada ciclo — disparando alertas automáticos por WhatsApp,
              Telegram, SMS e sirene antes que a tragédia aconteça.
            </p>

            <div className="hero-cta">
              <Link href="/dashboard" className="btn btn-primary btn-lg">
                Entrar na central ao vivo <ArrowRight size={16} />
              </Link>
              <Link href="/sobre" className="btn btn-secondary btn-lg">
                Ver pitch completo
              </Link>
            </div>

            <div className="hero-signal">
              <span className="signal-dot" /> pipeline ativo: ESP32-S3 + Open-Meteo + Modelo Geotécnico + APIs de Aviso
            </div>

            <div className="stat-row">
              <div className="stat-item">
                <div className="stat-value">4 regiões</div>
                <div className="stat-label">Rocinha · Petrópolis · Sahy · Floripa</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">24h</div>
                <div className="stat-label">projeção preditiva</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">~3s</div>
                <div className="stat-label">ciclo de telemetria</div>
              </div>
            </div>
          </div>

          <div className="card-base" style={{ padding: 8 }}>
            <div className="card-header">
              <div className="card-title" style={{ fontSize: ".95rem" }}>Arquitetura da solução (Cloud + IoT)</div>
              <span className="badge badge-success"><span className="badge-dot" />ao vivo</span>
            </div>
            <div className="card-body">
              <ArchitectureDiagram />
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        {/* Desafio real do pitch com a foto do PDF */}
        <div className="section">
          <div className="grid-2" style={{ alignItems: "center", gap: 28 }}>
            <div>
              <div className="eyebrow">01 · o desafio</div>
              <h2 style={{ marginTop: 10 }}>Como comunicar, em tempo real, o risco e a ocorrência de deslizamentos?</h2>
              <p style={{ marginTop: 12 }}>
                Comunidades em encostas historicamente descobrem o risco tarde demais — quando o solo já cedeu. A
                Indústrias William une hardware personalizado de baixo custo, análise de dados históricos e previsão
                meteorológica para transformar leituras do solo em tempo de evacuação segura.
              </p>

              <div className="grid-3" style={{ marginTop: 20 }}>
                <InfoCard icon={<ShieldAlert size={16} />} title="Risco Real" text="Monitoramento contínuo de saturação e poropressão." />
                <InfoCard icon={<CloudRain size={16} />} title="Clima 24h" text="Previsão horária acoplada ao limiar de Caine." />
                <InfoCard icon={<BellRing size={16} />} title="Aviso Rápido" text="WhatsApp, Telegram, SMS e sirene por zona." />
              </div>
            </div>

            <div className="card-base" style={{ overflow: "hidden" }}>
              <Image
                src="/images/desafio-deslizamento.jpg"
                alt="Área de encosta vulnerável apresentada no desafio do Hackathon"
                width={600}
                height={400}
                style={{ width: "100%", height: 310, objectFit: "cover", display: "block" }}
              />
              <div style={{ padding: "12px 16px", fontSize: ".78rem", color: "var(--text-muted)" }}>
                Cenário real de vulnerabilidade em encostas urbanas que motivou o desenvolvimento do sistema.
              </div>
            </div>
          </div>
        </div>

        {/* Hardware + Público-alvo */}
        <div className="section">
          <div className="grid-2" style={{ gap: 24, alignItems: "stretch" }}>
            <div className="card-base" style={{ display: "flex", flexDirection: "column" }}>
              <div className="card-header">
                <div className="card-header-left">
                  <div className="card-icon-box"><Cpu size={18} /></div>
                  <div className="card-title">Protótipo de Hardware ESP32-S3</div>
                </div>
                <span className="badge badge-info">PCB própria</span>
              </div>
              <div className="card-body" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                <Image
                  src="/images/esp32-prototype.jpg"
                  alt="Protótipo hardware ESP32-S3-WROOM-1"
                  width={300}
                  height={300}
                  style={{ width: 150, height: 150, objectFit: "cover", borderRadius: 12, border: "1px solid var(--border-color)" }}
                />
                <div style={{ flex: 1, minWidth: 210 }}>
                  <p style={{ fontSize: ".88rem" }}>
                    Placa personalizada com <strong>ESPRESSIF ESP32-S3-WROOM-1</strong>, alimentação LiPo/solar e
                    telemetria direta para <code>/api/telemetry</code>. Testável diretamente dentro do dashboard.
                  </p>
                  <Link href="/dashboard" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }}>
                    Testar ingestão IoT <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="card-base" style={{ display: "flex", flexDirection: "column" }}>
              <div className="card-header">
                <div className="card-header-left">
                  <div className="card-icon-box"><Target size={18} /></div>
                  <div className="card-title">Público-alvo &amp; Assinatura</div>
                </div>
                <span className="badge badge-success">SaaS + Consultoria</span>
              </div>
              <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="metric" style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <Users2 size={18} style={{ color: "var(--accent-color)", flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong style={{ fontSize: ".9rem" }}>Comunidades em áreas de risco</strong>
                    <p style={{ fontSize: ".8rem", marginTop: 2 }}>
                      Cadastro de moradores por zona para alertas em tempo real e rotas para pontos de apoio.
                    </p>
                  </div>
                </div>
                <div className="metric" style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <Building2 size={18} style={{ color: "var(--status-info)", flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong style={{ fontSize: ".9rem" }}>Empresas, ONGs e Governos locais</strong>
                    <p style={{ fontSize: ".8rem", marginTop: 2 }}>
                      Estudo geotécnico de solo sob medida, laudos técnicos exportáveis e assinatura de monitoramento 24/7.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Roadmap do Pitch */}
        <div className="section">
          <div className="section-head">
            <div className="eyebrow accent">roadmap do projeto</div>
            <h2>Da placa protótipo à implantação em campo</h2>
          </div>
          <div className="roadmap-grid">
            {ROADMAP.map((r) => (
              <div key={r.step} className={`card roadmap-step ${r.done ? "done" : ""}`}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span className="mono" style={{ fontSize: ".72rem", color: "var(--accent-color)", fontWeight: 700 }}>
                    ETAPA 0{r.step}
                  </span>
                  {r.done && <CheckCircle2 size={15} style={{ color: "var(--status-success)" }} />}
                </div>
                <div className="card-title" style={{ fontSize: ".95rem" }}>{r.title}</div>
                <p style={{ fontSize: ".8rem", marginTop: 4 }}>{r.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="section">
          <div className="card-base" style={{ padding: "32px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
            <div>
              <div className="eyebrow accent"><Users2 size={13} /> sistema completo e interativo</div>
              <h3 style={{ marginTop: 8, fontSize: "1.3rem" }}>Monitore clima real, teste sensores ESP32-S3 ou simule uma tempestade</h3>
              <p style={{ marginTop: 6, maxWidth: 580 }}>
                Explore o painel com previsão de 24 horas, laboratório geotécnico B2B, portal de cadastro comunitário e
                integração real com Telegram e Webhooks.
              </p>
            </div>
            <Link href="/dashboard" className="btn btn-primary btn-lg">
              Abrir dashboard completo <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

function InfoCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="card" style={{ padding: 14 }}>
      <div className="card-icon-box" style={{ width: 32, height: 32, marginBottom: 8 }}>{icon}</div>
      <div className="card-title" style={{ fontSize: ".9rem", marginBottom: 4 }}>{title}</div>
      <p style={{ fontSize: ".78rem" }}>{text}</p>
    </div>
  );
}
