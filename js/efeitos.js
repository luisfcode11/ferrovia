// Reações às ações da pessoa. Todas acontecem uma vez só; nada fica em laço.
import { el } from "./dom.js";
import { animar, TEMPO } from "./movimento.js";
import { tocar } from "./som.js";

const CLICAVEIS = ".botao, .botao-tema, .botao-som, .entrada, .licoes a, .opcao, .mover, .marca, .link-mapa, .coluna a, .inicio a";
const ultimoToque = new WeakMap();

function reagirAoToque(evento) {
  const alvo = evento.target.closest?.(CLICAVEIS);
  if (!alvo || alvo.matches(":disabled, [aria-disabled='true'], :has(:disabled)")) return;
  if (evento.type === "click") tocar("toque");
  // Um toque gera pointerdown e depois click; um clique em opção gera dois clicks.
  if (evento.timeStamp - (ultimoToque.get(alvo) ?? -1000) < 400) return;
  ultimoToque.set(alvo, evento.timeStamp);
  const escala = alvo.offsetWidth > 240 ? 0.98 : 0.94;
  animar(alvo, [{ transform: "none" }, { transform: `scale(${escala})`, offset: 0.4 }, { transform: "none" }],
    { duration: TEMPO.toque });
}

export function iniciarToque() {
  // pointerdown responde assim que o dedo encosta; click cobre o teclado.
  for (const evento of ["pointerdown", "click"]) addEventListener(evento, reagirAoToque, { capture: true });
}

/** Papéis coloridos que saem do centro de `origem` e somem. */
function confete(origem, quantidade) {
  const { left, top, width, height } = origem.getBoundingClientRect();
  const x = left + width / 2;
  const y = Math.min(Math.max(top + height / 2, 60), innerHeight - 60);
  const camada = el("div", { class: "confete", "aria-hidden": "true", style: `left:${x}px;top:${y}px` });
  const animacoes = Array.from({ length: quantidade }, (_, i) => {
    const papel = el("span", { class: `papel cor-${i % 4}` });
    camada.append(papel);
    const lado = (Math.random() - 0.5) * 260;
    const subida = -50 - Math.random() * 90;
    const giro = (Math.random() - 0.5) * 540;
    return animar(papel, [
      { opacity: 1, transform: "translate(0, 0)" },
      { opacity: 1, transform: `translate(${lado * 0.7}px, ${subida}px) rotate(${giro * 0.6}deg)`, offset: 0.45 },
      { opacity: 0, transform: `translate(${lado}px, ${subida + 130}px) rotate(${giro}deg)` },
    ], { duration: 550 + Math.random() * 150, easing: "cubic-bezier(.2,.7,.4,1)", fill: "both" });
  });
  if (!animacoes[0]) return; // menos movimento: sem confete
  document.body.append(camada);
  Promise.allSettled(animacoes.map((a) => a.finished)).then(() => camada.remove());
}

/** Mostra a correção: `alvo` é a resposta da pessoa, `caixa` é a explicação. */
export function reagirAResposta(certo, alvo, caixa) {
  tocar(certo ? "acerto" : "erro");
  animar(caixa, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }]);
  if (certo) {
    animar(alvo, [1, 1.035, 0.995, 1].map((s) => ({ transform: `scale(${s})` })), { duration: TEMPO.estadoLongo });
    // Espera a página rolar até a explicação, para sair do lugar certo.
    requestAnimationFrame(() => confete(caixa.firstElementChild ?? caixa, 14));
  } else {
    animar(alvo, [0, -4, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: TEMPO.estadoLongo });
  }
}

/** Acende o marcador de uma estação: a cor entra e um anel se abre em volta. */
export function acender(marcador, delay = 0) {
  animar(marcador, [
    { backgroundColor: "var(--fundo)", color: "var(--texto)", transform: "scale(1)" },
    { transform: "scale(1.18)", offset: 0.6 },
    { transform: "scale(1)" },
  ], { duration: TEMPO.estadoLongo, delay });
  const anel = el("span", { class: "anel" });
  const abertura = animar(anel, [{ opacity: 0.9, transform: "scale(1)" }, { opacity: 0, transform: "scale(2.1)" }],
    { duration: 450, delay: delay + 120, fill: "both" });
  if (!abertura) return;
  marcador.append(anel);
  abertura.onfinish = () => anel.remove();
}

/** Fim da lição: a barra enche de ponta a ponta, a estação acende e cai um confete. */
export function comemorar(barra, marcador) {
  tocar("conclusao");
  [...barra].forEach((trecho, i) =>
    animar(trecho, [{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 160, delay: i * 45 }));
  acender(marcador, 300);
  setTimeout(() => marcador.isConnected && confete(marcador, 30), 380);
}
