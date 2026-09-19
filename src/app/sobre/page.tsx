import {
  ShieldAlert,
  Target,
  Cpu,
  Users,
  Map,
  Wallet,
  Cpu as ChipIcon,
  Wifi,
  Database,
  BrainCircuit,
  CloudRain,
  MonitorSmartphone,
  MessageCircle,
  Send,
} from "lucide-react";

const ROADMAP = [
  { title: "Desenvolvimento do dispositivo de coleta de dados", desc: "Hardware com ESP32-S3, sensores de umidade, inclinação e vibração." },
  { title: "Coleta de dados", desc: "Instalação piloto nas zonas de maior risco e início da série histórica." },
  { title: "Construção do modelo inteligente de previsão", desc: "Cruzamento de leituras de campo com dados meteorológicos." },
  { title: "Interface do usuário", desc: "Dashboard de monitoramento em tempo real para a central de operações." },
  { title: "Sistema de aviso", desc: "Disparo automático via redes sociais, rádio, SMS e chamada de celular." },
  { title: "Implantação", desc: "Expansão da rede de sensores para novas comunidades de encosta." },
  { title: "Lançamento", desc: "Disponibilização do serviço por assinatura para comunidades e empresas." },
];

export default function SobrePage() {
  return (
    <div className="container">
      <div className="section" style={{ borderTop: "none" }}>
        <div className="eyebrow accent">indústrias william</div>
        <h1 style={{ fontSize: "clamp(1.8rem, 3.6vw, 2.6rem)", marginTop: 10, maxWidth: 780 }}>
          Startup especializada no desenvolvimento de hardware personalizado para prevenção de desastres.
        </h1>
        <p style={{ marginTop: 14, maxWidth: 680, fontSize: "1rem" }}>
          Este projeto foi um dos seis vencedores do <strong style={{ color: "var(--text-primary)" }}>Hackathon
          Desafio Rocinha 2023</strong>. A proposta original está resumida abaixo; a simulação completa e
          interativa do sistema pode ser explorada no <a href="/dashboard" style={{ color: "var(--accent-color)", fontWeight: 700 }}>dashboard ao vivo</a>.
        </p>
      </div>

      <Section icon={<ShieldAlert size={18} />} eyebrow="01" title="Desafio">
        <p>Como comunicar, em tempo real, o risco e a ocorrência de deslizamentos de terra para quem vive e trabalha em áreas de encosta?</p>
      </Section>

      <Section icon={<Target size={18} />} eyebrow="02" title="Objetivo do projeto">
        <p>
          Fornecer alertas precisos em tempo real sobre o risco de deslizamento de terra em áreas geográficas
          específicas. O sistema é desenvolvido com base na análise de dados históricos de deslizamentos,
          condições meteorológicas e informações geográficas, além de sensores instalados nas áreas monitoradas.
        </p>
      </Section>

      <Section icon={<Cpu size={18} />} eyebrow="03" title="Solução">
        <p style={{ marginBottom: 18 }}>
          Sensores instalados nas áreas de risco enviam leituras continuamente para a nuvem, onde uma base de
          dados, um modelo inteligente de previsão e dados de meteorologia trabalham juntos para calcular o
          score de risco de cada zona. Quando o risco ultrapassa um limite seguro, o sistema de aviso dispara
          notificações automáticas e a central de monitoramento exibe tudo em um dashboard.
        </p>
        <div className="grid-3">
          <PillCard icon={<Wifi size={16} />} label="Sensores" text="Umidade, inclinação e vibração do solo" />
          <PillCard icon={<Database size={16} />} label="Base de dados" text="MongoDB Atlas armazenando histórico" />
          <PillCard icon={<BrainCircuit size={16} />} label="Modelo inteligente" text="Score de risco 0-100 recalculado a cada ciclo" />
          <PillCard icon={<CloudRain size={16} />} label="Dados meteorológicos" text="Chuva acumulada por zona" />
          <PillCard icon={<MonitorSmartphone size={16} />} label="Central de monitoramento" text="Dashboard em tempo real" />
          <PillCard icon={<Send size={16} />} label="Sistema de aviso" text="WhatsApp, Telegram e SMS" />
        </div>
      </Section>

      <Section icon={<ChipIcon size={18} />} eyebrow="04" title="Protótipo do hardware">
        <div className="card" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <div className="card-icon-box" style={{ width: 56, height: 56 }}>
            <ChipIcon size={26} />
          </div>
          <div>
            <div className="card-title" style={{ fontSize: "1rem" }}>Placa baseada em ESP32-S3-WROOM-1</div>
            <p style={{ marginTop: 4, fontSize: ".88rem" }}>
              Microcontrolador com Wi-Fi integrado, bateria própria e sensores acoplados — projetado para ser
              instalado diretamente no solo das encostas monitoradas, com baixo consumo de energia e transmissão
              periódica dos dados para a nuvem.
            </p>
          </div>
        </div>
      </Section>

      <Section icon={<Users size={18} />} eyebrow="05" title="Público-alvo">
        <div className="grid-2">
          <PillCard icon={<Users size={16} />} label="Comunidades" text="Populações afetadas pelo problema de deslizamento de terras." />
          <PillCard icon={<Target size={16} />} label="Empresas e governos" text="Organizações que desejam estudar um solo específico para averiguar riscos de deslizamento." />
        </div>
      </Section>

      <Section icon={<Map size={18} />} eyebrow="06" title="Roadmap">
        <div className="timeline">
          {ROADMAP.map((item, i) => (
            <div className="timeline-item" key={item.title}>
              <div className="timeline-index">{i + 1}</div>
              <div>
                <div className="timeline-title">{item.title}</div>
                <div className="timeline-desc">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section icon={<Wallet size={18} />} eyebrow="07" title="Modelo de negócio">
        <p>
          Assinatura de serviço de monitoramento e alerta em tempo real para comunidades e empresas localizadas
          em áreas de risco, com planos personalizados para governos locais e organizações não governamentais.
          Serviços adicionais incluem consultoria em gestão de riscos, análise de dados e previsão de risco de
          deslizamento de terra.
        </p>
      </Section>

      <Section icon={<Users size={18} />} eyebrow="08" title="Nossa equipe">
        <div className="grid-2">
          <TeamCard name="Handy Claude Marie Milliance" role="Software Engineer" />
          <TeamCard name="Deived Azevedo" role="CTO" />
        </div>
      </Section>

      <div className="section" style={{ textAlign: "center" }}>
        <MessageCircle size={22} style={{ color: "var(--accent-color)", marginBottom: 10 }} />
        <h3>Changing the world for a better future.</h3>
      </div>
    </div>
  );
}

function Section({ icon, eyebrow, title, children }: { icon: React.ReactNode; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="section">
      <div className="section-head">
        <div className="eyebrow accent">
          <span className="mono">{eyebrow}</span> {icon}
        </div>
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function PillCard({ icon, label, text }: { icon: React.ReactNode; label: string; text: string }) {
  return (
    <div className="card">
      <div className="card-icon-box" style={{ marginBottom: 10 }}>{icon}</div>
      <div className="card-title" style={{ fontSize: ".92rem" }}>{label}</div>
      <p style={{ fontSize: ".82rem", marginTop: 4 }}>{text}</p>
    </div>
  );
}

function TeamCard({ name, role }: { name: string; role: string }) {
  const initials = name.split(" ").map((n) => n[0]).slice(0, 2).join("");
  return (
    <div className="card" style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div className="card-icon-box" style={{ width: 52, height: 52, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700 }}>
        {initials}
      </div>
      <div>
        <div className="card-title" style={{ fontSize: ".95rem" }}>{name}</div>
        <div className="text-muted" style={{ fontSize: ".8rem" }}>{role} · Indústrias William</div>
      </div>
    </div>
  );
}
