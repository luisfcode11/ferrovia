// Ponto de partida: lê o endereço depois do # e mostra a tela certa.
import { el } from "./dom.js";
import { mostrarDiagnostico, mostrarInicio } from "./inicio.js";
import { mostrarMapa } from "./mapa.js";
import { mostrarLicao } from "./licao.js";

const DADOS = new URL("../dados/", import.meta.url);
const principal = document.getElementById("conteudo");
const cache = new Map();
let navegacao = 0;

/** Lê um JSON uma vez só por visita. Se falhar, a próxima tentativa busca de novo. */
function lerJson(caminho) {
  if (!cache.has(caminho)) {
    const pedido = fetch(new URL(caminho, DADOS)).then((resposta) => {
      if (!resposta.ok) throw new Error(`${caminho}: ${resposta.status}`);
      return resposta.json();
    });
    pedido.catch(() => cache.delete(caminho));
    cache.set(caminho, pedido);
  }
  return cache.get(caminho);
}

const lerLicao = (id) => lerJson(`licoes/${id}.json`);

function mostrarProblema(titulo, texto) {
  document.title = `${titulo} | Ferrovia`;
  principal.replaceChildren(
    el("div", { class: "coluna" },
      el("h1", { tabindex: "-1" }, titulo),
      el("p", {}, texto),
      el("p", {}, el("a", { href: "#/mapa" }, "Ir para o mapa"))));
}

async function navegar({ focar = true } = {}) {
  const rota = location.hash.replace(/^#\/?/, "");
  const atual = ++navegacao;
  // Em rede lenta, avisa que o toque foi recebido.
  const aviso = setTimeout(() => {
    if (atual === navegacao) principal.replaceChildren(el("p", { class: "coluna", role: "status" }, "Carregando…"));
  }, 300);

  try {
    const { unidades } = await lerJson("trilha.json");
    const licoes = unidades.flatMap((u) => u.licoes);
    const posicao = licoes.findIndex((l) => rota === `licao/${l.id}`);
    const licao = posicao >= 0 ? await lerLicao(licoes[posicao].id) : null;
    if (atual !== navegacao) return; // a pessoa já foi para outra tela

    // Adianta a lição mais provável, para o próximo toque abrir na hora.
    const seguinte = licoes[posicao + 1];
    if (seguinte) lerLicao(seguinte.id).catch(() => {});

    if (licao) mostrarLicao(principal, licao, seguinte);
    else if (rota === "") mostrarInicio(principal, licoes[0]);
    else if (rota === "mapa") mostrarMapa(principal, unidades);
    else if (rota === "diagnostico") mostrarDiagnostico(principal, licoes[0]);
    else mostrarProblema("Página não encontrada", "Este endereço não leva a nenhuma lição.");
  } catch (erro) {
    if (atual !== navegacao) return;
    console.error(erro);
    mostrarProblema("A página não carregou", "Confira sua conexão e recarregue a página.");
  } finally {
    clearTimeout(aviso);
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
