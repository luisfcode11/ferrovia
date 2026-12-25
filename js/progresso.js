// Progresso salvo no navegador: lições feitas e posição na trilha.
// `ordem` é sempre a lista de ids das lições, na ordem da trilha.
const CHAVE = "ferrovia:progresso";
const VERSAO = 1;
const VAZIO = { feitas: [], posicao: null };

// Cópia usada quando o navegador não deixa salvar (alguns modos privados, por exemplo).
let copia = null;

/** Aceita só o formato esperado; devolve null para qualquer outra coisa. */
function validar(dados) {
  if (dados?.versao !== VERSAO || !Array.isArray(dados.feitas)) return null;
  if (!dados.feitas.every((id) => typeof id === "string")) return null;
  if (dados.posicao !== null && typeof dados.posicao !== "string") return null;
  return { feitas: [...new Set(dados.feitas)], posicao: dados.posicao };
}

/** Lê do navegador a cada vez, para duas abas abertas não apagarem o avanço uma da outra. */
export function lerProgresso() {
  if (copia) return copia;
  try {
    return validar(JSON.parse(localStorage.getItem(CHAVE))) ?? VAZIO;
  } catch {
    return VAZIO;
  }
}

function salvar(progresso) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ versao: VERSAO, ...progresso }));
    copia = null;
  } catch {
    copia = progresso;
  }
}

/** Falso quando o progresso só vai durar até a página fechar. */
export const estaSalvando = () => copia === null;

/** A primeira lição por fazer a partir de `id`; se não houver, o próprio `id`. */
function porFazer(id, feitas, ordem) {
  return ordem.slice(ordem.indexOf(id)).find((outro) => !feitas.includes(outro)) ?? id;
}

export function abrirLicao(id) {
  const { feitas, posicao } = lerProgresso();
  // Rever uma lição já feita não muda a posição.
  if (!feitas.includes(id) && posicao !== id) salvar({ feitas, posicao: id });
}

export function concluirLicao(id, ordem) {
  const { feitas: antes, posicao } = lerProgresso();
  const feitas = antes.includes(id) ? antes : [...antes, id];
  salvar({ feitas, posicao: posicao === null || posicao === id ? porFazer(id, feitas, ordem) : posicao });
}

export function apagarProgresso() {
  copia = null;
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    copia = VAZIO;
  }
}

export function exportarProgresso(agora = new Date()) {
  const { feitas, posicao } = lerProgresso();
  return JSON.stringify({ site: "ferrovia", versao: VERSAO, exportadoEm: agora.toISOString(), feitas, posicao }, null, 2);
}

/**
 * Soma o conteúdo de um arquivo exportado ao progresso atual.
 * Devolve quantas lições eram novas e quantas não existem no site. Lança um Error com mensagem para a pessoa.
 */
export function importarProgresso(texto, ordem) {
  let dados;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new Error("Este arquivo não é um progresso da Ferrovia. Escolha o arquivo .json que você exportou aqui.");
  }
  if (dados?.site === "ferrovia" && dados.versao > VERSAO)
    throw new Error("Este arquivo veio de uma versão mais nova do site. Recarregue a página e tente de novo.");
  const importado = dados?.site === "ferrovia" ? validar(dados) : null;
  if (!importado)
    throw new Error("Este arquivo não é um progresso da Ferrovia. Escolha o arquivo .json que você exportou aqui.");

  const atual = lerProgresso();
  const conhecidas = importado.feitas.filter((id) => ordem.includes(id));
  const novas = conhecidas.filter((id) => !atual.feitas.includes(id));
  const feitas = [...atual.feitas, ...novas];
  // Fica a posição mais adiantada das duas.
  const mais = Math.max(ordem.indexOf(atual.posicao), ordem.indexOf(importado.posicao));
  salvar({ feitas, posicao: mais < 0 ? null : porFazer(ordem[mais], feitas, ordem) });
  return { novas: novas.length, desconhecidas: importado.feitas.length - conhecidas.length };
}
