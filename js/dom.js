// Funções pequenas para montar a página sem usar innerHTML.

/** Cria um elemento: el("p", { class: "nota" }, "texto", outroElemento) */
export function el(nome, atributos = {}, ...filhos) {
  const no = document.createElement(nome);
  for (const [chave, valor] of Object.entries(atributos)) {
    if (valor === false || valor == null) continue;
    if (chave.startsWith("on")) no.addEventListener(chave.slice(2), valor);
    else no.setAttribute(chave, valor === true ? "" : valor);
  }
  no.append(...filhos.flat().filter((f) => f != null));
  return no;
}

/** Converte `código` e **negrito** dos arquivos JSON em elementos. */
export function formatar(texto) {
  return texto
    .split(/(`[^`]+`|\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((parte) => {
      if (parte.length > 2 && parte.startsWith("`")) return el("code", {}, parte.slice(1, -1));
      if (parte.length > 4 && parte.startsWith("**")) return el("strong", {}, parte.slice(2, -2));
      return parte;
    });
}

/** Bloco de código. `partes` aceita texto e elementos (usado na lacuna). */
export function blocoCodigo(...partes) {
  return el("pre", { class: "codigo" }, el("code", {}, ...partes));
}
