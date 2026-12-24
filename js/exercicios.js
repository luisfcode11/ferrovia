// Os quatro tipos de pergunta. Cada função recebe os dados da pergunta e devolve:
//   corpo      elementos que aparecem na tela
//   ler()      a resposta da pessoa, ou null se ainda não respondeu
//   acertou(r) true ou false
//   correta    texto com a resposta certa
import { blocoCodigo, el, formatar } from "./dom.js";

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

export const tipos = {
  "multipla-escolha"(p) {
    const { grupo, ler } = escolha(p.opcoes, p.enunciado);
    return {
      corpo: [p.codigo ? blocoCodigo(p.codigo) : null, grupo],
      ler,
      acertou: (r) => r === p.correta,
      correta: p.opcoes[p.correta],
    };
  },

  "prever-saida"(p) {
    const entrada = campo({ id: "saida" });
    return {
      corpo: [
        blocoCodigo(p.codigo),
        el("label", { class: "rotulo", for: "saida" }, "O programa mostra:"),
        entrada,
      ],
      ler: () => limpar(entrada.value) || null,
      acertou: (r) => r === limpar(p.resposta),
      correta: `\`${p.resposta}\``,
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
    };
  },
};
