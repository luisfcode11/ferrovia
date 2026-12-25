// Ponto de partida: lê o endereço depois do # e mostra a tela certa.
import { el } from "./dom.js";
import { iniciarToque } from "./efeitos.js";
import { mostrarDiagnostico, mostrarInicio } from "./inicio.js";
import { mostrarMapa } from "./mapa.js";
import { mostrarLicao } from "./licao.js";
import { trocarTela } from "./movimento.js";
import { mostrarProgresso } from "./pagina-progresso.js";
import { abrirLicao, concluirLicao, lerProgresso } from "./progresso.js";
import { iniciarSom } from "./som.js";

const DADOS = new URL("../dados/", import.meta.url);
const principal = document.getElementById("conteudo");
const cache = new Map();
let navegacao = 0;

let recente = null; // estação que avançou desde a última vez que o mapa apareceu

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

/** Marca a lição como feita e devolve a situação da estação dela. */
function concluir(id, unidades) {
  concluirLicao(id, unidades.flatMap((u) => u.licoes.map((l) => l.id)));
  const { feitas } = lerProgresso();
  recente = unidades.findIndex((u) => u.licoes.some((l) => l.id === id));
  const { titulo, licoes } = unidades[recente];
  return { numero: recente, titulo, total: licoes.length, feitas: licoes.filter((l) => feitas.includes(l.id)).length };
}

async function navegar({ primeira = false } = {}) {
  const rota = location.hash.replace(/^#\/?/, "");
  const atual = ++navegacao;
  // Em rede lenta, avisa que o toque foi recebido.
  const aviso = setTimeout(() => {
    if (atual === navegacao) principal.replaceChildren(el("p", { class: "coluna", role: "status" }, "Carregando…"));
  }, 300);

  let mostrar;
  try {
    const { unidades } = await lerJson("trilha.json");
    const licoes = unidades.flatMap((u) => u.licoes);
    const posicao = licoes.findIndex((l) => rota === `licao/${l.id}`);
    const licao = posicao >= 0 ? await lerLicao(licoes[posicao].id) : null;
    if (atual !== navegacao) return; // a pessoa já foi para outra tela

    // Adianta a lição mais provável, para o próximo toque abrir na hora.
    const salva = licoes.find((l) => l.id === lerProgresso().posicao);
    const seguinte = licoes[posicao + 1];
    const provavel = posicao < 0 ? (salva ?? seguinte) : seguinte;
    if (provavel) lerLicao(provavel.id).catch(() => {});

    if (licao) {
      const { id } = licoes[posicao];
      mostrar = () => {
        abrirLicao(id);
        mostrarLicao(principal, licao, { proxima: seguinte, aoConcluir: () => concluir(id, unidades) });
      };
    } else if (rota === "") mostrar = () => mostrarInicio(principal, licoes, lerProgresso());
    else if (rota === "mapa") {
      mostrar = () => {
        mostrarMapa(principal, unidades, lerProgresso(), recente);
        recente = null;
      };
    } else if (rota === "diagnostico") mostrar = () => mostrarDiagnostico(principal, licoes[0]);
    else if (rota === "progresso") mostrar = () => mostrarProgresso(principal, licoes.map((l) => l.id));
    else mostrar = () => mostrarProblema("Página não encontrada", "Este endereço não leva a nenhuma lição.");
  } catch (erro) {
    if (atual !== navegacao) return;
    console.error(erro);
    mostrar = () => mostrarProblema("A página não carregou", "Confira sua conexão e recarregue a página.");
  } finally {
    clearTimeout(aviso);
  }
  const trocar = () => {
    if (atual !== navegacao) return;
    scrollTo(0, 0);
    mostrar();
    // Ao trocar de tela, leva o foco (e o leitor de tela) para o novo título.
    if (!primeira) principal.querySelector("h1").focus({ preventScroll: true });
  };
  if (primeira) trocar();
  else trocarTela(trocar);
}

document.querySelector(".pular").addEventListener("click", (evento) => {
  evento.preventDefault(); // não mexe no endereço, que é usado para navegar
  principal.focus();
});
addEventListener("hashchange", () => navegar());
iniciarSom(document.getElementById("botao-som"));
iniciarToque();
navegar({ primeira: true });
