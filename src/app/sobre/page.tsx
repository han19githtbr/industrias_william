import Link from "next/link";
import Image from "next/image";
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
  ArrowRight,
} from "lucide-react";

const ROADMAP = [
  { title: "Desenvolvimento do dispositivo de coleta de dados", desc: "Hardware com ESP32-S3-WROOM-1, sensores de umidade, inclinação e vibração." },
  { title: "Coleta de dados", desc: "Instalação piloto nas zonas de maior risco e envio contínuo via /api/telemetry." },
  { title: "Construção do modelo inteligente de previsão", desc: "Talude infinito, limiar de Caine, velocidade inversa e previsão meteorológica 24h." },
  { title: "Interface do usuário", desc: "Dashboard de monitoramento em tempo real + Estudo de Solo B2B." },
  { title: "Sistema de aviso", desc: "Disparo via Telegram Bot API, Webhook WhatsApp, SMS, rádio e sirene local." },
  { title: "Implantação", desc: "Expansão da rede para múltiplas comunidades e encostas críticas." },
  { title: "Lançamento", desc: "Disponibilização do serviço por assinatura para comunidades, empresas e governos." },
];

export default function SobrePage() {
  return (
    <div className="container">
      <div className="section" style={{ borderTop: "none" }}>
        <div className="eyebrow accent">indústrias william · changing the world for a better future</div>
        <h1 style={{ fontSize: "clamp(1.8rem, 3.6vw, 2.6rem)", marginTop: 10, maxWidth: 820 }}>
          Startup especializada no desenvolvimento de hardware personalizado para prevenção de desastres.
        </h1>
        <p style={{ marginTop: 14, maxWidth: 700, fontSize: "1rem" }}>
          Este projeto foi um dos seis vencedores do <strong style={{ color: "var(--text-primary)" }}>Hackathon
          Desafio Rocinha 2023</strong>. Abaixo está a proposta original do pitch conectada ao sistema real em operação no{" "}
          <Link href="/dashboard" style={{ color: "var(--accent-color)", fontWeight: 700 }}>
            dashboard ao vivo
          </Link>
          .
        </p>
      </div>

      <Section icon={<ShieldAlert size={18} />} eyebrow="01" title="Desafio">
        <div className="grid-2" style={{ alignItems: "center", gap: 22 }}>
          <p>
            Como comunicar, em tempo real, o risco e a ocorrência de deslizamentos de terra para quem vive e trabalha
            em áreas de encosta? O sistema foi concebido para eliminar o atraso entre a saturação crítica do solo e o
            aviso às famílias e à Defesa Civil.
          </p>
          <div className="card-base" style={{ overflow: "hidden" }}>
            <Image
              src="/images/desafio-deslizamento.jpg"
              alt="Encosta afetada por deslizamento"
              width={600}
              height={400}
              style={{ width: "100%", height: 220, objectFit: "cover", display: "block" }}
            />
          </div>
        </div>
      </Section>

      <Section icon={<Target size={18} />} eyebrow="02" title="Objetivo do projeto">
        <p>
          Fornecer alertas precisos em tempo real sobre o risco de deslizamento de terra em áreas geográficas
          específicas. O sistema combina análise de dados históricos de deslizamentos, condições meteorológicas em tempo
          real (Open-Meteo), informações geográficas e sensores instalados nas áreas monitoradas.
        </p>
      </Section>

      <Section icon={<Cpu size={18} />} eyebrow="03" title="Solução">
        <p style={{ marginBottom: 18 }}>
          Sensores instalados nas áreas de risco enviam leituras continuamente para a nuvem, onde uma base de dados, um
          modelo inteligente de previsão e dados de meteorologia trabalham juntos para calcular o score de risco de
          cada zona e disparar o sistema de aviso automaticamente.
        </p>
        <div className="grid-3">
          <PillCard icon={<Wifi size={16} />} label="Sensores em campo" text="Umidade, inclinação e vibração via ESP32-S3" />
          <PillCard icon={<Database size={16} />} label="Base de dados" text="MongoDB Atlas + persistência resiliente" />
          <PillCard icon={<BrainCircuit size={16} />} label="Modelo inteligente" text="FS geotécnico + Caine + previsão 24h" />
          <PillCard icon={<CloudRain size={16} />} label="Dados meteorológicos" text="Precipitação real e projeção horária" />
          <PillCard icon={<MonitorSmartphone size={16} />} label="Central de monitoramento" text="Dashboard ao vivo e estudo B2B" />
          <PillCard icon={<Send size={16} />} label="Sistema de aviso (APIs)" text="Telegram, WhatsApp Webhook, SMS e sirene" />
        </div>
      </Section>

      <Section icon={<ChipIcon size={18} />} eyebrow="04" title="Protótipo do hardware">
        <div className="card" style={{ display: "flex", gap: 22, alignItems: "center", flexWrap: "wrap" }}>
          <Image
            src="/images/esp32-prototype.jpg"
            alt="Placa circular ESP32-S3-WROOM-1 desenvolvida pela Indústrias William"
            width={440}
            height={440}
            style={{
              width: 220,
              height: 220,
              objectFit: "cover",
              borderRadius: 16,
              border: "1px solid var(--border-color)",
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="card-title" style={{ fontSize: "1.1rem" }}>Placa baseada em ESPRESSIF ESP32-S3-WROOM-1</div>
            <p style={{ marginTop: 8, fontSize: ".9rem" }}>
              Microcontrolador com Wi-Fi integrado, bateria LiPo dedicada, entrada de alimentação externa e interface
              para sensores de umidade do solo, inclinômetro e acelerômetro/vibração — projetado para instalação direta
              nas encostas monitoradas com envio periódico via HTTP/REST para <code>/api/telemetry</code>.
            </p>
            <Link href="/dashboard" className="btn btn-primary btn-sm" style={{ marginTop: 14 }}>
              Simular envio da placa no dashboard <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </Section>

      <Section icon={<Users size={18} />} eyebrow="05" title="Público-alvo">
        <div className="grid-2">
          <PillCard
            icon={<Users size={16} />}
            label="Comunidades afetadas"
            text="Moradores de encostas que recebem alertas rápidos por WhatsApp, Telegram e SMS com indicação de pontos de apoio."
          />
          <PillCard
            icon={<Target size={16} />}
            label="Empresas e governos"
            text="Organizações que desejam fazer estudo de um determinado solo para averiguar riscos e emitir laudos técnicos."
          />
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
        <div className="grid-3">
          <PillCard
            icon={<Users size={16} />}
            label="Assinatura Comunitária & ONGs"
            text="Monitoramento contínuo e disparo multicanal para associações de moradores e redes de apoio locais."
          />
          <PillCard
            icon={<Wallet size={16} />}
            label="Planos Municipais / Defesa Civil"
            text="Implantação de rede de sensores ESP32-S3 e central de comando dedicada por região."
          />
          <PillCard
            icon={<BrainCircuit size={16} />}
            label="Consultoria & Estudo de Solo B2B"
            text="Análise geotécnica de taludes para empresas de engenharia, obras e infraestrutura."
          />
        </div>
      </Section>

      <Section icon={<Users size={18} />} eyebrow="08" title="Nossa equipe">
        <div className="grid-2">
          <TeamCard
            name="Handy Claude Marie Milliance"
            role="Software Engineer"
            photo="/images/team-handy.jpg"
          />
          <TeamCard
            name="Deived Azevedo"
            role="CTO"
            photo="/images/team-deived.jpg"
          />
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

function TeamCard({ name, role, photo }: { name: string; role: string; photo: string }) {
  return (
    <div className="card" style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <Image
        src={photo}
        alt={name}
        width={128}
        height={128}
        style={{
          width: 64,
          height: 64,
          borderRadius: "50%",
          objectFit: "cover",
          border: "2px solid var(--accent-border)",
          flexShrink: 0,
        }}
      />
      <div>
        <div className="card-title" style={{ fontSize: "1rem" }}>{name}</div>
        <div className="text-muted" style={{ fontSize: ".82rem" }}>{role} at Indústrias William</div>
      </div>
    </div>
  );
}
