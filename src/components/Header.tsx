"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Início" },
  { href: "/dashboard", label: "Dashboard ao vivo" },
  { href: "/sobre", label: "O projeto" },
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand">
          <div className="brand-mark">IW</div>
          <div className="brand-text">
            <div className="brand-name">Indústrias William</div>
            <div className="brand-tag">predição de deslizamento</div>
          </div>
        </Link>

        <nav className="main-nav">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`nav-btn ${pathname === link.href ? "active" : ""}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
