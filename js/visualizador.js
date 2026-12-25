// Visualizador: à esquerda as linhas (código ou instruções), à direita a memória.
// Os dados vêm da "cena" no JSON da lição. Cada passo descreve o estado completo,
// e o visualizador compara com o passo anterior para saber o que animar.
import { el, formatar, svg } from "./dom.js";
import { animar, rolar, TEMPO } from "./movimento.js";
import { tocar } from "./som.js";

const ALTURA = 60; // altura de cada gaveta
const PASSO = 72; // distância entre o topo de uma gaveta e o da próxima

/** Um passo que não informa `itens` ou `tela` mantém os do passo anterior. */
function completar(passos) {
  let itens = [];
  let tela = [];
  return passos.map((passo) => {
    itens = passo.itens ?? itens.map(({ de, ...item }) => item);
    tela = passo.tela ?? tela;
    return { ...passo, itens, tela };
  });
}

function descrever(cena, passo) {
  const partes = [];
  if (passo.linha) partes.push(`Linha destacada: ${cena.linhas[passo.linha - 1].trim()}`);
  if (passo.itens.length) {
    const itens = passo.itens.map((i) => `${i.nome}: ${i.valor || "vazio"}${i.selo ? `, ${i.selo}` : ""}`);
    partes.push(`${cena.tituloMemoria ?? "Memória"}: ${itens.join("; ")}.`);
  }
  if (passo.tela.length) partes.push(`${cena.tituloTela ?? "Tela"}: ${passo.tela.join("; ")}.`);
  return partes.join(" ");
}

function desenharGaveta(item, y, largura, destaque) {
  const posicao = { transform: `translate(1 ${y})` };
  const classe = `gaveta ${item.estado ?? ""} ${destaque ? "mudou" : ""}`;
  const caixa = svg("g", {}, svg("rect", { class: "caixa", width: largura, height: ALTURA, rx: 6 }));
  const valor = svg("text", { class: `valor ${item.valor ? "" : "vazio"}`, x: 14, y: 47 }, item.valor || "vazio");
  const conteudo = svg("g", {},
    svg("text", { class: "nome", x: 14, y: 21 }, item.nome),
    item.selo ? svg("text", { class: "selo", x: largura - 12, y: 21, "text-anchor": "end" }, item.selo) : null,
    item.cadeado
      ? svg("g", { class: "cadeado", transform: `translate(${largura - 28} 30)` },
          svg("path", { d: "M3 9V6a5 5 0 0 1 10 0v3" }),
          svg("rect", { y: 9, width: 16, height: 12, rx: 2 }))
      : null,
    valor);
  return {
    // Caixas e textos ficam em camadas separadas para o valor passar por cima das caixas.
    fundo: svg("g", { ...posicao, class: classe }, caixa),
    frente: svg("g", { ...posicao, class: classe }, conteudo),
    caixa,
    conteudo,
    valor,
    mudou: destaque,
  };
}

function desenharSeta(deY, paraY, x) {
  const a = deY + ALTURA / 2;
  const b = paraY + ALTURA / 2;
  return svg("g", { class: "seta" },
    svg("path", { d: `M${x + 2} ${a}C${x + 38} ${a} ${x + 38} ${b} ${x + 10} ${b}` }),
    svg("path", { class: "ponta", d: `M${x + 3} ${b}l10 -6v12z` }));
}

/** Cria o visualizador. `aoTerminar` é chamado quando a pessoa chega ao último passo. */
export function criarVisualizador(cena, aoTerminar) {
  const passos = completar(cena.passos);
  const maximoItens = Math.max(...passos.map((p) => p.itens.length));
  const maximoTela = Math.max(...passos.map((p) => p.tela.length));
  const temSeta = passos.some((p) => p.itens.some((i) => i.de));
  const temTela = cena.passos.some((p) => p.tela);
  const largura = temSeta ? 276 : 318;
  // Mensagens e comandos não são linhas de um arquivo: numerar confundiria.
  const numerar = !cena.mensagemReal && !cena.terminalReal;
  let atual = 0;

  const barra = el("span", { class: "barra" });
  const linhas = cena.linhas.map((texto) => el("li", {}, texto));
  const memoria = svg("svg", { class: "memoria", viewBox: `0 0 320 ${maximoItens * PASSO - PASSO + ALTURA + 2}` });
  const tela = el("div", { class: "tela", style: `min-height:${Math.max(1, maximoTela) * 1.6 + 1.5}em` });
  const textos = passos.map((passo) =>
    el("div", { class: "fala" }, el("p", { class: "etapa" }, passo.etapa), el("p", {}, formatar(passo.texto))));
  const contador = el("p", { class: "contador" });
  const leitor = el("p", { class: "so-leitor", role: "status" });

  function animarMudancas(antes, depois, desenhos) {
    const indiceAntes = new Map(antes.itens.map((item, i) => [item.id, i]));
    depois.itens.forEach((item, i) => {
      const d = desenhos[i];
      const j = indiceAntes.get(item.id);
      const anterior = antes.itens[j];
      const origem = item.de ? depois.itens.findIndex((o) => o.id === item.de) : -1;

      if (!anterior) {
        for (const no of [d.caixa, d.conteudo])
          animar(no, [{ opacity: 0, transform: "translateY(-14px)" }, { opacity: 1, transform: "none" }]);
      } else if (j !== i) {
        for (const no of [d.caixa, d.conteudo])
          animar(no, [{ transform: `translateY(${(j - i) * PASSO}px)` }, { transform: "none" }]);
      }

      const trocou = (anterior?.valor ?? "") !== item.valor;
      if (origem >= 0) {
        // O valor viaja de uma gaveta para a outra.
        animar(d.valor, [{ transform: `translateY(${(origem - i) * PASSO}px)` }, { transform: "none" }],
          { duration: TEMPO.estadoLongo, easing: "ease-in-out" });
      } else if (anterior && trocou) {
        // O valor antigo sai antes de o novo entrar: a gaveta nunca guarda os dois.
        const antigo = svg("text", { class: `valor ${anterior.valor ? "" : "vazio"}`, x: 14, y: 47 }, anterior.valor || "vazio");
        const saida = animar(antigo, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(40px)" }],
          { duration: 90, fill: "both" });
        if (saida) {
          d.valor.before(antigo);
          saida.onfinish = () => antigo.remove();
        }
        animar(d.valor, [{ opacity: 0, transform: "translateX(-14px)" }, { opacity: 1, transform: "none" }],
          { duration: 150, delay: 90 });
      }

      if (item.estado === "recusada" && anterior?.estado !== "recusada") {
        for (const no of [d.caixa, d.conteudo])
          animar(no, [0, -5, 5, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: TEMPO.estadoLongo });
      }
    });
  }

  /** Em tela pequena, rola o necessário para a mudança acontecer à vista da pessoa. */
  function enquadrar(mudancas) {
    const inicio = raiz.getBoundingClientRect().top;
    const fimControles = palco.getBoundingClientRect().bottom + controles.offsetHeight + 16;
    if (inicio >= 0 && fimControles <= innerHeight) return; // já cabe tudo
    const visivelAte = innerHeight - controles.offsetHeight - 8;
    const fim = Math.max(...mudancas.map((no) => no.getBoundingClientRect().bottom), 0);
    rolar(scrollY + Math.max(inicio, fim - visivelAte));
  }

  function mostrar(indice, anterior) {
    atual = indice;
    const passo = passos[indice];
    const antes = anterior == null ? null : passos[anterior];

    // Linha atual
    const yAntes = barra.isConnected ? barra.getBoundingClientRect().top : null;
    linhas.forEach((linha, i) => {
      if (i + 1 === passo.linha) linha.setAttribute("aria-current", "step");
      else linha.removeAttribute("aria-current");
    });
    if (passo.linha) {
      linhas[passo.linha - 1].prepend(barra);
      if (yAntes !== null) {
        const distancia = yAntes - barra.getBoundingClientRect().top;
        if (distancia) animar(barra, [{ transform: `translateY(${distancia}px)` }, { transform: "none" }]);
      }
    } else barra.remove();

    // Memória
    const mudou = (item) => {
      if (!antes) return false;
      const velho = antes.itens.find((i) => i.id === item.id);
      return !velho || velho.valor !== item.valor || (item.estado === "recusada" && velho.estado !== "recusada");
    };
    const desenhos = passo.itens.map((item, i) => desenharGaveta(item, i * PASSO + 1, largura, mudou(item)));
    const setas = passo.itens.flatMap((item, i) => {
      const origem = item.de ? passo.itens.findIndex((o) => o.id === item.de) : -1;
      return origem < 0 ? [] : [desenharSeta(origem * PASSO, i * PASSO, largura)];
    });
    const vazia = desenhos.length ? [] : [svg("text", { class: "valor vazio", x: 2, y: 24 }, "vazia")];
    memoria.replaceChildren(...vazia, ...desenhos.map((d) => d.fundo), ...setas, ...desenhos.map((d) => d.frente));
    if (antes) animarMudancas(antes, passo, desenhos);

    // Tela
    const novas = passo.tela.map((texto) => el("div", {}, texto));
    tela.replaceChildren(...novas);
    if (antes) novas.slice(antes.tela.length).forEach((n) => animar(n, [{ opacity: 0 }, { opacity: 1 }]));

    // Explicação e controles
    textos.forEach((texto, i) => texto.classList.toggle("visivel", i === indice));
    contador.textContent = `Passo ${indice + 1} de ${passos.length}`;
    const fala = [...textos[indice].children].map((p) => p.textContent).join(". ");
    leitor.textContent = `${contador.textContent}. ${fala} ${descrever(cena, passo)}`;
    voltar.setAttribute("aria-disabled", indice === 0);
    reiniciar.setAttribute("aria-disabled", indice === 0);
    proximo.setAttribute("aria-disabled", indice === passos.length - 1);
    if (indice === passos.length - 1) aoTerminar?.();
    if (antes) enquadrar([...desenhos.filter((d) => d.mudou).map((d) => d.caixa), ...novas.slice(antes.tela.length)]);
  }

  const ir = (indice) => {
    if (indice >= 0 && indice < passos.length && indice !== atual) {
      tocar("passo", indice);
      mostrar(indice, atual);
    }
  };
  // aria-disabled em vez de disabled: o botão não perde o foco do teclado no último passo.
  const botao = (nome, classe, acao) => el("button", { type: "button", class: `botao ${classe}`, onclick: acao }, nome);
  const voltar = botao("Voltar", "secundario", () => ir(atual - 1));
  const proximo = botao("Próximo", "", () => ir(atual + 1));
  const reiniciar = botao("Reiniciar", "secundario", () => ir(0));

  const palco = el("div", { class: "palco" },
    el("section", {},
      el("h2", {}, cena.tituloLinhas ?? (cena.codigo ? "Código" : "Instruções")),
      el("ol", { class: `linhas ${cena.codigo ? "mono" : ""} ${numerar ? "" : "sem-numero"}` }, linhas)),
    el("section", { "aria-hidden": "true" },
      el("h2", {}, cena.tituloMemoria ?? "Memória"),
      memoria,
      temTela ? [el("h2", {}, cena.tituloTela ?? "Tela"), tela] : null));
  const controles = el("div", { class: "controles" }, voltar, proximo, reiniciar);
  const raiz = el("div", {
    class: "visualizador",
    role: "group",
    "aria-label": "Execução passo a passo",
    onkeydown: (evento) => {
      const sentido = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
      if (!sentido || evento.altKey || evento.ctrlKey || evento.metaKey) return;
      evento.preventDefault();
      ir(atual + sentido);
    },
  },
    el("div", { class: "falas", "aria-hidden": "true" }, contador, el("div", { class: "pilha" }, textos)),
    leitor,
    palco,
    controles,
    el("p", { class: "dica-teclado" }, "No teclado, use Tab para chegar aos botões e depois as setas ← e →."));

  mostrar(0);
  return raiz;
}
