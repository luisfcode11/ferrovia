// Tela inicial e página do diagnóstico.
import { el } from "./dom.js";

export function mostrarInicio(principal, primeira) {
  document.title = "Ferrovia: aprenda Rust em português";
  principal.replaceChildren(
    el("div", { class: "inicio" },
      el("h1", { tabindex: "-1" }, "Aprenda Rust, uma estação por vez"),
      el("p", { class: "abertura" },
        "Rust é uma linguagem para criar programas. Aqui você aprende em português, de graça, sem anúncios e sem cadastro."),
      el("a", { class: "entrada principal", href: `#/licao/${primeira.id}` },
        el("strong", {}, "Começar do zero"),
        el("span", {}, "Nunca programei. Quero entender o que é um programa antes de ver código.")),
      el("a", { class: "entrada", href: "#/diagnostico" },
        el("strong", {}, "Fazer diagnóstico"),
        el("span", {}, "Já sei alguma coisa. Quero descobrir por onde entrar."),
        el("span", { class: "estado" }, "Em breve")),
      el("p", {}, el("a", { href: "#/mapa" }, "Ver o mapa completo"))));
}

export function mostrarDiagnostico(principal, primeira) {
  document.title = "Diagnóstico | Ferrovia";
  principal.replaceChildren(
    el("div", { class: "coluna" },
      el("h1", { tabindex: "-1" }, "O diagnóstico chega em breve"),
      el("p", {}, "Ele vai fazer algumas perguntas e indicar em que ponto da trilha começar. Enquanto isso, comece do zero ou escolha uma lição no mapa."),
      el("div", { class: "acoes" },
        el("a", { class: "botao", href: `#/licao/${primeira.id}` }, "Começar do zero"),
        el("a", { class: "botao secundario", href: "#/mapa" }, "Ver o mapa"))));
}
