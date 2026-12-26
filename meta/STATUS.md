# STATUS.md — Estado Atual do Projeto EditX

> Arquivo **rolante**: descreve só o AGORA. Item resolvido SAI daqui — vai para o CHANGELOG (se foi entrega) e/ou para o
> log do dia. Médio e longo prazo NÃO ficam aqui — ficam no ROADMAP.
> Atualizado a cada turno que muda o estado do projeto.

**Mudanças nesta revisão (2026-12-02, merge do KCM v1.172.0):** o cabeçalho ganha a regra «rolante» do molde; a versão
passa a contar 11 de 16 itens da F1 (dizia 9 de 15 — o ROADMAP ganhou itens e o STATUS ficou para trás); «Em
progresso» ganha o que espera o dono (colar as Instruções no painel) e o contador do alarme do método C (DEC-027); a
linha do sistema de documentação aponta o v1.172.0. A nota anterior (wo0020) saiu — a seleção está na DEC-023.

---

## Versão Atual

**v0.0.0** — ainda não lançado (Fase 1/F1 do ROADMAP com os 17 itens prontos; falta o dono decidir a v0.1.0)

---

## ✅ Funcionando / Concluído

- **Arquitetura definida** — stack tecnológica decidida, estrutura de pastas projetada
- **Schema `.editx` desenhado e IMPLEMENTADO** — `TemplateSchema.ts` (documento raiz + CSV mapping) e `frame.types.ts` (frames/overflow/estilos) com tipos TypeScript completos, zero `any`, JSDoc em cada export público
- **Boilerplate do projeto criado** — Vite 8 + React 19 + TypeScript 6, ESLint 9 (flat config) + Prettier configurados, todas as dependências de CONTEXT.md instaladas
- **Schema validado por exemplo real** — `src/template/__examples__/catalogo-simples.example.ts` satisfaz `EditxTemplate` de ponta a ponta (2 páginas, 3 tipos de frame, herança de estilo via `basedOn`, `isDataPage`, `csvMapping` completo) — compila limpo, passa lint, `npm run build` funciona
- **Criar frames, parte 3 — projeto do zero e formato da coluna** *(DEC-033; escrita e conferida em 2026-12-26)* — a pasta sem `.editx` oferece criar um projeto: A4 em pé, A4 deitado, story ou post quadrado. O `.editx` nasce gravado, com o nome da pasta, uma página em branco e quatro estilos (título, subtítulo, texto, preço); nunca por cima de outro. As fotos são procuradas na subpasta com mais imagens, ou na raiz. No Firefox/Safari abre sem gravar, e salvar baixa. No painel do frame ligado a uma coluna de texto, «Formato da coluna»: como está no CSV, moeda, data, maiúsculas ou minúsculas — vale para todos os frames da coluna e para o nome dos arquivos. Coluna que já é moeda nasce com o estilo «preço». Testado em Node (AR1–AR6, O16–O20, AP18, X10–X11)
- **Criar frames, parte 2 — colunas do CSV e imagem da pasta** *(DEC-033; publicada em `56e04a1`, conferida em 2026-12-26)* — na seção «Dados», «Inserir na página» tem um botão por coluna do CSV: o frame nasce ligado a ela, de texto ou de imagem, e já mostra a linha da tela. Coluna com formato de moeda diminui a letra, numa caixa com folga; as outras crescem para baixo. Na página fixa os botões ficam desligados, com o motivo. Na Toolbar, «Inserir imagem» abre a lista das imagens da pasta e das subpastas (sem `gerados` e sem o que começa com ponto), com busca pelo nome, até 200 de cada vez; a imagem é aberta antes de entrar, então nasce na proporção dela e a que não abre é recusada ali. «Escolher da pasta…», no painel, troca o arquivo de uma imagem fixa. Com a lista aberta, os atalhos do editor não valem. Testado em Node (AP11–AP17, AQ1–AQ2, E17–E18, O14–O15, W6, W9)
- **Criar frames, parte 1 — inserir texto e forma, apagar e duplicar** *(DEC-033; publicada em `a82cce6`, conferida em 2026-12-25)* — quatro botões na Toolbar (texto, retângulo, elipse, linha): um clique põe o frame no centro da página, na frente e selecionado, 5 mm deslocado se já houver um igual no lugar. O texto novo usa o primeiro estilo do documento, cresce para baixo e abre o campo do conteúdo com tudo marcado; sem estilo no documento, o botão fica desligado e diz por quê. Forma na primeira cor da marca (cinza sem ela). Apagar: Delete, Backspace ou botão no painel; duplicar: Ctrl+D (também com um campo aberto: o digitado entra na cópia) ou botão. Os dois valem para vários frames, numa entrada de desfazer; frame travado fica de fora. Frames montados em `template/FrameFactory.ts`, puro. Testado em Node (AP1–AP10, E12–E16, K10–K11, W9)
- **Lote, parte 2 — gerar um PNG por produto** *(DEC-032; publicada em `b5cd09d`, conferida em 2026-12-25)* — botão «Gerar N PNG» no fim da seção «Dados»: um arquivo por linha do CSV e página de dados, a página fixa uma vez, em `gerados/<data e hora>/` dentro do projeto (ZIP baixado no Firefox/Safari e no exemplo, em partes de 300 MB). O filtro do template (`skipRowsWhere`) gera só as linhas que casam, e o painel diz quantas. Progresso, cancelar (na pasta, o que ficou pronto fica), e a pergunta do navegador se a aba for fechada no meio. No fim, a lista do que não saiu como o template pede, com a linha do Excel, na tela e em `avisos.txt`. Desenha num Web Worker (`export/render.worker.ts`); a organização é pura (`export/BatchGenerator.ts`). Medido na nuvem: 120 páginas A4 a 300 dpi em 33 s, a tela parando no máximo 37 ms. Testado em Node (AL1–AL4, AM1–AM8, AN1–AN6, AO1–AO2, O12–O13)
- **Lote, parte 1 — «Exportar esta página»** *(DEC-032; publicada em `658b9bc`, conferida em 2026-12-25)* — botão na Toolbar que baixa o PNG do que está na tela, com a linha do CSV mostrada: na resolução do documento (documento em px sai 1:1), sem sangria, com a resolução gravada no arquivo. O nome sai do `outputNaming` com os valores formatados, sem o que o Windows recusa; página fixa usa o nome dela. Guia de sangria, área reservada e retângulo de erro não saem; frame que ficou de fora e foto substituída são avisados. O pintor (`export/PagePainter.ts`) não usa o Fabric e roda num Web Worker, para o lote; comparado por pixel com o canvas em todos os tipos de frame. Testado em Node (AG1–AG5, AH1–AH3, AI1–AI6, AJ1–AJ5, AK1–AK2, W8)
- **Importar o CSV, parte 2 — a página mostra uma linha de verdade** *(DEC-031; publicada em `64801ee`, conferida em 2026-12-23)* — com o CSV lido, o canvas mostra nome, preço formatado e foto da linha escolhida: «Linha 3 de 120» (e o número dela no Excel), anterior e próxima; a caixa «Mostrar os dados na página» volta ao `{nome}`. Mover e editar valem para o template, e nenhum valor do CSV vai para o `.editx`. Formatos: moeda, data, maiúsculas e minúsculas; o que não se lê sai como está escrito, e o painel diz em que linhas. Célula de imagem vazia ou foto que não existe cai no `fallback`; o nome do arquivo não diferencia maiúsculas. O mesmo `renderRow` (`template/TemplateRenderer.ts`) serve ao lote. Testado em Node (AE1–AE7, AF1–AF4, AD8–AD9, O11)
- **Importar o CSV, parte 1 — ler e ligar as colunas** *(DEC-031; publicada em `048fd9e`, conferida em 2026-12-23)* — a seção «Dados», embaixo das camadas: importar o `.csv` da pasta do projeto (com vários, escolhe), «Atualizar dados», «Trocar arquivo…» e a contagem de linhas e colunas. As colunas ligam-se pelo nome (maiúsculas, acentos e espaços das pontas não contam) quando há um candidato só; as que faltam aparecem com uma lista para escolher; as novas entram na lista do painel. Importar e ligar são entradas de desfazer. O nome do arquivo fica no `.editx` (`csvMapping.sourceFile`) e reabrir o projeto relê os dados. Recusa coluna sem nome, nome repetido e aspas sem par; avisa valor a mais na linha. Testado em Node (AB1–AB9, AC1–AC8, AD1–AD7, O10)
- **Abrir e salvar projeto = pasta** *(DEC-030; parte 1 em `e76f98a`, parte 2 em `34472f4`, as duas conferidas em 2026-12-22)* — a tela de entrada abre a pasta (Reabrir, Abrir pasta…, Ver o exemplo). Salvar: botão e Ctrl+S (também com um campo aberto: o digitado entra), o nome do arquivo e «Não salvo» à direita da Toolbar, aviso do navegador ao fechar a aba com mudança. No Chrome/Edge grava na pasta e carimba o `updatedAt`; se o arquivo mudou fora do editor, não grava e pergunta (gravar por cima ou cancelar). No Firefox/Safari e no exemplo, baixa o `.editx`. Regra em `store/saveStore.ts`; aviso em `ui/SaveNotice.tsx`. Testado em Node (O1–O9, AA1–AA9, K9, W7)
- **LayersList — as camadas da página** *(DEC-028; entregue pelo chat em 2026-12-22, método C; conferido pelo chat no navegador embutido em 2026-12-22)* — coluna da esquerda com os frames da página mostrada, o da frente em cima, cada um com nome derivado do tipo e do conteúdo («Texto · Ofertas de Verão», «Imagem · {arquivo_imagem}») e o `id` embaixo. Clicar seleciona (Shift soma e tira) e a seleção do canvas marca o item; travado e escondido não se selecionam — o clique mostra «destrave/mostre para editar». Olho e cadeado no item (sempre à mostra quando ligados), uma entrada de desfazer cada, sem trocar a seleção dos outros; o frame que deixa de ser selecionável sai da seleção. Arrastar reordena com marcador de onde cai; soltar é UMA entrada e renumera os `zIndex` da página (0 no fundo). Regra em `ui/layersState.ts`, pura; `setFramesProps` no store (vários frames, uma entrada, tudo ou nada); `drawOrder` exportado de `SelectionGeometry`. Testado em Node (Z1–Z6, Y5–Y6)
- **PropertiesPanel, parte 2 — texto, imagem e forma** *(wo0029, DEC-026; conferido pelo chat no navegador embutido em 2026-12-01)* — abaixo da posição e do tamanho, a seção do tipo do frame. Texto: o estilo (lista dos `textStyles`; família, peso, tamanho e cor do estilo resolvido, só para ler), o texto fixo (várias linhas: Enter quebra a linha, Ctrl+Enter ou sair grava) ou a coluna do CSV (só as de texto; a atual sempre na lista), o modo de ajuste e a letra mínima no «fixo, diminui a letra». Imagem: o arquivo ou a coluna (só as de imagem), ajuste, alinhamento e raio. Forma: preenchimento (nenhum ou cor), cor, espessura e estilo do traço, raio (só no retângulo). Cores pelo seletor do navegador (grava ao fechar), em hexadecimal ou nas amostras da marca. Tudo pela ação `setFrameProps` (valida o frame pelo validador do `.editx`, compara por conteúdo), uma entrada de desfazer por campo; o que mostrar e como gravar em `ui/frameProps.ts`, puro. Campo que se foca e se deixa sem digitar não grava mais (`ui/draftText.ts`). Testado em Node (J1–J3, V1–V2, X1–X9, Y1–Y4, Q7)
- **PropertiesPanel, parte 1 — posição e tamanho** *(wo0027, DEC-026; conferido pelo chat no navegador embutido em 2026-12-01)* — coluna da direita: com um frame selecionável, o tipo e o id, e X, Y, largura e altura na unidade do documento; com vários, só «N frames selecionados»; sem seleção, um aviso. Campo de número com vírgula ou ponto (`ui/decimalText.ts`; recusa o que não é número), até 2 casas; Enter, Tab ou sair do campo grava UMA entrada de desfazer, Esc cancela; o campo guarda o frame de quando ganhou o foco e grava também ao ser desmontado (`ui/NumberField.tsx`). Largura e altura não ficam abaixo de 1 mm; no texto que cresce, o campo do eixo que cresce fica desligado. O que mostrar e como gravar em `ui/propertiesState.ts`, puro. Testado em Node (N1–N3, Q1–Q6)
- **Toolbar** *(wo0025, DEC-025; conferido pelo chat no navegador embutido em 2026-11-30)* — barra fixa no topo: desfazer e refazer (ligados pelo histórico), a página mostrada (`<select>` com as páginas do documento, que solta o foco depois de trocar; o `?page=` segue como página inicial), alinhar (6 botões; um frame alinha à página, dois ou mais à seleção) e distribuir (2, com três ou mais). Ícones do `lucide-react` (1.77.0, exata), textos pt-BR com o atalho em `title`/`aria-label` (`ui/uiText.ts`); o que cada botão faz e quando liga em `ui/toolbarState.ts`, puro — UMA ação por botão. O `App` é uma grade com as colunas dos painéis já previstas. Testado em Node (W1–W6)
- **Multi-seleção, alinhar, distribuir e setas** *(wo0023, DEC-024; conferido pelo chat no navegador embutido em 2026-11-21)* — Shift+clique soma e tira da seleção, arrastar no vazio seleciona por retângulo (basta tocar), Ctrl+A seleciona os frames destravados da página; vários frames viram um grupo que só move (o conteúdo de todos acompanha), numa entrada de desfazer; setas empurram 1 mm (Shift: 10 mm), e os toques seguidos na mesma seleção viram uma entrada (janela de 1 s, `MERGE_WINDOW_MS`). Alinhar (à caixa da seleção, ou à área de corte com um frame só) e distribuir (três ou mais, espaços iguais) existem como ações (`ui/EditorActions.ts`, contas em `canvas/SelectionLayout.ts`), sem atalho até a Toolbar — no `npm run dev`, `__editx.actions.align('left')`. Testado em Node (B1–B7, E1–E11, H15–H18, K6–K8)
- **Seleção, mover e redimensionar no canvas** *(wo0020, DEC-023; conferido pelo chat no navegador embutido em 2026-11-19, sem piscar ao soltar)* — clicar num frame não travado o seleciona (`selectionStore`); clicar fora ou Esc limpa; arrastar move o frame com o conteúdo acompanhando; as alças redimensionam só a caixa até soltar (canto mantém a proporção, Shift solta; texto que cresce só mostra as alças do eixo que não cresce); ao soltar, UMA entrada de desfazer com o `transform` novo arredondado a 0,01 da unidade (`fromPx`, mínimo 1 mm); Ctrl+Z desfaz, Ctrl+Shift+Z e Ctrl+Y refazem. Uma alça transparente por frame (`canvas/SelectionManager.ts`, dentro do `CanvasEngine`), a parte pura em `canvas/SelectionGeometry.ts`, atalhos em `ui/EditorShortcuts.ts`; imagens decodificadas em cache por caminho (`ImageCache`). Sem alça de girar. Testado em Node (A1–A14, G16–G18, M10–M12, H14, K1–K5)
- **Documento nos stores, com desfazer e refazer** *(wo0016, DEC-021; conferido pelo chat no navegador embutido em 2026-11-18)* — `createEditorStores(template)` (`store/documentStore.ts`) guarda uma cópia do template e a página ativa; toda mudança passa por `edit` (`produceWithPatches` do Immer) e entra no `historyStore` (limite 100; mudança vazia não entra); `undo`/`redo` aplicam os patches; `selectionStore` guarda os ids selecionados. Página e seleção não entram no histórico. Primeira ação: `setFrameTransform`. O `App` lê o documento com `useStore`; no `npm run dev` os stores ficam em `window.__editx`. Testado em Node (H1–H13)
- **Forma aparece no canvas** *(wo0014, DEC-020; conferido pelo chat no navegador embutido em 2026-11-18)* — os frames de forma da página viram contorno SVG calculado em `canvas/FrameShape.ts` (puro, testado) e pintado como `Path` (`CanvasEngine.setShapeDrawings`): `rect` com cantos arredondados, `ellipse` e `line` (horizontal, no meio do frame); preenchimento sólido ou nenhum; traço contínuo, tracejado ou pontilhado, por DENTRO do frame. Polígono (sem pontos no formato) e SVG customizado (sem sanitização) saem como retângulo vermelho. Forma, imagem e texto empilham pelo `zIndex` (empate: forma < imagem < texto). `?page=page-capa` na URL mostra a capa. Rotação ainda não é desenhada
- **Imagem aparece no canvas** *(wo0012, DEC-019; conferido pelo chat no navegador embutido em 2026-11-17)* — os frames de imagem da página são lidos por caminho relativo ao `.editx` pelo contrato `ProjectFiles` (`project/ProjectFiles.ts`; no `npm run dev`, `UrlProjectFiles` serve a pasta do exemplo em `public/exemplo/`), decodificados e posicionados pelos 4 `fit` e o `align` (`canvas/ImageLayout.ts`, puro), recortados pelo frame com o raio dos cantos (`CanvasEngine.setImageDrawings`); estático tenta `src` e depois `fallback`, dados usa o `fallback`; sem caminho → área reservada cinza; nada legível → retângulo vermelho. Caminhos passam por `normalizeProjectPath` (`project/ProjectPath.ts`) e o validador recusa `..` que sai da pasta. Rotação ainda não é desenhada
- **Texto aparece no canvas** *(conferido pelo dono na tela em 2026-11-15; nítido em qualquer zoom desde o FIX-002)* — os frames de texto da página são desenhados como contorno das letras gerado pelo `opentype.js` com a mesma medida do motor (`text/TextDrawing.ts` puro + `canvas/FrameText.ts`, testados com a fonte real; `CanvasEngine.setTextDrawings`); frames de dados mostram `{coluna}`; frame com fonte/estilo inválido aparece como retângulo vermelho tracejado — wo0007, DEC-018. Rotação ainda não é desenhada
- **Motor de layout de texto funcionando (puro)** — `src/text/TextLayout.ts`: quebra de linha e os 4 modos (`grow-vertical`, `grow-horizontal`, `fixed-shrink`, `fixed-clip`), medindo com a fonte real via `opentype.js`; `src/text/FontRegistry.ts` liga família+peso ao `.ttf` (Montserrat 400/600/700/800 em `public/fonts/`) — wo0006, DEC-017. Ainda não desenhado no canvas
- **Herança de estilos de texto funcionando** — `TextStyle` é raiz (completo, `basedOn: null`) ou derivado (só as diferenças), DEC-014; o validador cobra as duas formas; `StyleRegistry.ts` resolve o estilo final (`resolveStyle`) e edita o mapa sem quebrar a herança (`setStyle`/`removeStyle`), funções puras — DEC-015. A propagação NA TELA vem com o `documentStore`
- **Mapeamento CSV especificado e tipado** — colunas tipadas, formatadores (currency, date, uppercase), filtro de linhas, padrão de nomenclatura de saída (`outputNaming`)
- **Decisões técnicas registradas** — ADRs DEC-NNN e FIX-NNN no DECISIONS.md (conte lá; o número não se repete aqui)
- **Sistema de documentação operacional** — CONTEXT/STATUS/CHANGELOG/DECISIONS/IDEAS/ROADMAP/GLOSSARY/HISTORY/SETUP, alinhado ao KCM v1.173.0 (DEC-027, método C; DEC-029); o que é do kit e não do projeto mora em `meta/GUIA-DO-KIT.md`
- **Modo Code instalado** — `CLAUDE.md` na raiz, `.claude/settings.json`, skills `/apply-wo`, `/wrap` e `/sondar`, modelo de WO em `meta/workorders/`
- **Salvar/abrir `.editx`** — `TemplateSerializer.ts` (`serializeTemplate`, `parseTemplate`) + `TemplateValidator.ts` (`validateTemplate`, estrito, erros com caminho `$.…`); suíte Vitest verde (`npm test`) — wo0001, DEC-013
- **Canvas mostra a página** *(corrigido na wo0005, FIX-001; conferido pelo dono na tela em 2026-11-12)* — `npm run dev` abre a página do exemplo (área de corte branca + guia de sangria tracejada) centralizada e com zoom para caber, reenquadrando ao redimensionar a janela; `CanvasEngine.ts` (Fabric) + `PageGeometry.ts` (puro, testado) + `ui/CanvasView.tsx` — wo0004, DEC-016. Ainda sem frames. **Nítido em qualquer zoom do navegador**, inclusive trocando o zoom com a página aberta: buffer em px do dispositivo, estilo `100%`, dois `ResizeObserver` (FIX-002, wo0009 + wo0010; conferido pelo chat no navegador embutido em 2026-11-17, em DPR 1 com zoom de CSS — DPR ≠ 1 real não conferido)

---

## 🔧 Em Progresso

*Nada em andamento: os itens da F1 acabaram, e o critério dela foi conferido de ponta a ponta num Chrome da nuvem (pasta sem projeto → criar → CSV → inserir → moeda → gerar), nos quatro formatos. Falta o dono decidir a v0.1.0 e a frente seguinte.*

- **Alarme do método C (DEC-027):** erros que chegaram a um commit: 0 · WOs seguidas paradas por conteúdo: 0. Um erro
  num commit, ou duas paradas seguidas, suspende o método — a WO seguinte vai na forma «edições» e o dono decide.

---

## ❌ Quebrado / Com Problema

*Nenhum bug aberto — projeto compila, lint passa, build de produção funciona.* A página em branco do
primeiro `npm run dev` (wo0004) foi corrigida na wo0005 (FIX-001) e conferida pelo dono na tela. Dois avisos
não-bloqueantes valem registro (não são bugs do projeto, são de dependências de
terceiros — ver DEC-011 e as armadilhas correspondentes em CONTEXT.md):
- `npm audit` na máquina do dono: **6 vulnerabilidades (5 altas, 1 crítica)** [relatado pelo dono —
  saída do `npm install` de 2026-09-03, arquivada em `notas-arquivadas/260903-0147.txt`]; no sandbox
  de 2026-07-24 eram 11. As cadeias conhecidas (`fabric`→`canvas`/`jsdom`→`tar` e
  `eslint@9`→`minimatch`→`brace-expansion`) são inertes para o nosso código — quais delas compõem
  as 6 não foi reconferido (rode `npm audit` para ver)

---

## 📋 Backlog (curto prazo — Fase 1, MVP do Editor)

> Plano completo de médio/longo prazo (Fases 2–5) está no ROADMAP.md.
> Aqui só o que é acionável já nos próximos turnos, em ordem de dependência.

- [x] Boilerplate: Vite + React + TypeScript + ESLint + Prettier
- [x] `TemplateSchema.ts` — tipos completos do `.editx`
- [x] `TemplateSerializer.ts` — serialização/deserialização + validação de schema (+ `TemplateValidator.ts`, Vitest — wo0001)
- [x] `StyleRegistry.ts` — estilos globais com herança (funções puras sobre o mapa do documento — wo0003, DEC-015)
- [x] `CanvasEngine.ts` — wrapper Fabric.js: ciclo de vida, página e zoom (wo0004, DEC-016; as alças de seleção do `SelectionManager.ts` vivem nele desde a wo0020)
- [x] `FrameText.ts` — frame de texto desenhado no canvas como contorno das letras (wo0006 + wo0007, DEC-017/DEC-018; conferido pelo dono na tela em 2026-11-15)
- [x] `FrameImage.ts` — frame de imagem com fit modes (wo0012, DEC-019; leitura por `ProjectFiles`, exemplo servido de `public/exemplo/`)
- [x] `FrameShape.ts` — retângulo, elipse, linha básicos (wo0014, DEC-020; polígono e SVG customizado ainda não)
- [ ] Sanitizar `customSvg` antes do primeiro render de SVG — prometido no JSDoc de `ShapeFrame.customSvg`; fora da wo0001 (o validador só exige presença)
- [x] `documentStore.ts` + `selectionStore.ts` + `historyStore.ts` (wo0016, DEC-021 — antes da seleção, por decisão do dono)
- [x] `SelectionManager.ts` — seleção simples, mover (o conteúdo acompanha), redimensionar (só a caixa até soltar), Ctrl+Z/Ctrl+Shift+Z/Ctrl+Y, cache das imagens decodificadas (wo0020, DEC-021/DEC-023)
- [x] Multi-seleção (Shift+clique, retângulo, Ctrl+A), alinhamento, distribuição e setas para empurrar (wo0023, DEC-024)
- [ ] Ações do editor com a caixa do canvas um redesenho atrasada — duas ações de alinhar/distribuir no mesmo clique erram a segunda (CONTEXT, armadilhas; medido na conferência da wo0023). Corrigir ANTES de um botão chamar duas ações juntas
- [x] Toolbar — barra fixa no topo: desfazer, refazer, página, alinhar, distribuir (wo0025, DEC-025)
- [x] PropertiesPanel — parte 1 (posição e tamanho: wo0027) e parte 2 (texto, imagem, forma, com `setFrameProps`: wo0029), DEC-026; o campo que gravava sem digitar corrigido na wo0029; as duas partes conferidas na tela pelo chat (wo0028, wo0030)
- [x] LayersList — as camadas da página mostrada (DEC-028; entregue e conferido na tela em 2026-12-22)
- [x] Abrir projeto = pasta, parte 1 — tela de entrada («Reabrir <último>», «Abrir pasta…», «Ver o exemplo»), as duas pastas (`showDirectoryPicker` no Chrome/Edge com o handle no IndexedDB; `<input webkitdirectory>` no Firefox/Safari), lista quando há vários `.editx`, aviso quando não há nenhum, erros do validador quando o `.editx` é inválido (DEC-019, DEC-030; análise `meta/analises/261222-ANALISE-abrir-projeto-pasta.md`) — publicada em `e76f98a` e conferida no navegador embutido em 2026-12-22 (caminho do Firefox/Safari, por pasta simulada)
- [x] Conferir no Chrome do dono o caminho do Chrome/Edge da parte 1 — «tudo ok» [relatado pelo dono, 2026-12-22]
- [x] Erro do `.editx` inválido mostrava o caminho duas vezes — corrigido junto da parte 2
- [x] Abrir projeto = pasta, parte 2 — salvar (DEC-030): conferida no navegador embutido em 2026-12-22, com uma pasta de verdade do armazenamento privado do navegador
- [ ] Conferir no Chrome do dono o que o embutido não mostra: salvar numa pasta do Windows e a pergunta do navegador ao fechar a aba com mudança
- [x] Importar o CSV, parte 1 — ler e ligar (DEC-031; 2026-12-23)
- [x] Importar o CSV, parte 2 — a página mostra uma linha de verdade (DEC-031; 2026-12-23)
- [ ] Conferir no Chrome do dono: «Atualizar dados» com o CSV aberto no Excel (o Windows pode prender o arquivo; não medido)
- [x] Decidir o sentido de `skipRowsWhere` — gera só as linhas que casam (DEC-032)
- [x] Lote, parte 1 — o pintor e «Exportar esta página» (DEC-032; 2026-12-25)
- [x] Lote, parte 2 — gerar um PNG por produto (DEC-032; 2026-12-25)
- [x] Criar frames, parte 1 — inserir texto e forma, apagar e duplicar (DEC-033; 2026-12-25)
- [x] Criar frames, parte 2 — colunas do CSV pela seção «Dados» e imagem da pasta (DEC-033; 2026-12-26)
- [x] Criar frames, parte 3 — projeto do zero numa pasta sem `.editx` (DEC-033; 2026-12-26)
- [x] Como uma coluna vira moeda — campo «Formato da coluna» no painel, por escolha do dono (DEC-033, parte 3; 2026-12-26)
- [ ] Decidir com o dono: lançar a v0.1.0 agora ou depois das conferências no Chrome dele ← **próximo**
- [ ] Conferir no Chrome do dono: criar um projeto numa pasta do Windows
- [ ] Conferir no Chrome do dono um lote de verdade: a pasta `gerados` no Windows e o tempo na máquina dele

---

## 🧪 Testes

- **Suíte:** Vitest (`npm test`, `vitest run`) desde a wo0001 — cobre `TemplateSerializer.ts`, `TemplateValidator.ts` e `StyleRegistry.ts`; a contagem sai do `npm test` e do relatório da última WO (não se repete aqui); cobertura em % não medida (sem `@vitest/coverage-*`)
- **Validação atual do schema:** compilação limpa (`tsc --noEmit`) do exemplo em `__examples__/` — prova que o schema é ergonômico, mas não substitui testes automatizados quando houver lógica
- **Estratégia:** Vitest para lógica de negócio — serialização e validação (feito), herança de estilos, overflow engine e CSV parser (a fazer); sem testes de UI no MVP
- **Módulos críticos que PRECISAM de testes:**
  - `TemplateSerializer.ts` — qualquer bug aqui corrompe arquivos de template
  - `FrameText.ts` — lógica de overflow é sensível a edge cases (texto vazio, texto muito longo, font-size mínimo)
  - `CsvParser.ts` — separador, codificação, aspas, colunas e linhas sobrando (feito: AB1–AB9)

---

## 💬 Última conversa

**2026-12-26** — criar frames, parte 2 e, na conversa seguinte, a parte 3 (405 testes): projeto do zero e formato da
coluna. Detalhe em `logs/2026-12-26.md`. Antes, em 2026-12-25: o lote (DEC-032) e a parte 1 — `logs/2026-12-25.md`.

---

*Próximo passo: o dono decide a v0.1.0 (backlog) e a frente seguinte (ROADMAP, F2 ou F3).*
