// Ponto de partida: lê o endereço (#/ ou #/licao/nome) e mostra a tela certa.
import { el } from "./dom.js";
import { mostrarMapa } from "./mapa.js";
import { mostrarLicao } from "./licao.js";

const DADOS = new URL("../dados/", import.meta.url);
const principal = document.getElementById("conteudo");
let navegacao = 0;

async function lerJson(caminho) {
  const resposta = await fetch(new URL(caminho, DADOS));
  if (!resposta.ok) throw new Error(`${caminho}: ${resposta.status}`);
  return resposta.json();
}

function mostrarProblema(titulo, texto) {
  document.title = `${titulo} | Ferrovia`;
  principal.replaceChildren(
    el("div", { class: "coluna" },
      el("h1", { tabindex: "-1" }, titulo),
      el("p", {}, texto),
      el("p", {}, el("a", { href: "#/" }, "Voltar ao mapa"))),
  );
}

async function navegar({ focar = true } = {}) {
  const rota = location.hash.replace(/^#\/?/, "");
  if (rota === "conteudo") return; // link "Pular para o conteúdo"

  const atual = ++navegacao;
  try {
    const trilha = await lerJson("trilha.json");
    const id = rota.match(/^licao\/([a-z0-9-]+)$/)?.[1];
    const existe = trilha.unidades.some((u) => u.licoes.some((l) => l.id === id));
    const licao = existe ? await lerJson(`licoes/${id}.json`) : null;
    if (atual !== navegacao) return; // a pessoa já foi para outra tela

    if (licao) mostrarLicao(principal, licao);
    else if (rota === "") mostrarMapa(principal, trilha);
    else mostrarProblema("Página não encontrada", "Este endereço não leva a nenhuma lição.");
  } catch (erro) {
    if (atual !== navegacao) return;
    console.error(erro);
    mostrarProblema("A lição não carregou", "Confira sua conexão e recarregue a página.");
  }
  scrollTo(0, 0);
  // Ao trocar de tela, leva o foco (e o leitor de tela) para o novo título.
  if (focar) principal.querySelector("h1")?.focus({ preventScroll: true });
}

document.querySelector(".pular").addEventListener("click", (evento) => {
  evento.preventDefault(); // não mexe no endereço, que é usado para navegar
  principal.focus();
});
addEventListener("hashchange", () => navegar());
navegar({ focar: false });
