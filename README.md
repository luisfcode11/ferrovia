# Ferrovia

Site gratuito e sem anúncios para aprender Rust em português. HTML, CSS e JavaScript puros, sem etapa de build.

Site: <https://luisfcode11.github.io/ferrovia/>

## Ver no computador

Abrir o `index.html` com dois cliques não funciona: o navegador bloqueia a leitura dos arquivos JSON. Nesta pasta, rode:

```bash
python3 -m http.server 8000
```

Depois abra <http://localhost:8000>.

## Criar uma lição

1. Copie um arquivo de `dados/licoes/` com outro nome, por exemplo `tipos.json`.
2. Em `dados/trilha.json`, acrescente `{ "id": "tipos", "titulo": "Tipos" }` às `licoes` da unidade. O `id` é o nome do arquivo sem `.json`, só com letras minúsculas sem acento, números e hífen.
3. Rode `node testes/verificar-licoes.mjs`. Ele precisa de Node, bash e `rustc`, e compara os exemplos com o resultado real.

Nos textos, use crases para `código` e dois asteriscos para **negrito**.

Toda lição tem estas etapas, nesta ordem (pode haver mais de um exemplo):

| Etapa | O que tem |
| --- | --- |
| `situacao` | `titulo`, `texto`, `termos` (palavras novas) |
| `exemplo` | `titulo`, `cena` |
| `previsao` | `pergunta`; a correção só aparece depois da execução |
| `execucao` | `titulo`, `cena` |
| `pergunta` | `pergunta` |
| `mudanca` | `pergunta` que altera o exemplo |
| `resumo` | `titulo` com uma frase |

### Cena do visualizador

`linhas` tem o código ou as instruções. Cada item de `passos` tem `etapa` (nome), `texto`, `linha` (a primeira é 1), `itens` (as gavetas) e `tela`. Sem `itens` ou `tela`, o passo mantém os do anterior.

Uma gaveta tem `id`, `nome` e `valor`. Opcionais: `selo` (texto à direita), `cadeado`, `estado` (`encoberta` ou `recusada`) e `de` (o `id` da gaveta de onde o valor veio, que desenha a seta).

Para o teste conferir a cena, use `rust` (`compila` e `erro`), `mensagemReal` (`arquivo` e `codigo`) ou `terminalReal` (`arquivos` e `antes`).

### Perguntas

| Tipo | Campos próprios |
| --- | --- |
| `multipla-escolha` | `opcoes` (com `texto`, e `porque` nas erradas), `correta` (a primeira é 0) |
| `prever-saida` | `codigo` ou `linhas`, `rotulo`, `resposta` (uma linha) |
| `compila` | `codigo`, `compila`, `erro` |
| `lacuna` | `codigo` com `___`, `respostas` (todas as aceitas), `saida` (usada só no teste) |
| `ordenar` | `itens` (fora de ordem), `ordens` (todas as aceitas) |
| `terminal` | `comandos`, `desconhecido`, `correta`, `arquivos` (usado só no teste) |

Todas têm `tipo`, `enunciado` e `explicacao`. As que não são de múltipla escolha têm `seErrar`, e podem ter `errosComuns` com uma explicação para cada resposta errada esperada.

O teste não avalia se um texto está claro nem se a opção marcada como certa é mesmo a certa na múltipla escolha. Confira isso você.

## Progresso

Fica em `localStorage`, na chave `ferrovia:progresso`: `{ "versao": 1, "feitas": ["computador"], "posicao": "programa" }`. As regras estão em `js/progresso.js` e o teste delas roda com `node --test testes/verificar-progresso.mjs`. Se você mudar o `id` de uma lição publicada, quem já a fez perde a marca.

## Animações e sons

- `js/movimento.js`: durações, troca de tela e respeito a `prefers-reduced-motion`. Toda animação passa pela função `animar`.
- `js/efeitos.js`: toque, acerto, erro, estação acendendo e confete.
- `js/som.js`: os sons são notas geradas na hora, sem arquivos. Para mudar um som, edite a lista `SONS`; o volume geral é `VOLUME`.

Regras: nada em laço, e nenhum som como única forma de informar algo.

## Créditos

A ordem das lições (prever, executar, investigar, modificar) é inspirada no método PRIMM, de Sue Sentance, Jane Waite e Maria Kallia. Textos, desenhos e exemplos foram feitos para este site; nenhum material de terceiros foi copiado. As mensagens de erro mostradas são do compilador `rustc`.

## Licenças

As fontes Overpass e Overpass Mono usam a SIL Open Font License (textos em `fontes/`). Este projeto não é afiliado à Rust Foundation.
