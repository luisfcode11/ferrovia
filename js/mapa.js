// Mapa da trilha: uma linha de trem com uma estação por unidade.
import { el } from "./dom.js";

const SVG = "http://www.w3.org/2000/svg";

function estacao(unidade, indice) {
  const aberta = unidade.licoes.length > 0;
  return el("li", { class: `estacao ${aberta ? "aberta" : "em-obras"}` },
    el("span", { class: "marcador", "aria-hidden": "true" }, String(indice + 1)),
    el("div", { class: "placa" },
      el("h2", {}, unidade.titulo),
      el("p", {}, unidade.resumo),
      aberta
        ? unidade.licoes.map((licao) =>
            el("a", { class: "botao claro", href: `#/licao/${licao.id}` }, `Começar lição: ${licao.titulo}`))
        : el("p", { class: "estado" }, "Em construção")));
}

/** Liga os marcadores com trechos retos e curvas de 45 graus, como em mapas de metrô. */
function desenharTrilho(lista, svg) {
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
  svg.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
  svg.replaceChildren(
    ...["dormentes", "leito", "vao"].map((classe) => {
      const linha = document.createElementNS(SVG, "path");
      linha.setAttribute("class", classe);
      linha.setAttribute("d", caminho);
      return linha;
    }),
  );
}

export function mostrarMapa(principal, trilha) {
  document.title = "Ferrovia: aprenda Rust em português";
  const lista = el("ol", { class: "linha" }, trilha.unidades.map(estacao));
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "trilho");
  svg.setAttribute("aria-hidden", "true");

  principal.replaceChildren(
    el("div", { class: "mapa" },
      el("h1", { tabindex: "-1" }, "Aprenda Rust, uma estação por vez"),
      el("p", { class: "abertura" }, "Lições curtas em português, de graça, sem anúncios e sem cadastro."),
      el("div", { class: "percurso" }, svg, lista)));

  // Redesenha quando a tela muda de tamanho ou a fonte termina de carregar.
  new ResizeObserver(() => lista.isConnected && desenharTrilho(lista, svg)).observe(lista);
}
