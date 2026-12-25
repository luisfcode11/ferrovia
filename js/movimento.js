// Toda animação do site passa por aqui, para respeitar quem pede menos movimento
// nas configurações do aparelho. Sem animação, o estado final aparece na hora.
const menosMovimento = matchMedia("(prefers-reduced-motion: reduce)");

/** Rola a página até a altura `y`. */
export function rolar(y) {
  scrollTo({ top: y, behavior: menosMovimento.matches ? "auto" : "smooth" });
}

export function animar(elemento, quadros, opcoes = {}) {
  if (menosMovimento.matches) return null;
  return elemento.animate(quadros, { duration: 450, easing: "ease-out", fill: "backwards", ...opcoes });
}
