// Sons curtos criados na hora com a Web Audio API, sem arquivos de áudio.
// Nenhum som traz informação sozinho: tudo o que ele indica também aparece na tela.
const CHAVE = "ferrovia:som";
const VOLUME = 0.12;

// Cada nota: [frequência inicial, frequência final, início, duração], em Hz e segundos.
const SONS = {
  toque: () => [[520, 430, 0, 0.05]],
  // O tom sobe a cada passo do visualizador e desce ao voltar.
  passo: (indice = 0) => [[330 * 2 ** (indice / 6), 330 * 2 ** (indice / 6), 0, 0.09]],
  erro: () => [[262, 220, 0, 0.18]],
  acerto: () => [[659, 659, 0, 0.1], [880, 880, 0.08, 0.18]],
  conclusao: () => [[523, 523, 0, 0.12], [659, 659, 0.09, 0.12], [784, 784, 0.18, 0.12], [1047, 1047, 0.27, 0.32]],
};
const PRIORIDADE = Object.keys(SONS);

let ligado = ler();
let contexto = null;
let saida = null;
let pendente = null;

function ler() {
  try {
    return localStorage.getItem(CHAVE) !== "desligado";
  } catch {
    return true;
  }
}

/** Só pode ser chamada em resposta a um toque ou tecla: antes disso o navegador bloqueia áudio. */
function prepararAudio() {
  if (!ligado || !window.AudioContext) return;
  if (!contexto) {
    contexto = new AudioContext({ latencyHint: "interactive" });
    saida = contexto.createGain();
    saida.gain.value = VOLUME;
    saida.connect(contexto.destination);
  }
  if (contexto.state !== "running") contexto.resume().catch(() => {});
}

function sintetizar(notas) {
  for (const [de, para, inicio, duracao] of notas) {
    const t = contexto.currentTime + inicio;
    const oscilador = contexto.createOscillator();
    const volume = contexto.createGain();
    oscilador.type = "triangle";
    oscilador.frequency.setValueAtTime(de, t);
    oscilador.frequency.exponentialRampToValueAtTime(para, t + duracao);
    // Sobe e desce suavemente, para não estalar.
    volume.gain.setValueAtTime(0.0001, t);
    volume.gain.exponentialRampToValueAtTime(1, t + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    oscilador.connect(volume).connect(saida);
    oscilador.start(t);
    oscilador.stop(t + duracao);
  }
}

/** Pede um som. Se a mesma ação pedir vários, só o mais importante toca. */
export function tocar(nome, detalhe) {
  if (!ligado || !contexto) return;
  if (!pendente) {
    setTimeout(() => {
      const { nome, detalhe } = pendente;
      pendente = null;
      if (ligado) sintetizar(SONS[nome](detalhe));
    });
  } else if (PRIORIDADE.indexOf(nome) <= PRIORIDADE.indexOf(pendente.nome)) return;
  pendente = { nome, detalhe };
}

export function iniciarSom(botao) {
  const mostrar = () => {
    botao.classList.toggle("desligado", !ligado);
    botao.querySelector(".texto").textContent = ligado ? "Som: ligado" : "Som: desligado";
  };
  mostrar();
  for (const evento of ["click", "keydown"]) addEventListener(evento, prepararAudio, { capture: true });
  botao.addEventListener("click", () => {
    ligado = !ligado;
    try {
      localStorage.setItem(CHAVE, ligado ? "ligado" : "desligado");
    } catch {}
    mostrar();
    prepararAudio();
    tocar("toque");
  });
}
