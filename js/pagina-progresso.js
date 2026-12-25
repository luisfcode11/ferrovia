// Página "Seu progresso": exportar, importar e apagar.
import { el } from "./dom.js";
import { apagarProgresso, estaSalvando, exportarProgresso, importarProgresso, lerProgresso } from "./progresso.js";

const licoes = (n) => `${n} ${n === 1 ? "lição" : "lições"}`;

function baixar(texto) {
  const endereco = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
  el("a", { href: endereco, download: `ferrovia-progresso-${new Date().toLocaleDateString("sv")}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(endereco), 10000);
}

/** `ordem`: ids das lições, na ordem da trilha. */
export function mostrarProgresso(principal, ordem) {
  document.title = "Seu progresso | Ferrovia";
  const resumo = el("p", { class: "abertura" });
  const aviso = el("p", { class: "aviso", role: "status" });
  const botao = (nome, acao, classe = "secundario") => el("button", { type: "button", class: `botao ${classe}`, onclick: acao }, nome);

  function atualizar(mensagem) {
    const { feitas, posicao } = lerProgresso();
    const total = ordem.filter((id) => feitas.includes(id)).length;
    resumo.textContent = `Você fez ${total} de ${licoes(ordem.length)}.`;
    exportar.disabled = apagar.disabled = !feitas.length && !posicao;
    aviso.textContent = mensagem ?? (estaSalvando() ? "" : "Este navegador não está deixando salvar. Exporte antes de fechar a página.");
    // No celular, o botão usado pode estar longe da mensagem.
    if (mensagem) aviso.scrollIntoView({ block: "nearest" });
  }

  const exportar = botao("Exportar", () => {
    baixar(exportarProgresso());
    atualizar("Arquivo criado. Procure em Downloads um nome que começa com ferrovia-progresso.");
  });

  const arquivo = el("input", {
    type: "file",
    accept: ".json,application/json",
    hidden: true,
    onchange: async () => {
      const [escolhido] = arquivo.files;
      if (!escolhido) return;
      try {
        const { novas, desconhecidas } = importarProgresso(await escolhido.text(), ordem);
        const sobra = desconhecidas ? ` O arquivo cita ${licoes(desconhecidas)} que o site não tem.` : "";
        atualizar(`Progresso importado: ${novas ? `${licoes(novas)} a mais` : "nenhuma lição nova"}.${sobra}`);
      } catch (erro) {
        atualizar(erro.message);
      }
      arquivo.value = ""; // permite escolher o mesmo arquivo de novo
    },
  });
  const importar = botao("Importar", () => arquivo.click());

  const apagar = botao("Apagar", () => {
    confirmacao.hidden = false;
    apagar.hidden = true;
    cancelar.focus();
  });
  const fechar = () => {
    confirmacao.hidden = true;
    apagar.hidden = false;
  };
  const cancelar = botao("Cancelar", () => {
    fechar();
    apagar.focus();
  });
  const confirmacao = el("div", { class: "confirmacao", role: "group", "aria-labelledby": "pergunta-apagar", hidden: true },
    el("p", { id: "pergunta-apagar" }, "Apagar as lições feitas e a sua posição? Não dá para desfazer."),
    el("div", { class: "acoes" },
      botao("Apagar tudo", () => {
        apagarProgresso();
        fechar();
        atualizar("Progresso apagado.");
        principal.querySelector("h1").focus({ preventScroll: true });
      }, ""),
      cancelar));

  const secao = (titulo, texto, ...conteudo) => el("section", { class: "opcao-progresso" }, el("h2", {}, titulo), el("p", {}, texto), conteudo);
  principal.replaceChildren(
    el("div", { class: "coluna" },
      el("a", { class: "voltar", href: "#/mapa" }, "Ir para o mapa"),
      el("h1", { tabindex: "-1" }, "Seu progresso"),
      resumo,
      el("p", {}, "O progresso fica salvo só neste navegador, neste aparelho. Alguns navegadores apagam dados de sites que você passa dias sem abrir. Para garantir, exporte de vez em quando."),
      aviso,
      secao("Exportar", "Baixa um arquivo com as lições feitas e a sua posição. Use como cópia de segurança ou para levar a outro aparelho.", exportar),
      secao("Importar", "Lê um arquivo exportado aqui e soma ao que já está neste navegador. Nada é perdido.", importar, arquivo),
      secao("Apagar", "Remove as lições feitas e a sua posição deste navegador. O tema e o som continuam como estão.", apagar, confirmacao)));
  atualizar();
}
