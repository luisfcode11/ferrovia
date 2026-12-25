// Os tipos de pergunta. Cada função recebe os dados da pergunta e devolve:
//   corpo      elementos que aparecem na tela
//   ler()      a resposta da pessoa, ou null se ainda não respondeu
//   acertou(r) true ou false
//   correta    texto com a resposta certa
//   texto(r)   a resposta da pessoa, em texto
//   dica(r)    por que essa resposta não serve (opcional)
import { blocoCodigo, el, formatar } from "./dom.js";
import { animar } from "./movimento.js";

function escolha(opcoes, enunciado, extra = "") {
  const grupo = el("fieldset", { class: `opcoes ${extra}` },
    el("legend", { class: "so-leitor" }, formatar(enunciado)),
    opcoes.map((opcao, i) =>
      el("label", { class: "opcao" },
        el("input", { type: "radio", name: "resposta", value: String(i) }),
        el("span", {}, formatar(opcao)))));
  const ler = () => {
    const marcada = grupo.querySelector("input:checked");
    return marcada ? Number(marcada.value) : null;
  };
  return { grupo, ler };
}

function campo(atributos) {
  return el("input", {
    type: "text",
    class: "campo",
    autocomplete: "off",
    autocapitalize: "none",
    autocorrect: "off",
    spellcheck: "false",
    ...atributos,
  });
}

const limpar = (texto) => texto.trim().replace(/\s+/g, " ");

/** Código ou lista de instruções que acompanha a pergunta. */
const apoio = (p) => [
  p.codigo ? blocoCodigo(p.codigo) : null,
  p.linhas ? el("ol", { class: "linhas" }, p.linhas.map((linha) => el("li", {}, linha))) : null,
];

export const tipos = {
  "multipla-escolha"(p) {
    const textos = p.opcoes.map((o) => o.texto);
    const { grupo, ler } = escolha(textos, p.enunciado);
    return {
      corpo: [...apoio(p), grupo],
      ler,
      acertou: (r) => r === p.correta,
      correta: textos[p.correta],
      texto: (r) => textos[r],
      dica: (r) => p.opcoes[r].porque,
    };
  },

  "prever-saida"(p) {
    const entrada = campo({ id: "saida" });
    return {
      corpo: [
        ...apoio(p),
        el("label", { class: "rotulo", for: "saida" }, p.rotulo ?? "O programa mostra:"),
        entrada,
      ],
      ler: () => limpar(entrada.value) || null,
      acertou: (r) => r === limpar(p.resposta),
      correta: `\`${p.resposta}\``,
      texto: (r) => r,
      dica: (r) => p.errosComuns?.[r] ?? p.seErrar,
    };
  },

  compila(p) {
    const opcoes = ["Compila", "Não compila"];
    const { grupo, ler } = escolha(opcoes, p.enunciado, "lado-a-lado");
    const certa = p.compila ? 0 : 1;
    return {
      corpo: [blocoCodigo(p.codigo), grupo],
      ler,
      acertou: (r) => r === certa,
      correta: opcoes[certa],
      texto: (r) => opcoes[r],
      dica: () => p.seErrar,
    };
  },

  lacuna(p) {
    const [antes, depois] = p.codigo.split("___");
    const entrada = campo({ "aria-label": "Código que falta", size: "7" });
    return {
      corpo: [blocoCodigo(antes, entrada, depois)],
      ler: () => limpar(entrada.value) || null,
      acertou: (r) => p.respostas.includes(r),
      correta: `\`${p.respostas[0]}\``,
      texto: (r) => r,
      dica: (r) => p.errosComuns?.[r] ?? p.seErrar,
    };
  },

  ordenar(p) {
    const aviso = el("p", { class: "so-leitor", role: "status" });
    const itens = p.itens.map((texto, id) => {
      const mover = (sentido) => {
        const vizinho = sentido < 0 ? li.previousElementSibling : li.nextElementSibling;
        if (!vizinho) return;
        const antes = [li, vizinho].map((no) => no.getBoundingClientRect().top);
        // Move o vizinho, não o item: assim o botão usado continua com o foco.
        if (sentido < 0) li.after(vizinho);
        else li.before(vizinho);
        [li, vizinho].forEach((no, i) => {
          const distancia = antes[i] - no.getBoundingClientRect().top;
          animar(no, [{ transform: `translateY(${distancia}px)` }, { transform: "none" }], { duration: 200 });
        });
        atualizar();
        aviso.textContent = `${texto} Agora na posição ${[...lista.children].indexOf(li) + 1}.`;
      };
      const seta = (simbolo, nome, sentido) =>
        el("button", { type: "button", class: "mover", "aria-label": `${nome}: ${texto}`, onclick: () => mover(sentido) }, simbolo);
      const li = el("li", { "data-id": id },
        el("span", {}, texto), seta("↑", "Subir", -1), seta("↓", "Descer", 1));
      return li;
    });
    const lista = el("ol", { class: "ordenar" }, itens);
    const ordem = () => [...lista.children].map((li) => Number(li.dataset.id));
    const atualizar = () =>
      [...lista.children].forEach((li, i, todos) => {
        const [subir, descer] = li.querySelectorAll("button");
        subir.setAttribute("aria-disabled", i === 0);
        descer.setAttribute("aria-disabled", i === todos.length - 1);
      });
    atualizar();
    const numerar = (ids) => ids.map((id, i) => `${i + 1}. ${p.itens[id]}`).join(" ");
    return {
      corpo: [lista, aviso],
      ler: ordem,
      acertou: (r) => p.ordens.some((certa) => certa.join() === r.join()),
      correta: numerar(p.ordens[0]),
      texto: numerar,
      dica: () => p.seErrar,
    };
  },

  // Terminal de mentira: só conhece os comandos descritos no JSON.
  terminal(p) {
    const marcas = new Set();
    const historico = el("div", { class: "historico", role: "log" });
    const entrada = campo({ id: "comando", placeholder: "digite aqui" });
    let pendencia = "Digite um comando e aperte Enter.";
    return {
      corpo: [
        el("div", { class: "terminal" },
          historico,
          el("label", { class: "so-leitor", for: "comando" }, "Comando"),
          el("div", { class: "entrada-terminal" }, el("span", { "aria-hidden": "true" }, "$"), entrada)),
      ],
      botao: "Enviar comando",
      podeDesistir: true,
      ler() {
        const comando = limpar(entrada.value);
        if (!comando) return null;
        const regra = p.comandos.find((c) => c.digite === comando && (!c.se || marcas.has(c.se)));
        const resposta = regra ? regra.responde : `bash: ${comando.split(" ")[0]}: command not found`;
        historico.append(el("div", {}, `$ ${comando}`), ...(resposta ? [el("div", {}, resposta)] : []));
        entrada.value = "";
        pendencia = regra?.dica ?? p.desconhecido;
        if (regra?.marca) marcas.add(regra.marca);
        return regra?.conclui ? comando : null;
      },
      pendencia: () => pendencia,
      acertou: () => true,
      correta: p.correta,
      texto: (r) => r,
      dica: () => p.seErrar,
    };
  },
};
