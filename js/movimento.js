// Toda animação do site passa por aqui, para respeitar quem pede menos movimento
// nas configurações do aparelho. Sem animação, o estado final aparece na hora.
const menosMovimento = matchMedia("(prefers-reduced-motion: reduce)");

/** Durações em milissegundos. A da troca com View Transitions fica no fim do CSS. */
export const TEMPO = { toque: 130, estado: 200, estadoLongo: 240, tela: 280 };

export function animar(elemento, quadros, opcoes = {}) {
  if (menosMovimento.matches) return null;
  return elemento.animate(quadros, { duration: TEMPO.estado, easing: "ease-out", fill: "backwards", ...opcoes });
}

/** Rola a página até a altura `y`. */
export function rolar(y) {
  scrollTo({ top: y, behavior: menosMovimento.matches ? "auto" : "smooth" });
}

let trocaAtual = null;
let trocaInterrompida = null;

// Durante uma View Transition o navegador entrega os toques à página, não aos botões.
// Para nenhum toque se perder: ele encerra a animação e é repassado ao que está embaixo do dedo.
addEventListener("pointerdown", () => {
  trocaInterrompida = trocaAtual;
  trocaAtual?.skipTransition();
}, { capture: true });
addEventListener("click", async (evento) => {
  const troca = trocaInterrompida;
  trocaInterrompida = null;
  if (!troca || evento.target !== document.documentElement) return;
  await troca.finished;
  const alvo = document.elementFromPoint(evento.clientX, evento.clientY)?.closest("a, button, label, input");
  if (alvo?.matches("input[type=text]")) alvo.focus();
  else alvo?.click();
}, { capture: true });

/**
 * Troca o conteúdo da tela. `mudar` altera a página; `sentido` é 1 (avançar) ou -1 (voltar).
 * Usa View Transitions quando o navegador tem; senão, anima só a entrada.
 */
export function trocarTela(mudar, sentido = 1) {
  if (menosMovimento.matches) return mudar();
  if (document.startViewTransition) {
    document.documentElement.dataset.sentido = sentido < 0 ? "voltar" : "avancar";
    const troca = document.startViewTransition(mudar);
    // Uma troca interrompida por outra rejeita esta promessa. Isso é esperado, não é erro.
    troca.ready.catch(() => {});
    trocaAtual = troca;
    troca.finished.finally(() => {
      if (trocaAtual === troca) trocaAtual = null;
    });
    return;
  }
  mudar();
  animar(document.getElementById("conteudo"),
    [{ opacity: 0, transform: `translateX(${sentido * 24}px)` }, { opacity: 1, transform: "none" }],
    { duration: TEMPO.tela });
}
