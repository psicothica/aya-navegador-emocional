import React from "react";
import { FileText, Shield, Sparkles, Terminal } from "lucide-react";

interface HeaderProps {
  quiet: boolean;
  toggleQuiet: () => void;
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenReportModal: () => void;
  onOpenAboutModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  quiet,
  toggleQuiet,
  currentTab,
  onSelectTab,
  onOpenReportModal,
  onOpenAboutModal,
}) => {
  const navItems = [
    { id: "navegador", label: "Bússola Emocional" },
    { id: "ponto_escolha", label: "Ponto de Escolha" },
    { id: "pbat", label: "Diário PBAT" },
    { id: "ferramentas", label: "Ferramentas SOS" },
    { id: "biblioteca", label: "Psicoeducação" },
  ];

  const home = currentTab === "atlas";
  function open(id: string) {
    onSelectTab(id);
    requestAnimationFrame(() => {
      document
        .getElementById(id === "atlas" ? "enter" : "workspace")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }
  return (
    <>
      <div className="header" role="navigation" aria-label="Acesso rápido">
        <button
          className="signature"
          onClick={() => open("atlas")}
          title="Voltar à entrada"
        >
          <span className="sigmark" aria-hidden>
            ✧
          </span>
          <span className="brand">
            AyAEcoSystem<small>RAMIFICAR · CIRCUITO VIVO</small>
          </span>
        </button>
        <div className="utilities">
          {!home && (
            <>
              <button className="utility" onClick={() => open("atlas")}>
                ← Entrada
              </button>
              <button className="utility" onClick={onOpenAboutModal}>
                Sobre
              </button>
              <button className="utility" onClick={onOpenReportModal}>
                Relatório
              </button>
            </>
          )}
          {currentTab !== "ferramentas" && (
            <button
              className="utility"
              aria-pressed={quiet}
              onClick={toggleQuiet}
            >
              {quiet ? "◐ Voltar ao visual" : "◐ Modo calmo"}
            </button>
          )}
          <a
            className="help"
            href="https://psicothica.github.io/protocolo-sos/"
            target="_blank"
            rel="noopener"
          >
            ✚ Ajuda agora
          </a>
        </div>
      </div>
      {home ? (
        <main className="wrap">
          <section className="stage">
            <div className="copy">
              <span className="eyebrow">Atlas / Território interior</span>
              <div className="app-name mt-3">Navegador Emocional</div>
              <h1>
                Nem todo caminho
                <br />é <em>linear.</em>
              </h1>
              <p>
                Reconheça o que está sentindo, observe seus pontos de escolha e
                encontre um caminho que faça sentido para você.
              </p>
              <button
                id="enter"
                className="primary"
                onClick={() => open("navegador")}
              >
                Abrir Bússola Emocional →
              </button>
              <span className="little-note">
                Explore no seu ritmo. Não há pontuação nem sequência
                obrigatória.
              </span>
              <div className="divider">
                <i>◇</i>
              </div>
            </div>
            <div className="scene">
              <div className="grain" />
              <span className="scene-caption">
                01 / Cartografias interiores
              </span>
              <span className="scene-note">Mapa de possibilidades</span>
              <div className="scene-ports">
                {navItems.slice(0, 3).map(({ id, label }, i) => (
                  <button key={id} onClick={() => open(id)}>
                    <span aria-hidden>
                      {["◎", "◇", "▤"][i]} 0{i + 1}
                    </span>
                    <strong>{label}</strong>
                    <small>
                      {
                        [
                          "Perceber o que sente.",
                          "Explorar possibilidades.",
                          "Registrar e retomar.",
                        ][i]
                      }
                    </small>
                  </button>
                ))}
              </div>
            </div>
          </section>
          <section className="library">
            <div className="section-top">
              <h2>Explore outros recursos</h2>
            </div>
            <div className="tracks">
              <button className="track" onClick={() => open("ferramentas")}>
                <span>✳</span>
                <strong>Ferramentas SOS</strong>
                <small>Recursos de apoio já existentes.</small>
              </button>
              <button className="track" onClick={() => open("biblioteca")}>
                <span>▱</span>
                <strong>Psicoeducação</strong>
                <small>Entender os conceitos no seu ritmo.</small>
              </button>
              <button className="track" onClick={onOpenReportModal}>
                <span>↗</span>
                <strong>Relatório da Sessão</strong>
                <small>Escolher o que levar para a sessão.</small>
              </button>
              <button className="track" onClick={onOpenAboutModal}>
                <span>◈</span>
                <strong>Sobre este material</strong>
                <small>Informações e ajuda. Backup no Diário PBAT.</small>
              </button>
            </div>
          </section>
        </main>
      ) : (
        <nav aria-label="Ferramentas" className="routes">
          {navItems.map(({ id, label }) => (
            <button
              key={id}
              aria-current={currentTab === id ? "page" : undefined}
              onClick={() => open(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
    </>
  );
};
