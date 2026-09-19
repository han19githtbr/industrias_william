import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Indústrias William — Predição de Deslizamento de Terra",
  description:
    "Simulação em tempo real do sistema de predição e alerta de deslizamento de terra desenvolvido pela Indústrias William — vencedor do Hackathon Desafio Rocinha 2023.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
