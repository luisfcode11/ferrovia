// Mapa da trilha: uma linha de trem com uma estação por unidade.
import { el, svg } from "./dom.js";
import { acender } from "./efeitos.js";
import { animar } from "./movimento.js";

function linhaDaLicao(licao, feita, aqui) {
  const marca = feita ? "✓ Feita" : aqui ? "Você está aqui" : null;
  return el("li", {},
    el("a", { href: `#/licao/${licao.id}`, class: aqui && !feita ? "aqui" : null, "aria-current": aqui && !feita ? "location" : null },
      licao.titulo, marca ? el("span", { class: "marca-licao" }, marca) : null));
}

function estacao(unidade, indice, { feitas, posicao }) {
  const aberta = unidade.licoes.length > 0;
  const acesa = unidade.licoes.some((l) => feitas.includes(l.id));
  return el("li", { class: `estacao ${aberta ? "aberta" : "em-obras"} ${acesa ? "acesa" : ""}` },
    el("span", { class: "marcador", "aria-hidden": "true" }, String(indice)),
    el("div", { class: "placa" },
      el("h2", {}, unidade.titulo),
      el("p", {}, unidade.resumo),
      aberta
        ? el("ol", { class: "licoes" }, unidade.licoes.map((licao) =>
            linhaDaLicao(licao, feitas.includes(licao.id), licao.id === posicao)))
        : el("p", { class: "estado" }, "Em construção")));
}

/** Liga os marcadores com trechos retos e curvas de 45 graus, como em mapas de metrô. */
function desenharTrilho(lista, trilho) {
  const base = lista.getBoundingClientRect();
  const pontos = [...lista.querySelectorAll(".marcador")].map((marcador) => {
    const r = marcador.getBoundingClientRect();
    return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
  });
  let caminho = `M${pontos[0].x} ${pontos[0].y}`;
  for (let i = 1; i < pontos.length; i++) {
    const a = pontos[i - 1];
    const b = pontos[i];
    const desvio = Math.abs(b.x - a.x);
    // A curva termina logo acima da próxima estação, no espaço livre abaixo do texto.
    const fim = b.y - 30;
    caminho += ` L${a.x} ${fim - desvio} L${b.x} ${fim} L${b.x} ${b.y}`;
  }
  trilho.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
  trilho.replaceChildren(
    ...["dormentes", "leito", "vao"].map((classe) => svg("path", { class: classe, d: caminho })));
}

/** As estações entram uma após a outra. Os links funcionam desde o primeiro instante. */
function animarEntrada(lista, trilho) {
  animar(trilho, [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 480 });
  [...lista.children].forEach((item, i) => {
    const delay = i * 35;
    // O marcador só muda de escala: o centro dele, que guia o trilho, fica no lugar.
    animar(item.querySelector(".marcador"), [{ transform: "scale(0.4)" }, { transform: "none" }], { delay });
    animar(item.querySelector(".placa"), [{ opacity: 0, transform: "translateX(16px)" }, { opacity: 1, transform: "none" }], { delay });
  });
}

/** `progresso`: { feitas, posicao }. `recente`: número da estação que acabou de avançar. */
export function mostrarMapa(principal, unidades, progresso, recente) {
  document.title = "Mapa | Ferrovia";
  const licoes = unidades.flatMap((u) => u.licoes);
  const total = licoes.filter((l) => progresso.feitas.includes(l.id)).length;
  const atual = licoes.find((l) => l.id === progresso.posicao && !progresso.feitas.includes(l.id));
  const lista = el("ol", { class: "linha", start: "0" }, unidades.map((u, i) => estacao(u, i, progresso)));
  const trilho = svg("svg", { class: "trilho", "aria-hidden": "true" });

  principal.replaceChildren(
    el("div", { class: "mapa" },
      el("h1", { tabindex: "-1" }, "Mapa da linha"),
      el("p", { class: "abertura" }, "Cada estação é uma unidade. Se você nunca programou, comece pela estação 0."),
      total || atual
        ? el("div", { class: "resumo-progresso" },
            atual ? el("a", { class: "botao", href: `#/licao/${atual.id}` }, `Continuar: ${atual.titulo}`) : null,
            el("p", {}, `${total} de ${licoes.length} lições feitas`))
        : null,
      el("p", { class: "link-progresso" }, el("a", { href: "#/progresso" }, "Exportar, importar ou apagar o progresso")),
      el("div", { class: "percurso" }, trilho, lista)));

  // Redesenha quando a tela muda de tamanho ou a fonte termina de carregar.
  new ResizeObserver(() => lista.isConnected && desenharTrilho(lista, trilho)).observe(lista);

  animarEntrada(lista, trilho);
  if (recente != null) {
    const marcador = lista.children[recente].querySelector(".marcador");
    if (marcador.getBoundingClientRect().bottom > innerHeight) marcador.scrollIntoView({ block: "center" });
    acender(marcador, recente * 35 + 200);
  }
}
