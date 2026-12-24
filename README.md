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

1. Copie `dados/licoes/variaveis.json` com outro nome, por exemplo `tipos.json`.
2. Em `dados/trilha.json`, acrescente `{ "id": "tipos", "titulo": "Tipos" }` às `licoes` da unidade. O `id` é o nome do arquivo sem `.json`, só com letras minúsculas sem acento, números e hífen.
3. Rode `node testes/verificar-licoes.mjs`. Ele compila os exemplos com o `rustc` e aponta respostas erradas. Na múltipla escolha, confira o conteúdo você mesmo: o teste só verifica se a opção existe.

Nos textos, use crases para `código` e dois asteriscos para **negrito**.

| Tipo de pergunta | Campos próprios |
| --- | --- |
| `multipla-escolha` | `opcoes`, `correta` (a primeira opção é 0) |
| `prever-saida` | `codigo`, `resposta` (uma linha) |
| `compila` | `codigo`, `compila`, `erro` (código do erro, se não compila) |
| `lacuna` | `codigo` com `___`, `respostas` (todas as aceitas), `saida` (usada só no teste) |

Todas têm também `tipo`, `enunciado` e `explicacao`.

## Licenças

As fontes Overpass e Overpass Mono usam a SIL Open Font License (textos em `fontes/`). Este projeto não é afiliado à Rust Foundation.
