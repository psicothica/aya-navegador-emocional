/*! psicothica-kit 1.0.1 · PsiFooter — só depende de React. CSS: tokens.css + psi-components.css.
 *  Extensão local "rodapé padrão AyALab" (dez/2026, proposta para o kit 1.0.2):
 *  - cartão de créditos com cada pessoa envolvida (papel, nome, profissão, registro) e os contatos dela;
 *  - crise só pelo Protocolo de Crise (CVV e SAMU ficam dentro do protocolo, para risco imediato);
 *  - linha de direitos autorais.
 *  Contato de colaborador só entra com o consentimento da pessoa. */

export type PsiPessoa = {
  /** Nome completo. */
  name: string;
  /** Profissão (ex.: "psicóloga"). */
  profession: string;
  /** Registro profissional (ex.: "CRP 13/0000"). Opcional. */
  registry?: string;
  /** Papel no app (ex.: "Colaboração e revisão de conteúdo"). */
  role?: string;
  /** Link de WhatsApp (https://wa.me/55DDDNUMERO). Só com o consentimento da pessoa. */
  whatsapp?: string;
  /** Usuário do Instagram (ex.: "@psicothica"). Só com o consentimento da pessoa. */
  instagram?: string;
};

/** Mantido por compatibilidade com o kit 1.0.1. */
export type PsiCollaborator = PsiPessoa;

export type PsiFooterProps = {
  /** Nome do app. */
  appName: string;
  /** Versão do app (ex.: "1.0.0"). */
  version: string;
  /** Mês/ano da última revisão (ex.: "10/2026"). */
  revisedAt: string;
  /** Mostra o bloco "aviso médico" (apps com conteúdo de saúde física). */
  medicalNotice?: boolean;
  /** Quem idealizou e desenvolveu. Padrão: Alanne. Troque quando a idealização for de outra pessoa. */
  authors?: PsiPessoa[];
  /** Colaboradores e revisores (opcional; aceita mais de um). */
  collaborators?: PsiPessoa[];
  className?: string;
};

export const PROTOCOLO_DE_CRISE = "https://psicothica.github.io/protocolo-sos/";

export const ALANNE: PsiPessoa = {
  name: "Alanne Raquel Fragoso de Farias",
  profession: "psicóloga",
  registry: "CRP 13/9646",
  role: "Idealização, desenvolvimento e responsabilidade técnica",
  whatsapp: "https://wa.me/5587999577760",
  instagram: "@psicothica",
};

function Pessoa({ p, papelPadrao }: { p: PsiPessoa; papelPadrao: string }) {
  const insta = p.instagram ? p.instagram.replace(/^@/, "") : "";
  return (
    <div className="psi-footer__pessoa">
      <span className="psi-footer__papel">{p.role || papelPadrao}</span>
      <span>
        <strong>{p.name}</strong>, {p.profession}
        {p.registry ? ` (${p.registry})` : ""}
      </span>
      {(p.whatsapp || insta) && (
        <span className="psi-footer__contatos">
          {p.whatsapp && (
            <a href={p.whatsapp} target="_blank" rel="noopener noreferrer">
              WhatsApp<span className="psi-sr-only"> de {p.name} (abre em nova aba)</span>
            </a>
          )}
          {insta && (
            <a href={`https://instagram.com/${insta}`} target="_blank" rel="noopener noreferrer">
              @{insta}
              <span className="psi-sr-only"> no Instagram (abre em nova aba)</span>
            </a>
          )}
        </span>
      )}
    </div>
  );
}

/** Rodapé Psicothica no padrão AyALab. Os textos fixos vivem aqui; mudou o texto? Nova versão do kit. */
export function PsiFooter({
  appName,
  version,
  revisedAt,
  medicalNotice = false,
  authors = [ALANNE],
  collaborators = [],
  className = "",
}: PsiFooterProps) {
  const autores = authors.filter((p) => p && p.name && p.profession);
  const colabs = collaborators.filter((p) => p && p.name && p.profession);
  const temContato = [...autores, ...colabs].some((p) => p.whatsapp || p.instagram);
  const ano = new Date().getFullYear();
  return (
    <footer className={`psi-footer ${className}`.trim()} role="contentinfo">
      <div className="psi-footer__inner">
        <p className="psi-footer__app">{appName}</p>
        <div className="psi-footer__creditos" aria-label="Quem fez este app">
          {autores.map((p) => (
            <Pessoa key={p.name} p={p} papelPadrao="Idealização e desenvolvimento" />
          ))}
          {colabs.map((p) => (
            <Pessoa key={p.name} p={p} papelPadrao="Colaboração e revisão de conteúdo" />
          ))}
          {temContato && <p className="psi-footer__aviso-contato">Contato profissional, não é canal de crise.</p>}
        </div>
        <p className="psi-footer__assinatura">
          <span>
            <strong>Psicothica</strong> · disponível no Programa Ramificar da AyA Clínica Integrada.
          </span>
        </p>
        <p>
          Material informativo e de apoio. Não substitui avaliação, diagnóstico ou acompanhamento profissional, e não
          oferece promessa de cura ou de resultado.
        </p>
        {medicalNotice && (
          <p className="psi-footer__medico">
            As informações sobre diagnóstico e tratamento médico têm caráter apenas informativo e se baseiam em literatura
            científica publicada. Decisões sobre medicação ou tratamento devem ser tomadas com seu(sua) médico(a).
          </p>
        )}
        <p>
          Conteúdo e interface elaborados com auxílio de ferramentas de inteligência artificial e revisados{" "}
          {colabs.length > 0 ? "pelos profissionais responsáveis acima." : "pela profissional responsável acima."}
        </p>
        <p>
          Seus dados ficam só neste aparelho. Nada do que você escreve é enviado à AyA nem a terceiros. Se você exportar
          um arquivo, ele levará o que você escreveu: guarde-o com cuidado.
        </p>
        <p className="psi-footer__crise">
          Em crise?{" "}
          <a href={PROTOCOLO_DE_CRISE} target="_blank" rel="noopener noreferrer">
            Abrir Protocolo de Crise
            <span className="psi-sr-only"> (abre em nova aba)</span>
          </a>
          . Em perigo imediato, procure UPA ou pronto-socorro.
        </p>
        <p className="psi-footer__versao">
          Versão {version} · revisado em {revisedAt}
        </p>
        <p className="psi-footer__versao">© {ano} Alanne Raquel Fragoso de Farias. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}

export default PsiFooter;
