// Confere os arquivos de lição e roda os exemplos no compilador Rust real.
// Uso: node testes/verificar-licoes.mjs   (precisa de Node e rustc instalados)
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const raiz = new URL("../dados/", import.meta.url);
const lerJson = (caminho) => JSON.parse(readFileSync(new URL(caminho, raiz), "utf8"));
const pasta = mkdtempSync(join(tmpdir(), "licoes-"));
let falhas = 0;

function conferir(nome, condicao, detalhe = "") {
  console.log(`${condicao ? "ok   " : "FALHA"} ${nome}${condicao ? "" : `\n${detalhe}`}`);
  if (!condicao) falhas++;
}

function rodar(codigo) {
  const fonte = join(pasta, "main.rs");
  const programa = join(pasta, "programa");
  writeFileSync(fonte, codigo);
  const r = spawnSync("rustc", ["--edition", "2021", fonte, "-o", programa], { encoding: "utf8" });
  if (r.error) throw new Error("rustc não encontrado. Instale o Rust para rodar este teste.");
  if (r.status !== 0) return { compila: false, erros: r.stderr, saida: "" };
  return { compila: true, erros: "", saida: execFileSync(programa, { encoding: "utf8" }).trim() };
}

const verificadores = {
  "multipla-escolha"(p, nome) {
    conferir(`${nome}: índice da resposta existe`, p.opcoes[p.correta] !== undefined);
  },
  "prever-saida"(p, nome) {
    const r = rodar(p.codigo);
    conferir(`${nome}: mostra "${p.resposta}"`, r.compila && r.saida === p.resposta, r.erros || r.saida);
  },
  compila(p, nome) {
    const r = rodar(p.codigo);
    const erroCerto = p.compila || r.erros.includes(`error[${p.erro}]`);
    conferir(`${nome}: ${p.compila ? "compila" : `falha com ${p.erro}`}`, r.compila === p.compila && erroCerto, r.erros);
  },
  lacuna(p, nome) {
    conferir(`${nome}: tem uma única lacuna`, p.codigo.split("___").length === 2);
    for (const resposta of p.respostas) {
      const r = rodar(p.codigo.replace("___", resposta));
      conferir(`${nome}: "${resposta}" mostra "${p.saida}"`, r.compila && r.saida === p.saida, r.erros || r.saida);
    }
  },
};

try {
  const arquivos = readdirSync(new URL("licoes/", raiz)).filter((a) => a.endsWith(".json"));
  for (const unidade of lerJson("trilha.json").unidades)
    for (const licao of unidade.licoes)
      conferir(`trilha: existe ${licao.id}.json`, arquivos.includes(`${licao.id}.json`));

  for (const arquivo of arquivos) {
    const licao = lerJson(`licoes/${arquivo}`);
    licao.introducao.forEach((bloco, i) => {
      if (!bloco.codigo) return;
      const r = rodar(bloco.codigo);
      const esperado = [...bloco.codigo.matchAll(/\/\/ mostra (.+)/g)].map((m) => m[1]).join("\n");
      conferir(`${arquivo} introdução ${i + 1}: mostra "${esperado}"`, r.compila && r.saida === esperado, r.erros || r.saida);
    });
    licao.perguntas.forEach((p, i) => {
      const nome = `${arquivo} pergunta ${i + 1} (${p.tipo})`;
      conferir(`${nome}: tem enunciado e explicação`, Boolean(p.enunciado && p.explicacao));
      if (verificadores[p.tipo]) verificadores[p.tipo](p, nome);
      else conferir(`${nome}: tipo conhecido`, false);
    });
  }
} finally {
  rmSync(pasta, { recursive: true, force: true });
}

console.log(falhas ? `\n${falhas} falha(s).` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
