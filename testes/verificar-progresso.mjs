// Confere as regras de salvar, importar e apagar o progresso.
// Uso: node --test testes/verificar-progresso.mjs
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import * as p from "../js/progresso.js";

const ordem = ["a", "b", "c", "d"];
let guardado;
let bloqueado;

beforeEach(() => {
  guardado = new Map();
  bloqueado = false;
  const tentar = (acao) => {
    if (bloqueado) throw new Error("bloqueado");
    return acao();
  };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => tentar(() => guardado.get(k) ?? null),
      setItem: (k, v) => tentar(() => guardado.set(k, v)),
      removeItem: (k) => tentar(() => guardado.delete(k)),
    },
  });
  p.apagarProgresso();
});

const arquivo = (dados) => JSON.stringify({ site: "ferrovia", versao: 1, feitas: [], posicao: null, ...dados });

test("começa vazio", () => assert.deepEqual(p.lerProgresso(), { feitas: [], posicao: null }));

test("abrir marca a posição e concluir avança", () => {
  p.abrirLicao("a");
  assert.deepEqual(p.lerProgresso(), { feitas: [], posicao: "a" });
  p.concluirLicao("a", ordem);
  assert.deepEqual(p.lerProgresso(), { feitas: ["a"], posicao: "b" });
});

test("rever uma lição feita não muda nada", () => {
  p.abrirLicao("a");
  p.concluirLicao("a", ordem);
  p.abrirLicao("b");
  p.concluirLicao("b", ordem);
  p.abrirLicao("a");
  p.concluirLicao("a", ordem);
  assert.deepEqual(p.lerProgresso(), { feitas: ["a", "b"], posicao: "c" });
});

test("ao avançar, pula lições já feitas; na última, fica nela", () => {
  p.importarProgresso(arquivo({ feitas: ["b"] }), ordem);
  p.abrirLicao("a");
  p.concluirLicao("a", ordem);
  assert.equal(p.lerProgresso().posicao, "c");
  p.abrirLicao("d");
  p.concluirLicao("d", ordem);
  assert.equal(p.lerProgresso().posicao, "d");
});

test("exportar, apagar e importar devolve o mesmo progresso", () => {
  p.abrirLicao("a");
  p.concluirLicao("a", ordem);
  const antes = p.lerProgresso();
  const texto = p.exportarProgresso(new Date(0));
  p.apagarProgresso();
  assert.deepEqual(p.lerProgresso(), { feitas: [], posicao: null });
  assert.deepEqual(p.importarProgresso(texto, ordem), { novas: 1, desconhecidas: 0 });
  assert.deepEqual(p.lerProgresso(), antes);
});

test("importar soma e fica com a posição mais adiantada", () => {
  p.importarProgresso(arquivo({ feitas: ["a", "b"], posicao: "c" }), ordem);
  assert.deepEqual(p.importarProgresso(arquivo({ feitas: ["a", "sumiu"], posicao: "b" }), ordem), { novas: 0, desconhecidas: 1 });
  assert.deepEqual(p.lerProgresso(), { feitas: ["a", "b"], posicao: "c" });
});

test("recusa arquivos errados sem mexer no progresso", () => {
  p.abrirLicao("a");
  for (const ruim of ["", "oi", "null", "[]", "{}", arquivo({ site: "outro" }), arquivo({ feitas: "a" }), arquivo({ feitas: [1] }), arquivo({ posicao: 3 })])
    assert.throws(() => p.importarProgresso(ruim, ordem), /não é um progresso/);
  assert.throws(() => p.importarProgresso(arquivo({ versao: 2 }), ordem), /versão mais nova/);
  assert.deepEqual(p.lerProgresso(), { feitas: [], posicao: "a" });
});

test("dados estragados no navegador não quebram o site", () => {
  guardado.set("ferrovia:progresso", "{estragado");
  assert.deepEqual(p.lerProgresso(), { feitas: [], posicao: null });
});

test("sem permissão para salvar, funciona até fechar a página", () => {
  bloqueado = true;
  p.abrirLicao("a");
  p.concluirLicao("a", ordem);
  assert.deepEqual(p.lerProgresso(), { feitas: ["a"], posicao: "b" });
  assert.equal(p.estaSalvando(), false);
});
