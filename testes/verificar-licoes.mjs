// Confere os arquivos de lição e roda os exemplos no compilador Rust real.
// Uso: node testes/verificar-licoes.mjs   (precisa de Node, bash e rustc)
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const raiz = new URL("../dados/", import.meta.url);
const lerJson = (caminho) => JSON.parse(readFileSync(new URL(caminho, raiz), "utf8"));
const temporario = mkdtempSync(join(tmpdir(), "licoes-"));
let falhas = 0;
let total = 0;

function conferir(nome, condicao, detalhe = "") {
  total++;
  console.log(`${condicao ? "ok   " : "FALHA"} ${nome}${condicao ? "" : `\n${detalhe}`}`);
  if (!condicao) falhas++;
}

function executar(comando, argumentos, pasta) {
  const r = spawnSync(comando, argumentos, { cwd: pasta, encoding: "utf8", env: { ...process.env, LC_ALL: "C" } });
  if (r.error) throw new Error(`Não consegui rodar "${comando}". Ele está instalado?`);
  return r;
}

function rodar(codigo, arquivo = "main.rs") {
  writeFileSync(join(temporario, arquivo), codigo);
  const r = executar("rustc", ["--edition", "2021", arquivo, "-o", "programa"], temporario);
  if (r.status !== 0) return { compila: false, erros: r.stderr, saida: "" };
  return { compila: true, erros: "", saida: executar("./programa", [], temporario).stdout.trim() };
}

/** Roda comandos em uma pasta nova e devolve tudo o que o terminal mostraria. */
function rodarTerminal(arquivos, comandos, antes = []) {
  const pasta = mkdtempSync(join(temporario, "terminal-"));
  for (const [nome, texto] of Object.entries(arquivos)) writeFileSync(join(pasta, nome), texto);
  for (const comando of antes) executar("bash", ["-c", comando], pasta);
  return comandos.map((comando) => {
    // Em um terminal de verdade, ls mostra os nomes lado a lado; -C pede o mesmo aqui.
    const r = executar("bash", ["-c", comando === "ls" ? "ls -C" : comando], pasta);
    return (r.stdout + r.stderr).trim().replace(/^bash: line \d+: /, "bash: ");
  });
}

function conferirMensagem(nome, { arquivo, codigo }, trecho) {
  const { erros } = rodar(codigo, arquivo);
  conferir(`${nome}: mensagem igual à do rustc`, erros.includes(trecho), `Esperado:\n${trecho}\nReal:\n${erros}`);
}

const verificadores = {
  "multipla-escolha"(p, nome) {
    conferir(`${nome}: a resposta existe`, p.opcoes[p.correta] !== undefined);
    conferir(`${nome}: cada opção errada tem um porquê`, p.opcoes.every((o, i) => (i === p.correta) !== Boolean(o.porque)));
  },
  "prever-saida"(p, nome) {
    if (p.mensagemReal) conferirMensagem(nome, p.mensagemReal, p.codigo);
    else if (p.codigo) {
      const r = rodar(p.codigo);
      conferir(`${nome}: mostra "${p.resposta}"`, r.compila && r.saida === p.resposta, r.erros || r.saida);
    }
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
      conferir(`${nome}: "${resposta}" mostra ${JSON.stringify(p.saida)}`, r.compila && r.saida === p.saida, r.erros || r.saida);
    }
  },
  ordenar(p, nome) {
    const completa = (ordem) => [...ordem].sort().join() === p.itens.map((_, i) => i).join();
    conferir(`${nome}: as ordens usam todos os itens`, p.ordens.every(completa));
    conferir(`${nome}: não começa resolvida`, !p.ordens.some((o) => o.join() === p.itens.map((_, i) => i).join()));
  },
  terminal(p, nome) {
    // Cada comando é testado em uma pasta nova, depois do comando que cria a condição dele.
    for (const c of p.comandos) {
      const antes = c.se ? [p.comandos.find((outro) => outro.marca === c.se).digite] : [];
      const [real] = rodarTerminal(p.arquivos, [c.digite], antes);
      conferir(`${nome}: "${c.digite}"${c.se ? ` (${c.se})` : ""} responde ${JSON.stringify(c.responde)}`, real === c.responde, real);
    }
    conferir(`${nome}: tem fim`, p.comandos.some((c) => c.conclui));
  },
};

function conferirCena(cena, nome) {
  const passos = cena.passos;
  conferir(`${nome}: as linhas dos passos existem`, passos.every((p) => !p.linha || cena.linhas[p.linha - 1] !== undefined));
  let itens = [];
  let tela = [];
  const completos = passos.map((p) => {
    itens = p.itens ?? itens;
    tela = p.tela ?? tela;
    return { ...p, itens, tela };
  });
  conferir(`${nome}: as origens das setas existem`,
    completos.every((p) => p.itens.every((i) => !i.de || p.itens.some((o) => o.id === i.de))));

  if (cena.mensagemReal) conferirMensagem(nome, cena.mensagemReal, cena.linhas.join("\n"));

  if (cena.terminalReal) {
    const comandos = cena.linhas.map((l) => l.replace(/^\$ /, ""));
    const respostas = rodarTerminal(cena.terminalReal.arquivos, comandos, cena.terminalReal.antes).filter(Boolean);
    conferir(`${nome}: respostas iguais às do terminal`, respostas.join("\n") === tela.join("\n"), respostas.join("\n"));
  }

  if (cena.rust) {
    const r = rodar(cena.linhas.join("\n"));
    const { compila, erro } = cena.rust;
    conferir(`${nome}: ${compila ? "compila" : `falha com ${erro}`}`,
      r.compila === compila && (compila || r.erros.includes(`error[${erro}]`)), r.erros);
    conferir(`${nome}: a tela final é a real`, r.saida === tela.join("\n"), r.saida);
    if (!compila) return;
    // Interrompe o programa depois de cada linha e compara as gavetas com os valores reais.
    for (const passo of completos.filter((p) => p.linha && p.itens.length)) {
      const visiveis = passo.itens.filter((i) => i.estado !== "encoberta");
      const espiar = visiveis.map((i) => `println!("@{:?}", ${i.nome});`).join(" ");
      const codigo = [...cena.linhas.slice(0, passo.linha), espiar, ...cena.linhas.slice(passo.linha)].join("\n");
      const real = rodar(codigo);
      const valores = real.saida.split("\n").filter((l) => l.startsWith("@")).map((l) => l.slice(1));
      conferir(`${nome}: memória certa depois da linha ${passo.linha}`,
        valores.join() === visiveis.map((i) => i.valor).join(), real.erros || valores.join());
    }
  }
}

try {
  const arquivos = readdirSync(new URL("licoes/", raiz)).filter((a) => a.endsWith(".json"));
  const naTrilha = lerJson("trilha.json").unidades.flatMap((u) => u.licoes.map((l) => `${l.id}.json`));
  conferir("trilha: lista exatamente as lições que existem", [...naTrilha].sort().join() === [...arquivos].sort().join());

  for (const arquivo of naTrilha) {
    const { etapas } = lerJson(`licoes/${arquivo}`);
    const tipos = etapas.map((e) => e.tipo);
    conferir(`${arquivo}: tem todas as etapas, na ordem`,
      /^situacao( exemplo)+ previsao execucao pergunta mudanca resumo$/.test(tipos.join(" ")), tipos.join(" "));
    etapas.forEach((etapa, i) => {
      const nome = `${arquivo} parte ${i + 1} (${etapa.tipo})`;
      if (etapa.cena) conferirCena(etapa.cena, nome);
      const p = etapa.pergunta;
      if (!p) return;
      conferir(`${nome}: explica acerto e erro`,
        Boolean(p.enunciado && p.explicacao && (p.tipo === "multipla-escolha" || p.seErrar)));
      if (verificadores[p.tipo]) verificadores[p.tipo](p, nome);
      else conferir(`${nome}: tipo conhecido`, false, p.tipo);
    });
  }
} finally {
  rmSync(temporario, { recursive: true, force: true });
}

console.log(falhas ? `\n${falhas} falha(s) em ${total} verificações.` : `\nTudo certo: ${total} verificações.`);
process.exit(falhas ? 1 : 0);
