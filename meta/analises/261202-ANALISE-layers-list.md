# ANALISE — O LayersList da UI mínima: o que lista, o nome de cada item, como reordena e o frame travado

> **Status:** Decidida — o dono escolheu as quatro recomendações (1-A, 2-A, 3-A, 4-A) em 2026-12-02, pelas perguntas
> do chat: só a página mostrada, nome derivado, arrastar na lista, travado só marca → DEC-028.
> **Data:** 2026-12-02 (data de criacao; nao muda depois)
> **Origem:** pedido do dono depois do merge do KCM v1.172.0: «Comece a análise do LayersList com as perguntas para
> mim». É o último item da UI mínima (DEC-025 a Toolbar, DEC-026 o PropertiesPanel). A DEC-026 já mandou para cá
> travar, esconder e a ordem (`zIndex`).

## Problema

Hoje não há como destravar nem esconder um frame, nem mudar quem fica na frente de quem, sem editar o `.editx` à mão.
O frame travado nem se seleciona no canvas (DEC-023), então o PropertiesPanel também não o alcança: o fundo da capa
só foi conferido na wo0030 porque o chat o destravou pelo console. Também não há como achar um frame coberto por
outro (um texto atrás de uma imagem). Sem o LayersList, a UI mínima da F1 não fecha.

## Restricoes / o que foi medido

Lido em 2026-12-02, sobre `478ac20`.

**Do repositório**
- **Frames são uma lista plana por página** (`Page.frames`); não há grupo nem hierarquia no formato.
- **Frame não tem nome:** só `id` (`frame-nome-produto` no exemplo, que é legível porque foi escrito à mão; um frame
  criado no editor terá o id que o editor gerar). Um campo `name` novo é mudança de formato: tipo, validador estrito
  (`unknown-field`, DEC-013), exemplo e o teste de ida e volta.
- **`zIndex` é inteiro e aceita EMPATE.** No exemplo, nome e preço têm ambos 3. A ordem desenhada é `zIndex`, depois o
  tipo (forma < imagem < texto) e depois a ordem na página (`selectableFrames`, `relayer`). A ordem que o usuário vê,
  portanto, não está escrita num campo só: reordenar exige primeiro tornar a ordem explícita — renumerar os `zIndex` da
  página na ordem desenhada de hoje, na mesma entrada de desfazer da mudança.
- **Escondido (`visible: false`) não é desenhado** (`FrameText/Image/Shape` filtram) **e não é selecionável;
  travado (`lock: true`) é desenhado mas não é selecionável** (`selectableFrames`).
- **A ação já existe:** `setFrameProps` aceita `lock`, `visible` e `zIndex` (só recusa `id`, `type`, `role` e
  `transform`), valida e compara por conteúdo (DEC-026/DEC-027). Reordenar mexe em vários frames: pede uma ação nova
  para várias de uma vez numa entrada só, como `setFrameTransforms`.
- **Lugar na tela:** a grade do `App` já tem a coluna `layers` à esquerda, vazia (DEC-025).
- **Tamanho:** o exemplo tem 2 frames na capa e 3 na página de produto; um catálogo real terá dezenas por página.

**De fora (pesquisado em 2026-12-02)**
- **Canva:** o painel de camadas fica escondido em «Posição → Camadas»; lista a página atual; arrastar reordena; passar
  o mouse destaca o elemento na página.
- **Figma, Sketch, Adobe XD:** a lista mostra olho e cadeado no próprio item (o olho cortado fica visível quando
  escondido); renomear é duplo clique; nomes automáticos («Frame 847», «Text 2») são uma dor conhecida — o Figma vende
  renomeação em massa por IA para resolver.
- **Críticas:** usuários do Zazzle pedem travar e esconder sem tornar a camada a ativa (perdem o que estavam editando);
  a crítica longa ao painel do Miro pede arrastar para a posição exata com marcador de inserção, e ver objetos
  totalmente cobertos.

## Opcoes consideradas

**1. O que lista**
- **A. Só a página mostrada** (como o Canva). A Toolbar já tem o seletor de página. Simples, e é o que se edita.
- **B. Todas as páginas, em árvore** (como o Figma). Trocaria de página pela lista; duplica o seletor da Toolbar e
  pede expandir/recolher. Num catálogo com página de produto repetida não acrescenta: são duas ou três páginas.

**2. O nome de cada item**
- **A. Nome derivado, sem mudar o formato:** tipo e o que o frame mostra — «Texto · Ofertas de Verão» (fixo, recortado),
  «Texto · {nome}» (coluna), «Imagem · {arquivo_imagem}», «Imagem · logo.png», «Forma · retângulo» —, com o `id` menor
  embaixo para desempatar. Sempre diz algo, e nunca vira «Frame 847».
- **B. Campo `name` novo no formato**, renomeável por duplo clique. É o que os editores grandes fazem, mas é mudança de
  formato (validador, exemplo, testes) e abre a pergunta do nome padrão — que é exatamente o derivado de A.
- **C. Só o `id`.** Descartada: o id gerado pelo editor não dirá nada.

**3. Como reordenar**
- **A. Arrastar na lista, com marcador de inserção** (Canva, Figma; a crítica do Miro pede o marcador). Uma entrada de
  desfazer por soltar. Mais código de interface (arraste do HTML), mas a regra fica pura e testada.
- **B. Botões por item: subir e descer um degrau** (e, talvez, «para a frente» / «para trás» na Toolbar). Menos código,
  acessível pelo teclado; lento com dezenas de frames.
- **C. A e B.** Mais tarde, se o uso pedir os atalhos.

**4. Clicar num frame travado ou escondido na lista**
- **A. Seleciona só se puder** — travado ou escondido não entra na seleção; o clique marca o item na lista e uma dica
  diz «destrave para editar». Mantém a regra da DEC-023 (travado não se seleciona) e o PropertiesPanel como está.
- **B. Seleciona e o painel mostra só para ler.** Útil para ver os valores do fundo da capa sem destravar; mas muda o
  modelo de seleção (o `selectionStore` passaria a guardar frame não selecionável) e o painel ganha um modo novo.
- **C. Seleciona e destrava sozinho.** Descartada: destrava sem pedir, e o cadeado perde o sentido.

**Escolhas técnicas (do chat, não do dono — vão para a entrega):** o topo da lista é o frame da frente (Figma, Canva);
cadeado e olho clicáveis no próprio item, sem mudar a seleção (a crítica do Zazzle), cada clique uma entrada de
desfazer; item escondido fica esmaecido com o olho cortado sempre à mostra, item travado com o cadeado sempre à mostra;
clicar seleciona como no canvas (Shift soma e tira); a seleção do canvas marca os itens na lista; a lista solta o foco
como os outros controles (`isTypingTarget`). Fora desta frente: destacar no canvas ao passar o mouse (pede um desenho
novo no canvas — IDEAS), renomear, agrupar, duplicar e apagar frames.

## Recomendacao

**1-A, 2-A, 3-A e 4-A.** Uma página só, o nome derivado (sem mudar o formato; o campo `name` vira ideia com gatilho), o
arraste com marcador, e o travado que não se seleciona. É a lista que resolve o que dói hoje — destravar, esconder,
achar o coberto e mudar a ordem — sem mexer no formato nem no modelo de seleção. Uma entrega só (método C — o chat grava e roda a rede numa cópia; WO só se ela se pagar): a regra pura
(nome, ordem, renumerar com empate) testada em Node, a ação nova de reordenar no store, e o componente.

**Melhor argumento contra:** o nome derivado de dois frames iguais (duas imagens da mesma coluna) sai igual — o `id`
embaixo desempata, mas é menos claro que um nome dado pelo usuário. Se isso aparecer cedo, 2-B entra antes da F2.

## Riscos

- **A renumeração muda o `zIndex` de frames que o usuário não tocou** — numa página com empate, o primeiro arraste
  reescreve os números de todos. O desenho não muda (a ordem é a mesma), mas o `.editx` muda em linhas que ninguém
  mexeu. Conferível por comando: o teste compara a ordem desenhada antes e depois (`selectableFrames` com tudo visível).
- **Clique no cadeado ou no olho que também troca a seleção** — é o que a crítica do Zazzle aponta. Conferível na tela:
  clicar no cadeado de outro frame com um frame selecionado deixa a seleção igual.
- **Arrastar na lista e o canvas reagindo** — o arraste do HTML e o do Fabric são eventos diferentes, mas o foco e o
  teclado (setas) podem vazar. Conferível na tela: arrastar na lista, depois setas empurram a seleção.
- **Lista longa** (dezenas de frames por página): sem rolagem própria, a coluna cresce. A coluna já tem `overflow`
  como a do painel.

## Ponto de decisao

Quatro respostas do dono: (1) só a página mostrada ou todas; (2) nome derivado ou campo `name` novo; (3) arrastar,
botões ou os dois; (4) clicar no travado só marca, ou seleciona para ler. Com elas, isto vira DEC-028 e a entrega.
