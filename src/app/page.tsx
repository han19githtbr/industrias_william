import Link from "next/link";
import { ArrowRight, Radio, ShieldAlert, Target, Cpu, Users2 } from "lucide-react";
import ArchitectureDiagram from "@/components/ArchitectureDiagram";

export default function Home() {
  return (
    <>
      <section className="hero hero-grid">
        <div className="hero-orbit hero-orbit-one" />
        <div className="hero-orbit hero-orbit-two" />
        <div className="hero-inner">
          <div>
            <div className="eyebrow accent">
              <Radio size={13} /> indústrias william · hardware &amp; ia aplicada
            </div>
            <h1>
              Predição de <span className="gradient-text">deslizamento de terra</span> em tempo real
            </h1>
            <p style={{ fontSize: "1.05rem", maxWidth: 520 }}>
              Uma rede de sensores instalados em encostas de risco alimenta um modelo preditivo que calcula, a
              cada poucos segundos, a chance de deslizamento em cada zona monitorada — disparando alertas por
              WhatsApp, Telegram e SMS antes que a tragédia aconteça.
            </p>

            <div className="hero-cta">
              <Link href="/dashboard" className="btn btn-primary btn-lg">
                Entrar no dashboard ao vivo <ArrowRight size={16} />
              </Link>
              <Link href="/sobre" className="btn btn-secondary btn-lg">
                Ver a proposta completa
              </Link>
            </div>

            <div className="hero-signal">
              <span className="signal-dot" /> status: simulação ativa · dados persistidos em MongoDB
            </div>

            <div className="stat-row">
              <div className="stat-item">
                <div className="stat-value">6</div>
                <div className="stat-label">zonas monitoradas</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">24/7</div>
                <div className="stat-label">coleta contínua</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">~3s</div>
                <div className="stat-label">ciclo de atualização</div>
              </div>
            </div>
          </div>

          <div className="card-base" style={{ padding: 8 }}>
            <div className="card-header">
              <div className="card-title" style={{ fontSize: ".95rem" }}>Arquitetura da solução</div>
              <span className="badge badge-success"><span className="badge-dot" />ao vivo</span>
            </div>
            <div className="card-body">
              <ArchitectureDiagram />
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="section">
          <div className="section-head">
            <div className="eyebrow">o problema</div>
            <h2>Como comunicar, em tempo real, o risco e a ocorrência de deslizamentos?</h2>
            <p>
              Comunidades em encostas historicamente descobrem o risco tarde demais — quando o solo já cedeu.
              A Indústrias William nasceu para fechar essa brecha com hardware acessível e um pipeline de dados
              que transforma leituras de sensores em decisões de segundos.
            </p>
          </div>

          <div className="grid-3">
            <InfoCard
              icon={<ShieldAlert size={18} />}
              title="Desafio"
              text="Comunicar o risco e a ocorrência de deslizamentos em tempo real, antes que vidas sejam perdidas."
            />
            <InfoCard
              icon={<Target size={18} />}
              title="Objetivo"
              text="Fornecer alertas precisos sobre o risco de deslizamento em áreas geográficas específicas, cruzando dados históricos, meteorologia e sensores em campo."
            />
            <InfoCard
              icon={<Cpu size={18} />}
              title="Solução"
              text="Sensores em nuvem alimentam um modelo inteligente que calcula o risco e aciona automaticamente o sistema de aviso."
            />
          </div>
        </div>

        <div className="section">
          <div className="card-base" style={{ padding: "32px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
            <div>
              <div className="eyebrow accent"><Users2 size={13} /> veja o sistema funcionando</div>
              <h3 style={{ marginTop: 8, fontSize: "1.3rem" }}>Simule uma tempestade e observe os alertas acontecendo ao vivo</h3>
              <p style={{ marginTop: 6, maxWidth: 560 }}>
                O dashboard é uma simulação real e interativa: os sensores geram leituras continuamente, o motor de
                risco reage aos seus comandos de cenário e os alertas aparecem no feed exatamente como aconteceria em campo.
              </p>
            </div>
            <Link href="/dashboard" className="btn btn-primary btn-lg">
              Abrir dashboard <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

function InfoCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="card">
      <div className="card-icon-box" style={{ marginBottom: 12 }}>{icon}</div>
      <div className="card-title" style={{ marginBottom: 6 }}>{title}</div>
      <p style={{ fontSize: ".88rem" }}>{text}</p>
    </div>
  );
}
