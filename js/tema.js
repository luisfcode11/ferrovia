// Tema claro/escuro. Três opções: seguir o sistema (padrão), claro ou escuro.
(() => {
  const CHAVE = "ferrovia:tema";
  const OPCOES = ["sistema", "claro", "escuro"];
  const FUNDOS = { claro: "#FAF9F5", escuro: "#1F1E1D" };
  const sistemaEscuro = matchMedia("(prefers-color-scheme: dark)");

  // O navegador pode bloquear o armazenamento; nesse caso o tema só não é lembrado.
  function ler() {
    try {
      const salvo = localStorage.getItem(CHAVE);
      return OPCOES.includes(salvo) ? salvo : "sistema";
    } catch {
      return "sistema";
    }
  }
  function salvar(opcao) {
    try {
      localStorage.setItem(CHAVE, opcao);
    } catch {}
  }

  let opcao = ler();

  function aplicar() {
    const tema = opcao === "sistema" ? (sistemaEscuro.matches ? "escuro" : "claro") : opcao;
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]').content = FUNDOS[tema];
    const botao = document.getElementById("botao-tema");
    if (botao) botao.textContent = `Tema: ${opcao}`;
  }

  aplicar();
  sistemaEscuro.addEventListener("change", aplicar);
  document.addEventListener("DOMContentLoaded", () => {
    aplicar();
    document.getElementById("botao-tema").addEventListener("click", () => {
      opcao = OPCOES[(OPCOES.indexOf(opcao) + 1) % OPCOES.length];
      salvar(opcao);
      aplicar();
    });
  });
})();
