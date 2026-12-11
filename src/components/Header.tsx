"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sun, Moon } from "lucide-react";

const LINKS = [
  { href: "/", label: "Início" },
  { href: "/dashboard", label: "Dashboard ao vivo" },
  { href: "/sobre", label: "O projeto" },
];

const THEME_EVENT = "iw-theme-change";

function subscribeTheme(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(THEME_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(THEME_EVENT, cb);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  return localStorage.getItem("iw-theme") === "light" ? "light" : "dark";
}

function getServerThemeSnapshot(): "dark" | "light" {
  return "dark";
}

export default function Header() {
  const pathname = usePathname();
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);

  useEffect(() => {
    if (theme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem("iw-theme", next);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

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

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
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

          <button
            type="button"
            onClick={toggleTheme}
            className="btn btn-secondary btn-sm theme-toggle"
            title={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
            aria-label="Alternar tema"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
}
