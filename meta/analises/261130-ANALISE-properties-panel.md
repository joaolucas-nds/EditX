# ANALISE — O PropertiesPanel da UI mínima: o que entra, o estilo de texto, vários frames e quando grava

> **Status:** Decidida — o dono aceitou as quatro recomendações e a ordem em 2026-11-30 («PropertiesPanel: vou com
> as quatro recomendações, em duas WOs; escreva a primeira») → DEC-026; aplicação: wo0027 (estrutura, posição e
> tamanho) e a WO seguinte (texto, imagem, forma). O texto abaixo fica como estava quando foi decidido, com UMA
> mudança de ordem medida ao escrever a wo0027: a ação genérica `setFrameProps` vai para a segunda WO, onde é usada —
> posição e tamanho gravam pelo `setFrameTransform` que já existe.
> **Data:** 2026-11-30 (data de criacao; nao muda depois)
> **Origem:** pedido do dono depois da wo0026: «Comece a análise do PropertiesPanel». Do backlog, a UI mínima
> (DEC-025) fez a Toolbar; faltam o PropertiesPanel (coluna da direita) e o LayersList (esquerda).

## Problema

Hoje um frame só muda de posição e de tamanho, e só arrastando no canvas. Não há como digitar um valor exato, trocar
o estilo de um texto, escolher a coluna do CSV de um frame de dados, mudar o ajuste de uma imagem ou a cor de uma
forma. Também não há como editar o texto fixo da capa: o texto é desenhado como contorno (DEC-018), então não dá para
digitar nele no canvas, e o IDEAS deixou isso esperando «o painel existir». O painel é a primeira peça que EDITA o
documento por campos de formulário, e as escolhas dele viram o padrão de todo campo que vier depois.

## Restricoes / o que foi medido

Lido em 2026-11-30, sobre `f340e67` (wo0026 empurrada).

**Do repositório**
- **O que um frame tem** (`types/frame.types.ts`): todos têm `transform` (x, y, largura, altura, rotação), `zIndex`,
  `lock` e `visible`. **Texto:** `textStyle` (nome de um estilo), `overflow` (modo, âncora, `minFontSize`) e, conforme
  o `role`, `csvColumn` (dado) ou `content` (fixo). **Imagem:** `fit`, `align`, `borderRadius`, `fallback` e `csvColumn`
  ou `src`. **Forma:** `shape`, `fill`, `stroke` (cor, largura, estilo), `borderRadius`.
- **O que o store sabe mudar** (`store/documentStore.ts`): só `setFrameTransform(s)`. Para qualquer outro campo falta
  uma ação. Toda mudança passa por `edit` (patches do Immer, uma entrada de desfazer com rótulo), então uma ação nova
  ganha desfazer de graça (DEC-021).
- **O estilo de texto é compartilhado**: o frame guarda só o NOME do estilo; os valores (fonte, tamanho, cor,
  alinhamento) vivem em `textStyles`, com herança por `basedOn` (DEC-014). Mudar um estilo muda TODOS os frames que o
  usam e os estilos derivados (DEC-015; `setStyle` e `dependentsOf` já existem, puros). **Não existe ajuste local por
  frame** no formato.
- **Frame travado não é selecionável** no canvas (DEC-023). Um painel «do frame selecionado» nunca mostra um frame
  travado, então destravar (e esconder/mostrar) não cabe nele: o lugar natural é o LayersList.
- **Texto que cresce**: no eixo que cresce, a caixa desenhada não é a do `transform` (CONTEXT, armadilhas), e a
  seleção só mostra as alças do eixo livre (DEC-023).
- **Rotação** existe no formato, mas não é desenhada (IDEAS: «Rotação de frame desenhada»).
- **Unidade**: o documento é em mm; o `fromPx` arredonda a 0,01 e o mínimo de largura e altura é 1 mm (DEC-023).
- **O documento já traz as cores da marca** (`document.brand`: nome, hex, CMYK); o validador exige cor `#hex`.
- **Número digitado em pt-BR** (medido em Node): `Number('12,5')` = `NaN`, e `parseFloat('12,5')` = `12`, sem
  aviso. Um campo ingênuo gravaria 12 em vez de 12,5.
- **Teclado**: `isTypingTarget` ignora `<input>`/`<textarea>`/`<select>`, de propósito. Dentro de um campo, as setas e
  o Ctrl+Z são do campo, não do editor (CONTEXT, armadilha da wo0025).
- A coluna da direita do `App` já existe, vazia (DEC-025); as variáveis `--ui-*` e o `uiText.ts` também.

**Das ferramentas de referência (pesquisa, 2026-11-30)**
- **Canva:** X e Y exatos ficam no menu «Posição» da barra, em «Avançado», medidos do canto superior esquerdo. É um
  painel por cima, não uma coluna fixa.
- **Figma:** X e Y no painel de design à direita, medidos do canto de cima à esquerda da caixa do objeto; os campos
  aceitam conta (`+ - * /`). Com vários objetos de valores diferentes, o campo mostra «Mixed» e editar vale para todos.
  O fórum tem muita reclamação de propriedades que somem ou mostram «Mixed» errado com vários selecionados.
- **InDesign** (a referência editorial): o texto usa estilo de parágrafo; mudança feita direto no texto é «ajuste
  local» e o painel marca o estilo com um `+`. Há comando para limpar os ajustes ou redefinir o estilo a partir deles.

## Escolhas tecnicas (minhas — vão para as armadilhas da WO)

1. **Campo de número é texto com leitor próprio** (`inputmode="decimal"`), que aceita vírgula e ponto e recusa o
   resto. Valor inválido volta ao anterior, sem gravar. Mostra na unidade do documento, com vírgula e até 2 casas.
   Nada de `parseFloat` (medido acima).
2. **Limites iguais aos do canvas**: largura e altura de pelo menos 1 mm; tamanho de letra, traço e raio de pelo
   menos 0. No texto que cresce, o campo do eixo que cresce fica desligado (a mesma regra das alças, DEC-023).
3. **Uma ação genérica no store**, `setFrameProps(frameId, mudança, { label })`, por `edit`. Posição e tamanho
   continuam no `setFrameTransform`. A validação da mudança é uma função pura testada em Node.
4. **O que o painel mostra é puro** (`propertiesState`: frame(s) selecionado(s) → seções, campos, valores formatados,
   o que está ligado), testado em Node, como o `toolbarState`. O componente só desenha.
5. **O campo guarda o frame de quando ganhou o foco.** Clicar noutro frame com um campo aberto confirma no frame
   ANTIGO: o `blur` do campo acontece antes da seleção mudar, mas a gravação não pode ler «o selecionado agora».
6. **Rascunho local enquanto o campo está focado**: o store mudando por fora (arraste, desfazer) não apaga o que se
   está digitando; ao sair do campo, vale o digitado.
7. **Cor**: o seletor de cor do navegador mais o hex em texto, e as cores da marca como amostras de um clique.
8. **Fora desta frente**: girar (não é desenhado), travar e esconder (LayersList), `zIndex` (LayersList, ordem das
   camadas), trocar a forma de retângulo para elipse, e o `fallback` da imagem.

## Opcoes consideradas (para as quatro perguntas do dono)

**1 — O que entra no primeiro painel**
- **A — Posição e tamanho (X, Y, L, A) e o que é de cada tipo:** texto — estilo (lista), texto fixo ou coluna do
  CSV, modo de ajuste; imagem — ajuste (`fit`), alinhamento, raio, arquivo ou coluna; forma — preenchimento, traço
  (cor, largura, estilo), raio. *A favor:* dá campo a tudo que o formato tem e o canvas não alcança, inclusive o texto
  da capa. *Contra:* é grande — duas WOs (abaixo).
- **B — Só posição e tamanho.** *A favor:* pequeno. *Contra:* o painel existe e não resolve o que dói (estilo,
  coluna, texto fixo, cor); o resto viria logo depois de qualquer jeito.
- **C — A, e também editar as propriedades do estilo de texto no painel.** *Contra:* mexe em todos os frames do estilo
  sem que quem edita veja isso — é a pergunta 2.

**2 — O texto: estilo compartilhado**
- **A — O painel ESCOLHE o estilo (lista) e mostra os valores dele só para ler** (fonte, tamanho, cor). Editar um
  estilo fica para um painel de estilos depois. *A favor:* mantém o modelo do InDesign que o formato já tem
  (DEC-014): o catálogo inteiro muda junto. *Contra:* mudar o tamanho de UM preço pede criar um estilo derivado — que
  ainda não tem interface.
- **B — Editar os valores do estilo no próprio painel**, com o aviso «muda N frames». *Contra:* o painel do frame
  passa a mudar outros frames; num catálogo, um clique errado muda a página inteira.
- **C — Ajuste local por frame** (o `+` do InDesign). *Contra:* campo novo no formato, no validador e no motor de
  texto, e o lote do CSV teria de levar os ajustes — é uma decisão de formato, não de painel.

**3 — Vários frames selecionados**
- **A — Com vários, o painel diz «N frames selecionados» e lembra que alinhar e distribuir estão na barra.** Editar em
  lote fica para depois (IDEAS). *A favor:* zero caso de «Misto»; é exatamente onde o Figma é criticado.
- **B — Campos comuns com «Misto»** (como o Figma): editar vale para todos. *Contra:* cada campo precisa de três
  estados (igual, misto, editando) e as seções por tipo só valem se todos forem do mesmo tipo; dobra o trabalho do
  painel agora.

**4 — Quando a mudança grava**
- **A — Ao confirmar:** Enter, Tab ou sair do campo grava UMA entrada de desfazer; Esc volta ao valor e solta o foco.
  Listas e cores gravam ao escolher. *A favor:* uma entrada por mudança pensada; o Ctrl+Z do editor desfaz o campo
  inteiro. *Contra:* o canvas só mostra o novo valor depois de confirmar.
- **B — A cada tecla**, juntando as entradas pela `mergeKey` (como as setas, DEC-024). *Contra:* valores pela metade
  no documento («1» antes de «120»: o frame pula de tamanho enquanto se digita), e o motor de texto remede a cada
  tecla.

## Recomendacao

**1A, 2A, 3A, 4A**, em **duas WOs**: a primeira faz a estrutura (coluna, `propertiesState`, campo de número com
vírgula, `setFrameProps`) com posição e tamanho; a segunda, as seções de texto, imagem e forma. A ordem é escolha
técnica minha: a primeira já prova o caminho campo → store → canvas → desfazer antes de multiplicá-lo por três tipos.

*O melhor argumento contra:* 2A deixa sem interface o caso «este preço maior que os outros». A resposta é que, no
formato, esse caso é um estilo derivado (DEC-014) — e a interface certa para isso é a de estilos (criar «preço
grande» baseado em «preço»), não um campo no painel do frame que esconde a herança. Vai para o IDEAS com gatilho.

## Riscos

- **Gravação no frame errado** ao clicar noutro frame com um campo aberto. *Sinal:* o valor digitado aparece no frame
  recém-clicado. *Mitigação:* escolha técnica 5; teste em Node do caminho «confirmar com outra seleção»; conferência
  de tela.
- **Número em pt-BR gravado errado** («12,5» vira 12). *Mitigação:* escolha técnica 1; testes do leitor com vírgula,
  ponto, espaço, vazio e lixo.
- **Ctrl+Z dentro do campo** desfaz o digitado (é do campo), não o documento — pode surpreender. *Sinal:* esperar
  que o Ctrl+Z num campo desfaça o último arraste. *Mitigação:* é o padrão dos editores; Esc ou clicar fora devolve o
  teclado ao editor. Conferência de tela.
- **Painel desatualizado** depois de arrastar ou desfazer. *Sinal:* X no painel diferente do frame. *Mitigação:*
  escolha técnica 6 (rascunho só com foco; sem foco, o painel lê o store).

## Ponto de decisao

Quatro perguntas, as quatro com recomendação:

1. **O que entra:** posição e tamanho mais o que é de cada tipo (estilo, coluna ou texto fixo, ajuste da imagem,
   cores da forma) — *recomendado* —, só posição e tamanho, ou também editar o estilo?
2. **Estilo de texto:** o painel escolhe o estilo e mostra os valores só para ler — *recomendado* —, edita o estilo
   com aviso, ou ajuste local por frame?
3. **Vários frames:** «N frames selecionados», sem edição em lote — *recomendado* —, ou campos comuns com «Misto»?
4. **Quando grava:** ao confirmar (Enter, Tab, sair do campo; Esc cancela) — *recomendado* —, ou a cada tecla?

E a ordem: duas WOs (estrutura com posição e tamanho; depois as seções por tipo) — escolha técnica minha; diga se
preferir uma só.
