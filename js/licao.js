// Conduz uma lição: mostra as etapas do JSON uma por vez e corrige as respostas.
import { el, formatar, paragrafos } from "./dom.js";
import { tipos } from "./exercicios.js";
import { criarVisualizador } from "./visualizador.js";

const NOMES = {
  situacao: "Situação",
  exemplo: "Exemplo passo a passo",
  previsao: "Sua previsão",
  execucao: "Execução",
  pergunta: "Pergunta",
  mudanca: "Sua vez de mudar",
  resumo: "Resumo",
};

const botao = (nome, acao, classe = "") =>
  el("button", {
    class: `botao ${classe}`,
    type: "button",
    // Segurar Enter não pode pular telas.
    onkeydown: (evento) => evento.repeat && evento.key === "Enter" && evento.preventDefault(),
    onclick: acao,
  }, nome);

/** Explica o porquê, tanto no acerto quanto no erro. */
function preencherRetorno(caixa, exercicio, dados, resposta, { previsao = false } = {}) {
  const certo = resposta !== null && exercicio.acertou(resposta);
  const dica = !certo && resposta !== null ? exercicio.dica(resposta) : null;
  caixa.classList.add(certo ? "certo" : "errado");
  caixa.replaceChildren(
    el("p", { class: "veredito" }, certo ? "✓ Certo" : "✕ Ainda não"),
    ...(previsao ? [el("p", {}, "Você previu: ", formatar(exercicio.texto(resposta)))] : []),
    ...(certo ? [] : [el("p", {}, previsao ? "Aconteceu: " : "Resposta: ", formatar(exercicio.correta))]),
    ...(dica ? paragrafos(dica) : []),
    ...paragrafos(dados.explicacao));
  return certo;
}

export function mostrarLicao(principal, licao, proxima) {
  const { etapas } = licao;
  const total = etapas.filter((e) => e.pergunta).length;
  let acertos = new Map(); // número da etapa -> acertou?
  let previsao = null;
  document.title = `${licao.titulo} | Ferrovia`;

  function tela(indice, conteudo, acoes) {
    const etapa = etapas[indice];
    principal.replaceChildren(
      el("div", { class: "coluna" },
        el("a", { class: "voltar", href: "#/mapa" }, "Sair para o mapa"),
        el("p", { class: "contagem" }, `${licao.titulo}: parte ${indice + 1} de ${etapas.length}`),
        el("div", { class: "andamento", "aria-hidden": "true" },
          etapas.map((_, i) => el("span", { class: i <= indice ? "feito" : "" }))),
        el("p", { class: "nome-etapa" }, NOMES[etapa.tipo]),
        el("h1", { class: etapa.tipo === "situacao" ? "" : "enunciado", tabindex: "-1" },
          formatar(etapa.titulo ?? etapa.pergunta.enunciado)),
        conteudo,
        el("div", { class: "acoes" },
          acoes,
          indice > 0 ? botao("Parte anterior", () => ir(indice - 1), "secundario") : null)));
  }

  function ir(indice, { focar = true } = {}) {
    const etapa = etapas[indice];
    if (etapa.tipo === "previsao" || etapa.tipo === "pergunta" || etapa.tipo === "mudanca") perguntar(indice);
    else if (etapa.tipo === "exemplo" || etapa.tipo === "execucao") demonstrar(indice);
    else if (etapa.tipo === "resumo") resumir(indice);
    else {
      tela(indice, [
        ...paragrafos(etapa.texto),
        etapa.termos
          ? el("section", { class: "termos" },
              el("h2", {}, "Palavras novas"),
              el("dl", {}, etapa.termos.map((t) =>
                el("div", {}, el("dt", {}, formatar(t.nome)), el("dd", {}, formatar(t.significado))))))
          : null,
      ], botao("Continuar", () => ir(indice + 1)));
    }
    scrollTo(0, 0);
    if (focar) principal.querySelector("h1").focus({ preventScroll: true });
  }

  function demonstrar(indice) {
    const etapa = etapas[indice];
    const retorno = el("div", { class: "retorno", role: "status" });
    const continuar = botao("Pular animação", () => ir(indice + 1), "secundario");
    const visualizador = criarVisualizador(etapa.cena, () => {
      if (continuar.textContent === "Continuar") return;
      continuar.textContent = "Continuar";
      continuar.classList.remove("secundario");
      if (etapa.tipo === "execucao" && previsao)
        preencherRetorno(retorno, previsao.exercicio, previsao.dados, previsao.resposta, { previsao: true });
    });
    tela(indice, [...(etapa.texto ? paragrafos(etapa.texto) : []), visualizador, retorno], continuar);
  }

  function perguntar(indice) {
    const etapa = etapas[indice];
    const dados = etapa.pergunta;
    const exercicio = tipos[dados.tipo](dados);
    const retorno = el("div", { class: "retorno", role: "status" });
    const preverAntes = etapa.tipo === "previsao";
    const responder = el("button", { class: "botao", type: "submit" },
      exercicio.botao ?? (preverAntes ? "Ver o que acontece" : "Responder"));
    const desistir = exercicio.podeDesistir ? botao("Mostrar a resposta", () => corrigir(null), "secundario") : null;

    const formulario = el("form", {
      novalidate: true,
      onsubmit: (evento) => {
        evento.preventDefault();
        const resposta = exercicio.ler();
        if (resposta === null) {
          retorno.replaceChildren(el("p", {}, formatar(exercicio.pendencia?.() ?? "Falta a sua resposta.")));
          formulario.querySelector("input").focus();
        } else if (preverAntes) {
          // A correção só aparece depois da execução.
          acertos.set(indice, exercicio.acertou(resposta));
          previsao = { exercicio, dados, resposta };
          ir(indice + 1);
        } else corrigir(resposta);
      },
    }, exercicio.corpo, el("div", { class: "acoes" }, responder, desistir));

    function corrigir(resposta) {
      acertos.set(indice, preencherRetorno(retorno, exercicio, dados, resposta));
      formulario.querySelectorAll("input, button").forEach((campo) => (campo.disabled = true));
      responder.parentElement.remove();
      const continuar = botao("Continuar", () => ir(indice + 1));
      principal.querySelector(".coluna > .acoes").prepend(continuar);
      continuar.focus({ preventScroll: true });
      continuar.scrollIntoView({ block: "nearest" });
    }

    tela(indice, [...(etapa.texto ? paragrafos(etapa.texto) : []), formulario, retorno]);
  }

  function resumir(indice) {
    const certas = [...acertos.values()].filter(Boolean).length;
    tela(indice, [
      el("p", {}, `Você acertou ${certas} de ${total}. `,
        certas === total ? "" : "Errar faz parte: refaça a lição quando quiser."),
    ], [
      proxima
        ? el("a", { class: "botao", href: `#/licao/${proxima.id}` }, `Próxima lição: ${proxima.titulo}`)
        : el("a", { class: "botao", href: "#/mapa" }, "Ir para o mapa"),
      botao("Refazer lição", () => {
        acertos = new Map();
        ir(0);
      }, "secundario"),
    ]);
  }

  ir(0, { focar: false });
}
