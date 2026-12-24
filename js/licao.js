// Conduz uma lição: explicação, perguntas uma a uma e resultado.
import { blocoCodigo, el, formatar } from "./dom.js";
import { tipos } from "./exercicios.js";

export function mostrarLicao(principal, licao) {
  const total = licao.perguntas.length;
  let acertos = 0;
  document.title = `${licao.titulo} | Ferrovia`;

  function tela(...conteudo) {
    principal.replaceChildren(
      el("div", { class: "coluna" },
        el("a", { class: "voltar", href: "#/" }, "Voltar ao mapa"),
        ...conteudo));
    scrollTo(0, 0);
  }
  const focarTitulo = () => principal.querySelector("h1").focus({ preventScroll: true });

  function introducao() {
    tela(
      el("h1", { tabindex: "-1" }, licao.titulo),
      licao.introducao.map((bloco) =>
        el("section", { class: "explicacao" },
          el("h2", {}, bloco.titulo),
          el("p", {}, formatar(bloco.texto)),
          bloco.codigo ? blocoCodigo(bloco.codigo) : null)),
      el("button", {
        class: "botao",
        type: "button",
        onclick: () => {
          acertos = 0;
          pergunta(0);
        },
      }, `Responder ${total} perguntas`));
  }

  function pergunta(indice) {
    const dados = licao.perguntas[indice];
    const exercicio = tipos[dados.tipo](dados);
    const retorno = el("div", { class: "retorno", role: "status" });
    const responder = el("button", { class: "botao", type: "submit" }, "Responder");

    const formulario = el("form", {
      novalidate: true,
      onsubmit: (evento) => {
        evento.preventDefault();
        const resposta = exercicio.ler();
        if (resposta === null) {
          retorno.replaceChildren(el("p", {}, "Falta a sua resposta."));
          formulario.querySelector("input").focus();
          return;
        }
        corrigir(exercicio.acertou(resposta));
      },
    }, exercicio.corpo, responder);

    function corrigir(certo) {
      if (certo) acertos++;
      formulario.querySelectorAll("input").forEach((campo) => (campo.disabled = true));
      responder.remove();
      retorno.classList.add(certo ? "certo" : "errado");
      retorno.replaceChildren(
        el("p", { class: "veredito" }, certo ? "✓ Certo" : "✕ Ainda não"),
        ...(certo ? [] : [el("p", {}, "Resposta: ", formatar(exercicio.correta))]),
        el("p", {}, formatar(dados.explicacao)));

      const ultima = indice === total - 1;
      const continuar = el("button", {
        class: "botao",
        type: "button",
        // Segurar Enter ao responder não pode pular a explicação.
        onkeydown: (evento) => evento.repeat && evento.preventDefault(),
        onclick: () => (ultima ? resultado() : pergunta(indice + 1)),
      }, ultima ? "Ver resultado" : "Próxima pergunta");
      retorno.after(continuar);
      continuar.focus({ preventScroll: true });
      continuar.scrollIntoView({ block: "nearest" });
    }

    tela(
      el("p", { class: "contagem" }, `Pergunta ${indice + 1} de ${total}`),
      el("div", { class: "andamento", "aria-hidden": "true" },
        licao.perguntas.map((_, i) => el("span", { class: i <= indice ? "feito" : "" }))),
      el("h1", { class: "enunciado", tabindex: "-1" }, formatar(dados.enunciado)),
      formulario,
      retorno);
    focarTitulo();
  }

  function resultado() {
    tela(
      el("h1", { tabindex: "-1" }, `Você acertou ${acertos} de ${total}`),
      el("p", {}, acertos === total
        ? licao.conclusao
        : "Releia a explicação e tente de novo quando quiser. Errar não tira nada de você."),
      el("div", { class: "acoes" },
        el("a", { class: "botao", href: "#/" }, "Ir para o mapa"),
        el("button", {
          class: "botao secundario",
          type: "button",
          onclick: () => {
            introducao();
            focarTitulo();
          },
        }, "Refazer lição")));
    focarTitulo();
  }

  introducao();
}
