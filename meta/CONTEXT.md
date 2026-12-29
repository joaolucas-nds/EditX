# CONTEXT.md — EditX — Editor Editorial em Massa

> Este arquivo é lido pelo Claude no início de cada nova conversa.
> Atualize quando o que o projeto É mudar (stack, estrutura, armadilha nova) — não a cada turno.

**Mudanças nesta revisão (2026-12-25, lote completo, DEC-032):** a pasta `export/` da árvore diz o que existe (o
`ImageExporter.ts` previsto virou `PageExporter.ts` + `PagePainter.ts`; o `ZipPacker.ts`, `ZipOutput.ts`); entram
`csv/RowFilter.ts`, `store/exportStore.ts`, `store/batchStore.ts` e os avisos em `ui/`; «Exportação raster» deixa de citar o
`html2canvas`; «Arquitetura» ganha as linhas da exportação e do lote; entram as armadilhas dos dois pintores e do Worker. A
nota anterior (CSV) saiu — está na árvore e nas armadilhas.

---

## Visão Geral

**O que é:** EditX é um editor editorial visual (estilo Canva/Figma) especializado em
geração em massa de materiais gráficos para varejo, food service e gráficas. O usuário
cria templates visuais no canvas, importa dados via CSV e o sistema gera automaticamente
N arquivos prontos — um por linha do CSV — com texto e imagens populados.

**Para quem:** Pequenos e médios negócios (supermercados, restaurantes, padarias,
gráficas), profissionais de marketing que produzem materiais editoriais em volume:
catálogos de produto, cartazes de oferta, cardápios, stories digitais, menus dobráveis
(C-fold, Z-fold) e PDFs com índice.

**Objetivo atual:** a Fase 1 (MVP do editor) saiu na v0.1.0, em 2026-12-26. Existem o schema do `.editx`, o
serializer/validador com testes, a herança de estilos (`StyleRegistry.ts`, DEC-014/DEC-015) e o
boilerplate, e o canvas desenha a página com texto (DEC-018), imagem (DEC-019) e forma (DEC-020), com seleção,
mover e redimensionar sobre os stores (DEC-021, DEC-023), e multi-seleção com alinhamento, distribuição e setas
(DEC-024), uma Toolbar fixa no topo (DEC-025) e o PropertiesPanel — posição e tamanho e a seção do tipo do frame: texto,
imagem ou forma (DEC-026), e o LayersList à esquerda (DEC-028): a UI mínima está completa. Abrir e salvar
projeto = pasta (DEC-030), importar o CSV com a página mostrando uma linha de verdade (DEC-031) e gerar os PNG em lote
(DEC-032) estão prontos. Criar frames e projeto do zero (DEC-033) fechou o critério da F1. A F2 começou pelos estilos de
texto na tela (DEC-034).

**Problema de mercado resolvido:** Nenhuma ferramenta combina edição visual acessível +
geração em massa + tipos editoriais especializados (dobras, catálogos) em um único
produto acessível para PMEs. Canva é genérico, InDesign é caro e complexo, ferramentas
de catálogo (Catsy, Akeneo) são enterprise.

---

## Nome do Arquivo de Template

Extensão proprietária: **`.editx`** — JSON estruturado que representa documento
completo: páginas, frames, estilos de texto globais, paleta de cores, mapeamentos CSV
e metadados de exportação.

---

## Stack Tecnológica

> Versões abaixo são as REAIS instaladas em 2026-07-24 (confirmadas via `npm list`),
> não as planejadas em maio — desatualização de versão em doc é esperada com o tempo;
> ver armadilha "Não confiar cegamente nesta tabela" abaixo.

- **Linguagem:** TypeScript ~6.0.2 (documentado originalmente: 5.x)
- **Framework UI:** React 19.2.7 + Vite 8.1.5 (documentado originalmente: React 18 + Vite 5)
- **Motor de canvas:** Fabric.js 6.9.1 (canvas 2D interativo)
- **Estado global:** Zustand 4.5.7 + Immer 10.2.0 (estado imutável, patches para undo/redo)
- **Tipografia avançada:** opentype.js 1.3.x (leitura de fontes TTF/OTF/WOFF, métricas precisas — **não lê WOFF2 nem fonte variável**) + `@types/opentype.js`; fontes do app em `public/fonts/` (DEC-017)
- **Exportação PDF:** pdf-lib 1.17.x (multipáginas, links internos, índice, sangria)
- **Exportação raster:** Canvas API nativa (`OffscreenCanvas`), com pintor próprio (DEC-032); o html2canvas 1.4.x segue instalado e sem uso
- **Empacotamento em lote:** JSZip 3.10.x
- **Leitura de CSV:** PapaParse 5.5.x
- **Desktop (Fase 2):** Tauri 2.x (Rust) — empacota o app web como executável nativo
- **Deploy web:** Vercel / Netlify (SPA estática)
- **Ferramentas:** Git, ESLint 9.39.x (flat config — NÃO 10.x, ver DEC-011), Prettier 3, Vitest 5.x (testes de lógica em ambiente Node; versão real no `package.json` — entra pela wo0001, DEC-013)


## Build e validação (a rede deste projeto)
- **Rede automática:** `npm test` (Vitest, lógica em Node — sem DOM), `npm run lint` (ESLint) e `npm run build`
  (`tsc -b` + Vite). Os três rodam sem argumento e devolvem código de saída; o chat os roda antes de gravar, e a WO de
  conferência pede os três ao Code, com a saída crua no relatório.
- **Linha de base:** nenhuma ainda (sem snapshot nem golden set). Quando o desenho do canvas ganhar teste de pixel, a
  linha de base e o comando que a regrava entram aqui.
- **Na tela:** o dono deixa o `npm run dev` rodando (`http://localhost:5173/` abre a tela de entrada;
  `http://localhost:5173/?exemplo` abre direto o exemplo, `&page=<id>` escolhe a página) e o **chat confere no navegador
  embutido** (preferência do dono, 2026-11-17); ao dono vai só o que o painel não cobre — zoom real do navegador e
  DPR ≠ 1 —, sinalizado. Limites do painel: CEREBRO, «Técnicas específicas deste projeto».
- **Rede no ambiente do chat (método C, DEC-027):** o `node_modules` da pasta é o do Windows e o binário do `vitest` não
  roda na VM Linux; por isso o chat roda a rede numa cópia do HEAD fora da pasta, com `npm ci` — aí `vitest`, ESLint,
  Prettier e `build` rodam de verdade (medido na wo0029). O Code roda os três de novo na WO de conferência, no Windows.
  Como: CEREBRO, «Técnicas específicas deste projeto».

---

## Estrutura do Projeto

```
EditX/
├── src/
│   ├── canvas/
│   │   ├── PageGeometry.ts        # unidade → px CSS, caixa da página com sangria, zoom para caber, tamanho do buffer em px do dispositivo (puro, DEC-016/FIX-002)
│   │   ├── PageGeometry.test.ts   # Testes Vitest da geometria
│   │   ├── CanvasEngine.ts        # Wrapper do Fabric.js: ciclo de vida, página, zoom (DEC-016)
│   │   ├── FrameText.ts           # prepareTextDrawings: estilo resolvido → fonte → desenho de cada frame de texto da página (DEC-018)
│   │   ├── FrameText.test.ts      # Testes Vitest — fonte real do disco
│   │   ├── TextFit.ts             # tightTexts: os textos que não cabem na caixa fixa com o tamanho do estilo (DEC-034)
│   │   ├── TextFit.test.ts        # Testes Vitest (AT1–AT3)
│   │   ├── ImageLayout.ts         # onde a imagem cai no frame pelos 4 `fit` e o `align` (puro, DEC-019)
│   │   ├── ImageLayout.test.ts    # Testes Vitest do posicionamento
│   │   ├── FrameImage.ts          # prepareImageDrawings: caminho → bytes (ProjectFiles) → imagem decodificada → desenho (DEC-019)
│   │   ├── FrameImage.test.ts     # Testes Vitest — arquivos e decodificador falsos, sem DOM
│   │   ├── FrameShape.ts          # prepareShapeDrawings / shapePath: forma → contorno SVG com o traço por dentro (puro, DEC-020)
│   │   ├── FrameShape.test.ts     # Testes Vitest das formas
│   │   ├── FrameObjects.ts        # desenho pronto → objeto do Fabric (texto, imagem, forma, erro); o engine só adiciona e empilha (wo0022)
│   │   ├── SelectionGeometry.ts   # quais frames ganham alça, quais alças cada um mostra, caixa arrastada → transform e a ordem do desenho (`drawOrder`) (puro, DEC-023)
│   │   ├── SelectionGeometry.test.ts # Testes Vitest da seleção
│   │   ├── SelectionLayout.ts     # alinhar, distribuir e o passo da seta sobre as caixas desenhadas (puro, DEC-024)
│   │   ├── SelectionLayout.test.ts # Testes Vitest do alinhar/distribuir
│   │   └── SelectionManager.ts    # alça por frame no Fabric: clique, Shift+clique, retângulo, grupo que só move, mover com o conteúdo, redimensionar (DEC-023, DEC-024)
│   │
│   ├── template/
│   │   ├── TemplateSchema.ts      # Documento raiz + CSV mapping (fonte da verdade, DEC-009)
│   │   ├── __examples__/          # Fixtures que validam o schema por compilação (não é produção)
│   │   │   └── catalogo-simples.example.ts
│   │   ├── TemplateSerializer.ts  # serializeTemplate / parseTemplate — salvar e carregar .editx (DEC-013)
│   │   ├── TemplateValidator.ts   # validateTemplate — contrato público, raiz e estilos de texto (raiz × derivado, DEC-014)
│   │   ├── ValidationRules.ts     # motor do validador: primitivas, objeto estrito, união discriminada
│   │   ├── FrameFactory.ts        # frame novo (texto, forma, coluna do CSV, imagem da pasta) no centro da página, e cópia de frames (puro, DEC-033)
│   │   ├── FrameFactory.test.ts   # Testes Vitest dos frames novos e das cópias
│   │   ├── NewProject.ts          # projeto do zero: os formatos, a página em branco e os quatro estilos (puro, DEC-033)
│   │   ├── NewProject.test.ts     # Testes Vitest (AR1–AR6)
│   │   ├── FrameValidator.ts      # regras dos frames (texto, imagem, forma); validateFrame: um frame só, para o setFrameProps
│   │   ├── TemplateSerializer.test.ts # Testes Vitest do serializer + validador
│   │   ├── TemplateRenderer.ts    # renderRow: o template com os valores de uma linha do CSV, para o canvas e para o lote (puro, DEC-031)
│   │   ├── TemplateRenderer.test.ts # Testes Vitest (AF1–AF4)
│   │   ├── StyleEdits.ts          # criar, renomear e apagar um estilo, nos frames e nos que herdam dele (puro, DEC-034)
│   │   ├── StyleEdits.test.ts     # Testes Vitest (AU1–AU6)
│   │   ├── StyleRegistry.ts       # resolveStyle / dependentsOf / setStyle / removeStyle — funções puras sobre textStyles (DEC-015)
│   │   └── StyleRegistry.test.ts  # Testes Vitest da herança de estilos
│   │
│   ├── text/
│   │   ├── FontRegistry.ts        # catálogo de fontes do app (família+peso → arquivo), peso mais próximo, cache (DEC-017)
│   │   ├── TextLayout.ts          # motor de layout PURO: quebra de linha + os 4 modos de overflow (DEC-006/DEC-017)
│   │   ├── FontRegistry.test.ts   # Testes Vitest — leem os .ttf reais do disco
│   │   ├── TextLayout.test.ts     # Testes Vitest do motor, com a Montserrat real
│   │   ├── TextDrawing.ts         # frame de texto → contorno das linhas em coordenadas da página (puro, DEC-018)
│   │   └── TextDrawing.test.ts    # Testes Vitest do desenho, com a Montserrat real
│   │
│   ├── project/
│   │   ├── ProjectPath.ts         # caminho relativo à pasta do projeto: normaliza, recusa o que sai dela ; o que é imagem e o que fica fora da lista delas (puro, DEC-019, DEC-033)
│   │   ├── ProjectPath.test.ts    # Testes Vitest dos caminhos
│   │   ├── ProjectFiles.ts        # contrato «bytes por caminho» (`ProjectFiles`), com a lista de CSV (`ProjectData`), + UrlProjectFiles (fetch; desenvolvimento) (DEC-019, DEC-031)
│   │   ├── ProjectFiles.test.ts   # Testes Vitest com fetch falso
│   │   ├── ProjectFolder.ts       # a pasta aberta: pelo handle do Chrome/Edge (grava) ou pela lista do webkitdirectory (só lê); lista os .editx da raiz; `WritableFolder` grava (DEC-030)
│   │   ├── openProject.ts         # abrir a pasta: nenhum / vários / um .editx, inválido com os erros; a página inicial; `createProject`: o projeto do zero (puro, DEC-030, DEC-033)
│   │   ├── openProject.test.ts    # Testes Vitest com pastas falsas (O1–O20)
│   │   └── browserFolders.ts      # a ponte com o navegador: seletor de pasta, webkitdirectory, pasta recente no IndexedDB, a permissão e o download (sem teste)
│   │
│   ├── csv/
│   │   ├── CsvParser.ts           # bytes → tabela: codificação, separador pelo cabeçalho, recusas e avisos (puro, DEC-031)
│   │   ├── CsvParser.test.ts      # Testes Vitest (AB1–AB9)
│   │   ├── CellFormat.ts          # valor da célula → texto mostrado: preço e data em pt-BR, caixa; o que não se lê (puro, DEC-031)
│   │   ├── CellFormat.test.ts     # Testes Vitest (AE1–AE7)
│   │   ├── RowFilter.ts           # quais linhas entram no lote: `skipRowsWhere` gera SÓ as que casam (puro, DEC-032)
│   │   ├── RowFilter.test.ts      # Testes Vitest (AL1–AL4)
│   │   ├── papaparse.d.ts         # tipos mínimos do PapaParse
│   │   ├── ColumnMapper.ts        # liga as colunas do CSV às do template pelo nome; as que faltam; ligar à mão (puro, DEC-031)
│   │   ├── ColumnMapper.test.ts   # Testes Vitest (AC1–AC8)
│   │   └── ImageResolver.ts       # (F3) Resolve nome de arquivo da coluna → objeto de imagem
│   │
│   ├── export/
│   │   ├── BatchGenerator.ts      # o lote: arquivos, nomes, ordem, avisos e cancelar; não desenha nem grava (puro, DEC-032)
│   │   ├── BatchGenerator.test.ts # Testes Vitest (AM1–AM8)
│   │   ├── BatchRenderer.ts       # a ponte com o Worker: lê as imagens da página e pede o PNG (sem teste)
│   │   ├── render.worker.ts       # o Web Worker que desenha (DEC-007)
│   │   ├── PdfExporter.ts         # pdf-lib: multipáginas, índice, dobras
│   │   ├── PageExporter.ts        # renderPagePng: uma página → bytes do PNG e o que não saiu; roda também no Worker (DEC-032)
│   │   ├── PageExporter.test.ts   # Testes Vitest dos avisos (AK1–AK2)
│   │   ├── PagePainter.ts         # pinta os desenhos do canvas num contexto 2D, na resolução de saída, sem Fabric (DEC-032)
│   │   ├── PagePainter.test.ts    # Testes Vitest com contexto falso (AG1–AG5)
│   │   ├── PngDensity.ts          # grava a resolução no PNG (bloco pHYs) (puro)
│   │   ├── PngDensity.test.ts     # Testes Vitest (AH1–AH3)
│   │   ├── OutputName.ts          # nome dos arquivos gerados e quais páginas se repetem por linha (puro)
│   │   ├── OutputName.test.ts     # Testes Vitest (AI1–AI6)
│   │   ├── ZipOutput.ts           # o lote num ZIP baixado, em partes, sem pasta que grave (DEC-032)
│   │   └── ZipOutput.test.ts      # Testes Vitest (AO1–AO2)
│   │
│   ├── store/
│   │   ├── documentStore.ts       # createEditorStores: template aberto + página ativa; toda mudança passa por `edit` (patches do Immer) (DEC-021); setFrameProps valida o frame e compara por conteúdo (DEC-026); setFramesProps: vários frames numa entrada (DEC-028)
│   │   ├── documentStore.test.ts  # Testes Vitest dos três stores juntos (Node, sem React)
│   │   ├── setFrameProps.test.ts  # Testes Vitest de setFrameProps e setFramesProps (Y1–Y6)
│   │   ├── historyStore.ts        # pilhas de desfazer/refazer com os patches de cada mudança, com limite (DEC-021)
│   │   ├── saveStore.ts           # salvar: o que já foi salvo, «não salvo» por conteúdo, conflito com o disco, gravar ou baixar (DEC-030)
│   │   ├── saveStore.test.ts      # Testes Vitest de salvar (AA1–AA9)
│   │   ├── batchStore.ts          # andamento do lote: começar, cancelar, resultado, avisos.txt (DEC-032)
│   │   ├── batchStore.test.ts     # Testes Vitest (AN1–AN6)
│   │   ├── exportStore.ts         # andamento de «Exportar esta página» (DEC-032)
│   │   ├── exportStore.test.ts    # Testes Vitest (AJ1–AJ5)
│   │   ├── selectionStore.ts      # ids dos frames selecionados (DEC-021)
│   │   ├── csvStore.ts            # os dados do CSV do projeto: importar, atualizar, problemas, a linha mostrada; fora do .editx e do desfazer (DEC-031)
│   │   └── csvStore.test.ts       # Testes Vitest (AD1–AD9)
│   │
│   ├── ui/
│   │   ├── CanvasView.tsx         # Hospeda o CanvasEngine num <div>: cria o <canvas>, ResizeObserver, dispose; liga a seleção aos stores
│   │   ├── EditorShortcuts.ts     # Ctrl+S, Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y, Ctrl+A, Ctrl+D, Delete, Esc e setas (shortcutFor e nudgeFor puros + gancho na janela, DEC-023)
│   │   ├── EditorShortcuts.test.ts # Testes Vitest dos atalhos
│   │   ├── EditorActions.ts       # selecionar tudo, alinhar, distribuir, empurrar (DEC-024); inserir, apagar, duplicar (DEC-033) → uma entrada de desfazer cada
│   │   ├── EditorActions.test.ts  # Testes Vitest das ações (stores em Node, relógio falso)
│   │   ├── Toolbar.tsx            # Barra fixa do topo: salvar, exportar a página, desfazer, refazer, página, alinhar, distribuir, arquivo e «não salvo» — só desenha (DEC-025, DEC-030)
│   │   ├── Toolbar.module.css     # Estilo da barra (CSS Modules; cores pelas variáveis do index.css)
│   │   ├── toolbarState.ts        # O que cada botão faz, quando está ligado e quem chama — puro, UMA ação por comando (DEC-025)
│   │   ├── toolbarState.test.ts   # Testes Vitest da Toolbar sem React (W1–W8)
│   │   ├── uiText.ts              # Os textos da interface em pt-BR, num lugar só
│   │   ├── PropertiesPanel.tsx    # Painel direito: propriedades do frame selecionado — só desenha (DEC-026)
│   │   ├── PropertiesPanel.module.css # Estilo do painel e dos campos (variáveis do index.css)
│   │   ├── PropertySections.tsx   # As seções de texto, imagem e forma do painel — só desenha (wo0029)
│   │   ├── StylePanel.tsx         # O painel em modo «estilo» — só desenha (DEC-034)
│   │   ├── StyleListView.tsx      # A lista de estilos, sem nada selecionado
│   │   ├── RemoveStyle.tsx        # Apagar o estilo e a pergunta do substituto
│   │   ├── styleProps.ts          # O estilo no painel: uso, herança, gravar um campo, devolver ao pai (puro, DEC-034)
│   │   ├── styleProps.test.ts     # Testes Vitest (AS1–AS12)
│   │   ├── NumberField.tsx        # Campo de número: rascunho com foco, Enter/Tab/sair confirmam, Esc cancela, grava ao desmontar, só se o texto mudou
│   │   ├── TextField.tsx          # Campo de texto (uma linha ou várias: Ctrl+Enter confirma), mesmas regras do NumberField
│   │   ├── ChoiceField.tsx        # Lista: grava ao escolher e solta o foco
│   │   ├── ColorField.tsx         # Cor: seletor do navegador (grava ao fechar), hexadecimal em texto, amostras da marca
│   │   ├── useDraft.ts            # O rascunho dos campos como gancho do React (texto mostrado, gravar ao desmontar)
│   │   ├── draftText.ts           # Quando um campo grava: só se o texto mudou desde o foco — puro
│   │   ├── draftText.test.ts      # Testes Vitest do rascunho (J1–J3)
│   │   ├── propertiesState.ts     # O que o painel mostra e como o digitado vira `transform` — puro (DEC-026)
│   │   ├── propertiesState.test.ts # Testes Vitest do painel sem React (Q1–Q7)
│   │   ├── frameProps.ts          # As seções por tipo: o que mostram e como o escolhido vira setFrameProps — puro (wo0029)
│   │   ├── frameProps.test.ts     # Testes Vitest das seções (X1–X11)
│   │   ├── decimalText.ts         # Número digitado ↔ texto mostrado em pt-BR (vírgula ou ponto; nada de parseFloat)
│   │   ├── decimalText.test.ts    # Testes Vitest do leitor de número (N1–N3)
│   │   ├── colorText.ts           # Cor digitada → #RRGGBB em maiúsculas (com ou sem #, 3 ou 6 dígitos)
│   │   ├── colorText.test.ts      # Testes Vitest da cor (V1–V2)
│   │   ├── ImagePicker.tsx        # A lista de imagens da pasta, numa janela: insere uma ou troca o arquivo de um frame (DEC-033)
│   │   ├── ImagePicker.module.css # Estilo da janela
│   │   ├── imageList.ts           # A busca pelo nome e o limite da lista (puro)
│   │   ├── imageList.test.ts      # Testes Vitest da busca
│   │   ├── LayersList.tsx         # Painel esquerdo: os frames da página, o da frente em cima; olho, cadeado, arrastar — só desenha (DEC-028)
│   │   ├── LayersList.module.css  # Estilo da lista (variáveis do index.css)
│   │   ├── Editor.tsx             # O editor de um projeto aberto: stores por montagem, Toolbar, LayersList, CanvasView, PropertiesPanel
│   │   ├── StartScreen.tsx        # A tela de entrada: Reabrir, Abrir pasta…, Ver o exemplo; escolha, aviso e erros (DEC-030)
│   │   ├── StartScreen.module.css # Estilo da tela de entrada
│   │   ├── ExportNotice.tsx       # O aviso do que não saiu no PNG, junto do de salvar (DEC-032)
│   │   ├── SaveNotice.tsx         # O aviso de que salvar não gravou, por cima do canvas (DEC-030)
│   │   ├── SaveNotice.module.css  # Estilo do aviso
│   │   ├── layersState.ts         # Nome derivado, ordem da lista, reordenar renumerando, clique, olho e cadeado — puro (DEC-028)
│   │   ├── layersState.test.ts    # Testes Vitest do LayersList sem React (Z1–Z6)
│   │   ├── BatchPanel.tsx         # O fim da seção «Dados»: o filtro e o botão de gerar (DEC-032)
│   │   ├── BatchNotice.tsx        # O andamento e o resultado do lote, por cima do canvas (DEC-032)
│   │   ├── batchText.ts           # O aviso do lote em uma frase, para a tela e o avisos.txt (puro)
│   │   ├── DataPanel.tsx          # A seção «Dados», embaixo das camadas: importar, atualizar, a linha mostrada, inserir uma coluna, colunas que faltam — só desenha (DEC-031)
│   │   ├── DataPanel.module.css   # Estilo da seção
│   │   └── BatchPreview.tsx       # Preview dos N primeiros itens antes de gerar
│   │
│   ├── types/
│   │   ├── template.types.ts      # Fachada de re-export (TemplateSchema.ts + frame.types.ts) — nunca redefine tipos
│   │   └── frame.types.ts         # Tipos de frames, overflow, estilos, transformações (extraído de TemplateSchema.ts por tamanho)
│   │
│   ├── App.tsx                    # A tela de entrada ou o Editor do projeto aberto; `?exemplo` abre o exemplo, `?page=` a página (DEC-021, DEC-030)
│   ├── App.module.css             # Layout em grade: barra em cima, LayersList e dados do CSV à esquerda, canvas no meio, painel à direita
│   ├── index.css                  # Reset mínimo e as variáveis `--ui-*` (cores e tamanhos da interface)
│   └── main.tsx                   # Ponto de entrada React (StrictMode)
│
├── src-tauri/                     # App desktop Tauri (Fase 2 — não inicializar ainda)
├── public/
│   ├── fonts/montserrat/          # Montserrat 400/600/700/800 (.ttf estáticos) + OFL.txt — versionados (DEC-017)
│   ├── exemplo/                   # pasta de PROJETO do exemplo, servida pelo Vite: imagens/_placeholder.png e produtos.csv (DEC-019, DEC-031)
│   └── assets/                    # vazia (o placeholder.png previsto aqui não existe — o do exemplo está em exemplo/imagens/)
│
├── logs/                          # Log do dia (logs/AAAA-MM-DD.md), versionado
├── meta/                          # Documentação de contexto (KCM)
│   ├── CEREBRO.md                 # Comportamento do assistente
│   ├── CONTEXT.md                 # Este arquivo
│   ├── STATUS.md                  # Estado atual do projeto
│   ├── CHANGELOG.md               # Histórico de versões
│   ├── IDEAS.md                   # Ideias capturadas e sugestões
│   ├── DECISIONS.md               # Decisões arquiteturais registradas
│   ├── ROADMAP.md                 # Plano de fases de médio/longo prazo
│   ├── GLOSSARY.md                # Termos próprios do projeto
│   ├── HISTORY.md                 # Conhecimento consolidado de fases antigas
│   ├── LOG-TEMPLATE.md            # Formato do log do dia
│   ├── SPEC.md                    # Modelo de spec de feature (sob demanda)
│   └── workorders/                # WOs (AAMMDD-woNNNN-desc.md) + _TEMPLATE.md
├── .claude/                       # Claude Code: settings.json + skills/ (apply-wo, wrap, sondar)
├── CLAUDE.md                      # Guia raiz do Claude Code
├── INSTRUCOES-DO-PROJETO.md       # Fonte das Instruções do painel do Projeto
├── package.json
├── vite.config.ts
└── tsconfig.json
```

---

## Convenções de Código

- **Comentários:** sempre em português
- **Nomenclatura:** `camelCase` para funções e variáveis, `PascalCase` para classes e tipos, `SCREAMING_SNAKE_CASE` para constantes
- **Commits:** em português, formato conventional commits (`feat:`, `fix:`, `docs:`, `refactor:`)
- **Docstrings:** toda função pública deve ter JSDoc completo (`@param`, `@returns`, `@throws` quando aplicável)
- **Lógica não-óbvia:** sempre comentada com o "porquê", não apenas o "o quê"
- **Tipos:** preferir tipos explícitos a `any`; usar `unknown` quando o tipo é realmente desconhecido
- **Arquivos:** um módulo por arquivo, máximo ~300 linhas — extrair se ultrapassar

---

## Dependências Principais

> Trecho real de `package.json` após `npm install` em 2026-07-24. `oxlint` foi removido
> (era o default do scaffold) e substituído pelo bloco ESLint+Prettier já documentado.
> ESLint fixado em `^9.0.0`, não `^10.0.0` — ver DEC-011.
> `lucide-react` entrou em 2026-11-23 (wo0025) com versão EXATA, sem `^` (DEC-025): ícones mudam de desenho entre
> versões e a barra não deve mudar sozinha num `npm install`.

```json
{
  "dependencies": {
    "react": "^19.2.7",
    "react-dom": "^19.2.7",
    "fabric": "^6.9.1",
    "zustand": "^4.5.7",
    "immer": "^10.2.0",
    "opentype.js": "^1.3.4",
    "pdf-lib": "^1.17.1",
    "jszip": "^3.10.1",
    "papaparse": "^5.5.4",
    "html2canvas": "^1.4.1",
    "lucide-react": "1.77.0"
  },
  "devDependencies": {
    "typescript": "~6.0.2",
    "vite": "^8.1.1",
    "@vitejs/plugin-react": "^6.0.3",
    "eslint": "^9.0.0",
    "@eslint/js": "^9.0.0",
    "prettier": "^3.2.0",
    "typescript-eslint": "^8.0.0",
    "eslint-plugin-react-hooks": "^5.0.0",
    "eslint-plugin-react-refresh": "^0.4.0",
    "eslint-config-prettier": "^9.1.0",
    "globals": "^15.0.0"
  }
}
```

**Testes (desde a wo0001, DEC-013):** Vitest, rodado por `npm test` (`vitest run`), **sem arquivo de
configuração** — ambiente Node padrão. Arquivo de teste `*.test.ts` ao lado do módulo testado,
importando `describe`/`it`/`expect` de `vitest` explicitamente (sem globals). Como os testes ficam em
`src/`, o `npm run build` (`tsc -b`) também os checa por tipo. O fixture padrão é o exemplo de
`src/template/__examples__/` — um `.editx` válido de ponta a ponta. Cada teste começa por um código (`O8`, `AA3`): o
prefixo é do grupo e não se repete entre módulos; as letras simples acabaram, os grupos novos seguem `AB`, `AC`…

---

## Como o Motor de Overflow de Texto Funciona (CRÍTICO)

> Mecanismo central do sistema — se mal-entendido, gera bug de layout silencioso
> (frame que não cresce, texto cortado sem aviso, fonte minúscula).

O `FrameText.ts` não usa o overflow nativo de nenhuma lib de canvas — é motor próprio
(ver DEC-006). O fluxo, para cada frame de texto a cada renderização (edição no canvas
ou item de um lote):

1. **Medir** — o texto é renderizado em um canvas offscreen para obter largura por linha
   (`ctx.measureText`) e altura por linha via `opentype.js` (ascender + descender da fonte
   real, não `measureText().actualBoundingBoxAscent` — ver armadilha abaixo).
2. **Quebrar linha** — o texto é dividido em linhas respeitando a largura disponível do
   frame (ou largura "infinita" se o modo for `grow-horizontal`).
3. **Decidir overflow** — comparando a altura/largura total calculada contra as dimensões
   atuais do frame, o modo configurado decide o resultado:
   - `grow-vertical` / `grow-horizontal` → o frame é redimensionado para caber o texto,
     crescendo a partir do `anchor` configurado (ex.: `top-left` cresce para baixo).
   - `fixed-shrink` → o frame NÃO muda de tamanho; o `fontSize` é reduzido em passos até
     o texto caber ou até `minFontSize` ser atingido (o que vier primeiro).
   - `fixed-clip` → o frame não muda; o texto que ultrapassa a borda é simplesmente
     cortado (sem reticências, sem redução de fonte).
4. **Aplicar** — o frame é re-renderizado no Fabric.js com as dimensões/fonte finais.

**Exemplo mínimo (pseudocódigo):**
```typescript
const metrics = measureText(content, style, opentypeFont);
const layout = applyOverflow(frame.overflow.mode, metrics, frame.transform, frame.overflow);
// layout.width, layout.height, layout.fontSize já resolvidos → aplica no Fabric.js
```

Em geração de lote (500+ itens), esse cálculo roda uma vez por frame de texto por linha
do CSV — é por isso que o `BatchGenerator.ts` roda em Web Worker (ver DEC-007): sem isso,
a UI trava durante o cálculo de centenas de layouts em sequência.

---

## Arquitetura — Pontos-Chave

> Uma linha por decisão estrutural. O raciocínio completo (alternativas, trade-offs,
> riscos) vive em DECISIONS.md — não duplicado aqui.

- Formato de template é JSON próprio com extensão `.editx` — ver DEC-001.
- Imagens são referenciadas por caminho relativo, não embutidas por padrão — ver DEC-002.
- Projeto = pasta (o `.editx` e as imagens); todo arquivo do projeto é lido por um `ProjectFiles` («bytes por caminho»), e quem desenha não sabe de onde os bytes vêm — ver DEC-019.
- O documento aberto vive nos stores criados por `createEditorStores` (`zustand/vanilla` + Immer); toda mudança do template gera patches e entra no histórico; página e seleção não — ver DEC-021.
- Seleção = uma alça transparente por frame selecionável, dentro do `CanvasEngine`; o conteúdo nunca é interativo; o gesto (clique, Shift+clique, retângulo) decide a seleção, que mora no `selectionStore`; vários frames viram uma `ActiveSelection` que só move; cada gesto ou ação (alinhar, distribuir, empurrar) vira UM `setFrameTransforms` — ver DEC-023 e DEC-024.
- Interface: barra fixa no topo e painéis nos lados, numa grade do `App`; CSS Modules com cores e tamanhos em variáveis `--ui-*` do `index.css`; ícones do `lucide-react`; textos em pt-BR em `ui/uiText.ts`; o que cada botão faz e quando está ligado é puro (`ui/toolbarState.ts`), e o componente só desenha — ver DEC-025.
- PropertiesPanel: edita UM frame (com vários, só a contagem); grava ao confirmar o campo, uma entrada de desfazer por confirmação; o estilo de texto se escolhe ali e se edita com o painel em modo «estilo», que esconde os campos do frame (é compartilhado: DEC-014, DEC-034); o que mostrar e como gravar é puro (`ui/propertiesState.ts`, `ui/frameProps.ts`); os campos de cada tipo gravam pela ação genérica `setFrameProps`, que valida o frame pelo validador do `.editx` — ver DEC-026.
- LayersList: os frames da página mostrada, o da frente em cima, com nome derivado (o formato não tem nome); travado e escondido aparecem e não se selecionam; reordenar renumera os `zIndex` da página numa entrada (`setFramesProps`); o que mostrar e o que cada gesto faz é puro (`ui/layersState.ts`) — ver DEC-028.
- Lote: a organização (`BatchGenerator.ts`) é pura e roda na thread da tela; o Web Worker só desenha uma página por vez; o destino é uma pasta nova em `gerados/`, ou um ZIP sem pasta que grave — ver DEC-032.
- Exportar: os desenhos são os mesmos do canvas (`prepare…Drawings`), pintados por um pintor próprio sem Fabric, na resolução do documento e sem sangria; o que é ajuda de edição nunca sai — ver DEC-032.
- CSV: mora na pasta do projeto; o `.editx` guarda o nome (`csvMapping.sourceFile`) e a ligação das colunas, nunca os dados; o canvas recebe o template preenchido por `renderRow`, e só ele; as colunas se ligam pelo nome só quando há um candidato — ver DEC-031.
- Salvar: um store por editor aberto (`store/saveStore.ts`); «não salvo» compara o conteúdo com o último salvo; na pasta grava, sem pasta que grave baixa; arquivo mudado fora do editor pede decisão — ver DEC-030.
- Fabric.js é o motor de canvas (não Konva.js) — ver DEC-003.
- Zustand + Immer para todo o estado global (não Redux/Context) — ver DEC-004.
- Tauri para desktop na Fase 2 (não Electron) — ver DEC-005.
- Motor de overflow de texto é 100% implementação própria — ver DEC-006.
- O desenho do lote roda em Web Worker (`export/render.worker.ts`) — ver DEC-007 e DEC-032.
- `pdf-lib` para toda geração de PDF (não jsPDF) — ver DEC-008.
- `TemplateSchema.ts` é a fonte única de tipos; nenhum módulo define tipos de frame próprios — ver DEC-009.
- Versões de dependências seguem o que o npm serve no momento da instalação, não datas fixas documentadas; ESLint+Prettier são o padrão de lint/format do projeto (ESLint fixo em 9.x, não 10.x), não o default do scaffold — ver DEC-011.

---

## Tipos de Documentos Suportados

| Tipo | `type` no .editx | Características especiais |
|---|---|---|
| Catálogo de produtos | `catalog` | Multipáginas, índice automático, página de capa + página de produto repetida |
| Cartaz de oferta | `poster` | Página única, formatos livres |
| Story digital | `story` | 1080×1920px, proporção 9:16 |
| Menu digital | `menu-digital` | Proporções de tela, sem sangria |
| Menu imprimível | `menu-print` | Com sangria, marcas de corte |
| Menu C-fold | `cfold` | 3 painéis, dobra em C — guias de dobra obrigatórios |
| Menu Z-fold | `zfold` | 3 painéis, dobra em Z — guias de dobra obrigatórios |
| Menu PDF com índice | `menu-pdf` | Multipáginas, links internos de índice |
| Cardápio imprimível | `cardapio` | Grade de itens, categorias, preços |
| Cartão de produto | `card` | Formato compacto, frente/verso opcional |

---

## Modos de Overflow de Texto (FrameText)

| Modo | Comportamento | Anchor relevante |
|---|---|---|
| `grow-vertical` | Frame cresce para baixo/cima conforme o texto | `top-left`, `top-center`, `top-right`, `bottom-*` |
| `grow-horizontal` | Frame cresce para esquerda/direita | `*-left`, `*-center`, `*-right` |
| `fixed-shrink` | Frame não cresce; fonte diminui até `minFontSize` | N/A |
| `fixed-clip` | Frame não cresce; texto é cortado na borda | N/A |

---

## O que NÃO fazer — Armadilhas Conhecidas

- **Não implementar o motor de canvas antes do TemplateSchema.ts estar completo.** A tipagem do schema é a fonte da verdade. Canvas que não respeita os tipos vai exigir reescrita.
- **Não usar `any` em TemplateSchema.ts.** Cada campo deve ser tipado explicitamente — esse arquivo é o contrato entre todos os módulos.
- **Não desenhar o lote no thread principal.** Codificar um A4 a 300 dpi trava a tela por mais de 100 ms por arquivo (medido); quem desenha é o `render.worker.ts`. A exceção é a página com SVG, que o Worker não abre.
- **Não embutir imagens em base64 no `.editx` por padrão.** O arquivo fica imenso e não é versionável. Referências por caminho relativo são o padrão; base64 é opção de "empacotar".
- **No navegador, abrir um arquivo NÃO dá acesso à pasta dele** — por isso o projeto é uma PASTA escolhida pelo usuário
  (DEC-019). `showDirectoryPicker` só existe no Chrome/Edge (Firefox: posição negativa; Safari: se opõe); no
  Firefox/Safari a pasta vem por `<input webkitdirectory>`, só leitura e sem persistência. Pesquisado em 2026-11-17
  (`meta/analises/261117-ANALISE-leitura-de-imagens-por-caminho.md`). Não leia imagem por `fetch` de caminho do
  usuário: o `UrlProjectFiles` serve só o exemplo de `public/exemplo/`.
- **O TypeScript do projeto (`lib: DOM`) não tem `showDirectoryPicker`, `queryPermission`/`requestPermission` nem a
  iteração `values()` da pasta** — os tipos mínimos estão declarados em `project/ProjectFolder.ts` e
  `project/browserFolders.ts`; não troque por `any`. O pedido de permissão da pasta recente só aparece com a ativação
  de um clique, que vale poucos segundos: entre o clique em «Reabrir» e o `requestPermission()` só cabe a leitura do
  IndexedDB — não ponha espera longa nem diálogo no meio (DEC-030).
- **O que está digitado num campo só entra no documento no `blur`** — por isso salvar e fechar a aba chamam antes o
  `commitFocusedField` (`ui/EditorShortcuts.ts`). Ação nova que leia o documento inteiro (exportar, gerar lote) faz o
  mesmo, senão sai sem a última digitação. E «não salvo» não sai do histórico: use `isDirty` (DEC-030).
- **CSV se lê pelo `decodeCsv` + `parseCsv`** (`csv/CsvParser.ts`), nunca por `blob.text()` nem pelo PapaParse direto: o
  Excel em português salva em Windows-1252 com `;`, e a detecção do PapaParse erra o separador. `csvMapping.delimiter` e
  `encoding` não mandam na leitura (o delimitador só desempata). Os dados se leem por `currentCsv(template, estado)`, não
  por `loaded`: depois de um desfazer, `loaded` pode ser de outro arquivo (DEC-031).
- **O template que o `CanvasView` recebe pode ser o PREENCHIDO** (`previewTemplate`, `ui/Editor.tsx`): frame de dados chega
  lá como fixo, com o valor da linha. Dele só se usa id, `transform`, `lock` e `visible`; nunca o grave no documento — o
  valor do CSV viraria texto fixo no `.editx`. Quem muda o documento lê do `documentStore`.
- **Há DOIS pintores dos mesmos desenhos:** o Fabric na tela (`canvas/FrameObjects.ts`, `CanvasEngine.ts`) e o
  `export/PagePainter.ts` no arquivo (DEC-032). Desenho novo, ou propriedade nova num desenho, entra nos DOIS, e a ordem de
  empilhamento é a mesma. Depois de mexer, compare por pixel (como: CEREBRO, «Técnicas específicas»); diferença só de
  borda é normal.
- **Preço do CSV se lê com `parsePrice`** (`csv/CellFormat.ts`), que aceita milhar e `R$`; o `parseDecimal` dos campos do
  painel recusa milhar de propósito. Não troque um pelo outro.
- **Mudança que passa por várias partes do template usa `updateTemplate`** (`documentStore`), que valida o resultado
  inteiro; a receita altera o rascunho no lugar e campo por campo — reatribuir uma lista igual vira entrada de desfazer.
- **Caminho de imagem passa SEMPRE por `normalizeProjectPath`** (`src/project/ProjectPath.ts`): `./` some, `\` vira
  `/`, e `..` que sai da pasta do projeto vira `null` — um handle de pasta não sobe para a pasta-mãe, e o validador
  recusa o caso (DEC-019). `src` e `fallback` são relativos ao `.editx`; o valor da coluna de imagem do CSV, a
  `imageBasePath`.
- **Nome de arquivo pode vir com a caixa trocada** (`Coca.JPG` × `coca.jpg`): o Windows não distingue, o handle de
  pasta e o mapa de arquivos distinguem. As duas `ProjectFolder` procuram sem diferenciar caixa quando o nome exato falta
  — na do Chrome isso lista a pasta a cada nome que falta: no lote, liste uma vez só. O aviso é do `ImageResolver.ts` (F3).
- **Não inicializar o Tauri (src-tauri/) antes da Fase 2.** A pasta existe na estrutura de referência mas não deve ser criada no boilerplate inicial — adiciona complexidade desnecessária.
- **Não usar Konva.js** — foi avaliado e descartado em favor do Fabric.js (ver DECISIONS.md DEC-003).
- **Fabric.js v6 quebrou a API de serialização do v5.** Se encontrar tutoriais usando `toJSON()` com estrutura de v5, não seguir cegamente — verificar a documentação da v6.
- **Evitar gradients radiais e multi-stop em SVG de preview** — causam artefatos na exportação PNG via html2canvas.
- **`ctx.measureText()` não retorna altura real da linha.** Só retorna `width`. Para altura, usar `opentype.js` (ascender + descender da fonte real) — não depender de `actualBoundingBoxAscent` isoladamente (ver DEC-006).
- **`OffscreenCanvas` tem suporte limitado no Safari.** Exportar e gerar o lote dependem dele: num Safari antigo, os dois avisam que não deu. Não medido (ver DEC-007).
- **O que o Worker importa não pode tocar no DOM** (`document`, `window`, `Image`): o `render.worker.ts` puxa `PageExporter`,
  `FrameText`, `FrameImage` e `FrameShape`. Um uso desses no topo de um deles só quebra na geração do lote, e o
  desenvolvimento e a produção empacotam o Worker de jeitos diferentes: confira os dois (DEC-032).
- **Não confiar cegamente na tabela de versões deste documento.** Ela reflete o estado em que foi escrita; o npm segue evoluindo (React 19/Vite 8/TS 6 já divergem do que foi documentado em maio — ver DEC-011). Antes de instalar ou depender de uma versão específica, rode `npm list` / confira o `package.json` real em vez de copiar o número daqui.
- **`npm audit` vai sempre mostrar vulnerabilidades mesmo num projeto saudável** (11 no sandbox de 2026-07-24; 6 — 5 altas, 1 crítica — no `npm install` da máquina do dono em 2026-09-03 [relatado pelo dono]). A maior cadeia é `fabric` → `canvas`/`jsdom` (optionalDependencies, só para renderização server-side em Node) → `@mapbox/node-pre-gyp` → `tar` vulnerável. Nosso app é 100% client-side e nunca executa esse caminho — ver DEC-011. Não tentar "corrigir" com `npm audit fix --force` (forçaria fabric v7, breaking change não avaliado).
- **`eslint@^10.0.0` resolveria a vulnerabilidade do `minimatch`, mas quebra a instalação.** `eslint-plugin-react-hooks@5.2.0` trava o peer dependency em `eslint <= ^9.0.0` — confirmado por tentativa real, não suposição. Manter ESLint em `^9.0.0` até esse plugin liberar suporte à v10 (ver DEC-011).
- **`npx eslint --version` mostrando a versão nova NÃO prova que o upgrade é seguro.** Só confirma o binário instalado naquele momento — o teste real é instalar mais alguma coisa (ou reinstalar do zero) e ver se os peer dependencies resolvem sem conflito. Isso pegou a gente de surpresa uma vez (ver DEC-011).
- **O `.gitignore` que o `create-vite` gera por padrão ignora a pasta `logs/` inteira.** Neste projeto `logs/` é versionada de propósito (log do dia). Se o boilerplate for regenerado do zero, lembrar de remover essa linha — ver DEC-011.
- **Fabric 6 recusa reinicializar um `<canvas>` que ainda carrega `data-fabric`.** Lança «Trying to initialize a
  canvas that has already been initialized» (`StaticCanvasDOMManager.createLowerCanvas`, fabric 6.9.1). Com o
  StrictMode do React (monta, desmonta, monta) e o `dispose()` ASSÍNCRONO, reaproveitar o mesmo elemento quebra:
  o `CanvasView.tsx` cria um `<canvas>` NOVO a cada montagem. Não troque por `useRef` num `<canvas>` do JSX.
- **`canvas.dispose()` do Fabric 6 devolve `Promise<boolean>`;** o `destroy()` síncrono é marcado como inseguro
  na própria tipagem. Use sempre `dispose()`; em cleanup de efeito React, sem `await`, com `.catch`.
- **O `dispose()` do Fabric devolve o `<canvas>` original ao DOM NA HORA e só resolve DEPOIS do próximo quadro.**
  `StaticCanvas.dispose` chama `cleanupDOM` (troca o `div.canvas-container` pelo `<canvas>` original) de forma
  síncrona; a promessa espera a renderização pendente. No StrictMode, quando ela resolve a montagem seguinte JÁ
  inseriu o canvas dela no mesmo `<div>`: limpeza que remove «o que não existia antes da montagem» apaga a
  montagem viva e deixa a página em branco, sem erro no console (FIX-001, medido no navegador em 2026-11-12).
  Na limpeza, remova **só o próprio `<canvas>`** daquela montagem. Em aba oculta o quadro não chega e a
  promessa fica pendente — não use aba oculta para conferir a limpeza.
- **`new Path(contorno)` do Fabric 6 se posiciona SOZINHO pela caixa do contorno** (`Path.setBoundingBox` →
  `setPositionByOrigin(pathOffset, CENTER, CENTER)`, fabric 6.9.1). Contorno gerado já em coordenadas da página
  fica onde foi calculado; passar `left`/`top` desloca o desenho da linha de base. Não passe `left`/`top` a um
  `Path` de texto (DEC-018).
- **O traço do Fabric (e do SVG) é CENTRADO na borda — e neste projeto o traço da forma fica por DENTRO do frame**
  (DEC-020). O `shapePath` (`FrameShape.ts`) recua o contorno meia espessura de cada lado antes de o Fabric pintar,
  então a borda externa do traço coincide com o frame, como no PDF da F4 terá de coincidir. Não passe ao Fabric o
  retângulo do frame com `strokeWidth` esperando que ele caiba: metade do traço sai do frame. Linha é exceção: o traço
  fica centrado nela (linha não tem «dentro»).
- **Polígono e SVG customizado ainda NÃO são desenhados** — saem como o retângulo vermelho de erro (DEC-020). Polígono
  não tem pontos no formato (`ShapeFrame` só tem `shape: 'polygon'`); `customSvg` só pode ser desenhado DEPOIS da
  sanitização (item do backlog; o JSDoc de `customSvg` promete). Não ligue um sem o outro.
- **Toda mudança do template passa pelo `edit` do `documentStore`** (DEC-021) — é ele que chama `produceWithPatches`
  e grava o histórico. Ação nova que faz `set({ template })` direto fica fora do desfazer, sem erro nenhum. E dentro
  da receita, **atribua campo por campo** (`Object.assign(frame.transform, novo)`), não um objeto novo
  (`frame.transform = { ...novo }`): para o Immer, objeto novo é mudança mesmo com os mesmos valores, e um clique
  sem movimento viraria uma entrada de desfazer vazia.
- **O template dos stores é congelado pelo Immer depois da primeira mudança** — não mute objeto que veio do store
  (nem em teste: `structuredClone` antes). `createEditorStores` guarda uma CÓPIA do template recebido, então o
  exemplo importado não é congelado nem alterado.
- **Remover o objeto ATIVO do Fabric limpa a seleção** (`selection:cleared`, fabric 6.9.1, `Canvas._onObjectRemoved`)
  — e o `relayer` e o `showPage` removem e readicionam o conteúdo a cada redesenho. Por isso as alças ficam FORA do
  `relayer` e o `SelectionManager.setFrames` as atualiza no lugar por `frameId`; para reordenar, `bringObjectToFront`
  (não dispara o evento). Não ponha a alça numa lista que é removida e readicionada (DEC-023).
- **Quem decide a seleção é o clique (`mouse:down`), não os eventos `selection:*` do Fabric** — eles também disparam
  com `setActiveObject`/`discardActiveObject` e ao remover a alça ativa; repassá-los ao `selectionStore` faria o
  redesenho apagar a seleção do documento. O caminho é um só: clique → `selectionStore` → `setSelected` (DEC-023).
- **No texto que cresce, a caixa desenhada NÃO é a do `transform`** (`TextDrawing.frame` vem depois do grow e da
  âncora). O arraste converte a DIFERENÇA da caixa e soma ao `transform` (`transformFromHandle`); converter a posição
  da alça faria o título com âncora no meio saltar ao soltar (DEC-023).
- **Dentro de uma `ActiveSelection`, `left`/`top` da alça são RELATIVOS ao grupo** (`_enterGroup` aplica a inversa da
  matriz do grupo, fabric 6.9.1). Tudo o que põe uma alça no mundo (`setFrames`, `updateBases`, `resetFrames`) passa
  por `withGroupReleased`, que desfaz o grupo, reposiciona e o remonta pelos mesmos ids; o canto de um membro no mundo
  é `getCoords()[0]`. Não chame `place` com o grupo ativo (DEC-024).
- **Alinhar, distribuir e empurrar usam a caixa DESENHADA** (a das alças, `CanvasEngine.frameBoxes`), não a do
  `transform`, e convertem pela diferença (`transformFromHandle`) — a mesma regra do arraste para o texto que cresce.
  Sem canvas (teste em Node), as ações caem na caixa do `transform` (DEC-024).
- **As caixas do canvas ficam UM redesenho atrás do documento** — `frameBoxes` lê as alças, que só se atualizam quando o
  React redesenha. Duas ações de alinhar/distribuir seguidas na mesma tarefa erram a segunda (medido na conferência da
  wo0023: centralizar o preço logo depois de alinhá-lo à direita deu x 145 em vez de 55; com 100 ms entre as duas, 55).
  As setas não sofrem (trabalham por diferença). Pendência no STATUS: corrigir antes de um botão da Toolbar chamar duas
  ações no mesmo clique. A Toolbar (wo0025) respeita isso: cada `ToolbarCommand` faz UMA chamada (`runCommand`,
  teste W6) — botão novo que precise de duas ações espera a correção.
- **Controle de formulário focado segura o teclado do editor** — `isTypingTarget` (`EditorShortcuts.ts`) ignora
  `<input>`, `<textarea>`, `<select>` e `contenteditable`, de propósito (digitar não pode empurrar frame). Efeito: com o
  `<select>` de página focado, as setas trocam de página e o Ctrl+Z não chega ao editor. O seletor faz `blur()` depois
  de trocar (DEC-025). Controle novo (os campos do PropertiesPanel) segue a mesma regra: solta o foco ao confirmar —
  o `NumberField` faz isso (Enter confirma e solta, Esc cancela e solta; wo0027).
- **Número digitado em pt-BR: nada de `Number` nem `parseFloat`** — `Number('12,5')` dá `NaN` e `parseFloat('12,5')`
  dá 12 sem aviso (medido em 2026-11-30). Todo campo de número passa por `parseDecimal` (`ui/decimalText.ts`), que
  aceita vírgula ou ponto e recusa o resto; o valor mostrado sai de `formatDecimal` (vírgula, até 2 casas).
- **Campo do painel grava também ao ser DESMONTADO** — o Fabric não cancela o `mousedown` (fabric 6.9.1,
  `_onMouseDown`), então clicar no canvas tira o foco do campo; mas a seleção muda NO `mousedown`, e o React pode
  esvaziar o painel antes do `blur` (clicar no vazio). O `NumberField` guarda o rascunho e a função de gravar em refs,
  presas ao frame de QUANDO ganhou o foco, e grava no `blur` ou na desmontagem, o que vier primeiro. Campo novo: o
  mesmo, e a chave do campo é o nome dele, não o frame (trocar de frame mantém o mesmo `<input>`).
- **`setFrameProps` valida o frame inteiro e compara por CONTEÚDO** (wo0029). Antes de gravar, o frame resultante passa
  pelo `validateFrame` (as regras do `.editx`): valor que o validador recusa LANÇA e nada muda — por isso a tela grava
  por `commitProp` (`ui/frameProps.ts`), que confere antes e recusa em silêncio. Campo igual ao atual (mesmo objeto
  novo com os mesmos valores) não conta, e nada entra no histórico. Não muda `id`, `type`, `role` (trocar de papel muda a
  forma do frame) nem `transform` (`setFrameTransform`); valor `undefined` APAGA o campo opcional.
- **Campo do painel só grava se o texto MUDOU desde o foco** (`ui/draftText.ts`, wo0029). Antes, focar e sair arredondava
  um valor de 3+ casas e criava uma entrada de desfazer (medido na conferência da wo0027). Campo novo usa o `useDraft`,
  que traz as duas regras: só grava se mudou, e grava também ao ser desmontado.
- **Seletor de cor: o `onChange` do React dispara a cada passo do arraste** (é o evento `input`). Gravar ali encheria o
  histórico e o documento de cores pela metade; o `ColorField` acompanha no rascunho e grava no `change` NATIVO (ao
  fechar o seletor), ligado por `addEventListener` — e na desmontagem, se o painel esvaziar com ele aberto.
- **Trocar o modo de ajuste do texto não mexe no `transform`** (wo0029): a caixa guardada vira a do modo novo — ao sair
  de um modo que cresce, a caixa pode ficar menor que o texto (o campo do eixo liga e mostra o valor guardado). Ir para
  `fixed-shrink` sem `minFontSize` grava 6 pt (`DEFAULT_MIN_FONT_SIZE`), porque o validador o exige; sair do
  `fixed-shrink` guarda o valor. A âncora (`overflow.anchor`) não está no painel.
- **Raio e espessura do traço são em mm SEMPRE** (JSDoc de `borderRadius` e `ShapeStroke.width`), não na unidade do
  documento — o painel mostra «mm» neles mesmo num documento em cm ou px.
- **A ordem dos frames vem do `drawOrder`, e o `zIndex` aceita empate** (DEC-028): `zIndex`, depois o tipo (forma <
  imagem < texto), depois a ordem na página — a mesma no desenho, no clique e no LayersList. Reordenar na lista
  renumera a página inteira (0 no fundo) na mesma entrada, então o `.editx` muda em frames que ninguém tocou; o desenho
  deles não muda. Não ordene frames por `zIndex` sozinho: use `drawOrder`.
- **O painel mostra o `transform`, não a caixa desenhada** — no texto que cresce com âncora que não é `top-left`, o
  desenho fica deslocado do `transform` (armadilha acima); X e Y no painel são os do documento. Alinhar usa a caixa
  desenhada; o painel, não. Se um dia o painel mostrar a caixa desenhada, a conversão é a de `transformFromHandle`.
- **O retina do Fabric 6 trunca o buffer e ignora DPR abaixo de 1** — e por isso está DESLIGADO aqui (FIX-002).
  `setCanvasDimensions` grava `width × retina` como atributo (`toString()`), e o atributo de largura do `<canvas>`
  é inteiro: 1919,99995 vira 1919 numa tela de 1920 px; e `getDevicePixelRatio()` devolve `Math.max(dpr, 1)`, então
  no zoom 90% o buffer fica MAIOR que a tela. Buffer de tamanho diferente da tela = o navegador reamostra o canvas
  inteiro e tudo borra (fabric 6.9.1, lido em 2026-11-16). O `CanvasEngine` dá ao buffer os px do DISPOSITIVO
  (`devicePixelContentBoxSize` do `ResizeObserver`, ou `css × dpr` arredondado) e ao CSS `100%` do contêiner; as
  coordenadas do canvas viram px do dispositivo e o zoom de enquadramento as inclui. **Não religue `enableRetinaScaling`.**
- **`ResizeObserver` com `box: 'device-pixel-content-box'` NÃO dispara quando o zoom do navegador muda** — e
  `100%` no CSS do canvas, não px (FIX-002, regressão da wo0009). Cada observação só dispara quando a SUA caixa
  muda; no zoom, a janela continua com os mesmos pixels físicos e só o tamanho CSS muda. Medido em 2026-11-17 no
  navegador embutido (zoom de CSS no `<html>`, 110% → 125%): 0 disparos da caixa em px do dispositivo, 1 da caixa de
  conteúdo — e a entrada da caixa de conteúdo já traz `devicePixelContentBoxSize` certo. O inverso vale ao trocar de
  monitor (só o DPR muda). Por isso o `CanvasView` usa DOIS observadores com o mesmo callback. E o estilo do canvas é
  `100%`: com px fixos ele fica velho se um evento faltar (e o CSSOM ainda arredonda a 6 algarismos —
  `1163.625` virou `1163.62px`, medido).
- **Com o buffer em px do dispositivo, tamanho que não escala com o zoom do viewport é em px da TELA.** Traço e
  tracejado de objeto escalam com o viewport (o `strokeUniform` só compensa a escala do OBJETO — fabric 6.9.1,
  `_renderStroke`), então a guia de sangria fica igual. Mas controles de seleção (`cornerSize`, `padding`,
  `borderScaleFactor`) são desenhados em unidades do canvas: o `SelectionManager.setPixelRatio` os multiplica pelo
  `pixelRatio` (o `resize` do engine chama) — controle novo segue a mesma regra, senão encolhe em telas HiDPI. O
  ponteiro já sai certo (o Fabric divide o tamanho do buffer pelo tamanho na tela).
- **O `opentype.js` 1.3.4 não lê WOFF2 e não trata fonte variável.** O README declara WOFF/OTF/TTF; `grep -i woff2`
  no `dist/` = 0 (medido em 2026-11-12). Fonte nova entra como `.ttf`/`.otf` ESTÁTICO, um arquivo por peso — nada de
  `[wght].ttf` nem do CSS do Google Fonts (que serve WOFF2). Ver DEC-017.
- **Aumentar o `fontSize` de um estilo pode não mudar nada na página:** num frame `fixed-shrink` a caixa manda. No A4 do projeto
  novo, o preço de 72 ou 144 pt sai a 59 (medido em 2026-12-26). O tamanho usado de verdade é o do `layoutText`, não o do estilo.
- **`decoration` (sublinhado, riscado) está no formato e no validador, e nenhum módulo de texto o desenha;** `align: 'justify'`
  sai à esquerda (DEC-017). Não ofereça os três na tela antes de o motor os desenhar.
- **Caixa de texto de tamanho FIXO não se dimensiona por `fontSize × lineHeight`.** A linha desenhada conta também a altura
  da fonte (1,22 na Montserrat, `TextLayout.ts`): uma caixa justa por essa conta faz o `fixed-shrink` diminuir a letra
  de um texto que caberia. O `FrameFactory.ts` dá 50% de folga, e o teste AP12 confere com a fonte real.
- **O projeto novo depende do NOME de dois estilos e da ordem deles** (`NewProject.ts`, DEC-033): o texto novo usa o primeiro do
  mapa, e a coluna de moeda usa o que se chama «preço». Reordenar ou renomear muda como os frames nascem, sem erro.
- **A ordem de `textStyles` tem significado, e o JavaScript a quebra com nome só de dígitos:** `{título, 10}` vira `{10, título}`,
  também no `JSON.parse`. Por isso `styleNameProblem` recusa esses nomes, e renomear refaz o mapa inteiro (`StyleEdits.ts`).
- **No painel do estilo, os campos gravam no nome de AGORA (uma ref), não no de quando ganharam o foco** — o contrário dos campos
  do frame: sair de «Nome» com Tab foca o seguinte antes de a tela redesenhar, e ele gravaria no nome velho. A `key` do painel é
  o número da abertura, para renomear não o desmontar.
- **O formato é da COLUNA (`csvMapping.columns[].format`), não do frame:** grava-se por `commitColumnFormat`, não pelo
  `commitProp`, e muda todos os frames ligados a ela.
- **`imageBasePath` não se escolhe na tela:** `createProject` a adivinha pela subpasta com mais imagens. Foto que não aparece
  num projeto novo: olhe esse campo primeiro.
- **Janela por cima do editor é `<dialog>` com `showModal`.** Os atalhos ouvem a `window`, e o `EditorShortcuts.ts` os ignora
  enquanto houver `dialog[open]`; uma janela feita com `<div>` deixaria o Delete apagar a seleção atrás dela. Desligar o
  botão focado joga o foco para o `body`: por isso a guarda é na janela inteira, não no alvo da tecla (medido em 2026-12-26).
- **Desde a v0.1.0 há `.editx` de usuário salvo:** mudança que recuse ou altere o sentido de um arquivo antigo (campo novo
  obrigatório, campo renomeado, valor que some) pede versão nova do formato e migração (DEC-009); não existe módulo de
  migração ainda. Campo novo opcional pode entrar.
- **Campo novo em `TemplateSchema.ts`/`frame.types.ts` exige o `TemplateValidator.ts` junto.** O
  validador é escrito à mão e ESTRITO (DEC-013): chave que ele não conhece vira erro `unknown-field`, então
  um `.editx` com o campo novo seria REJEITADO até o validador aprender. Mesma regra para valor novo numa
  união de literais (`DocumentType`, `OverflowMode`…). O teste de ida-e-volta do exemplo só pega o
  descompasso se o exemplo usar o campo — ponha-o lá.

---

## 📁 Arquivos Críticos (não mexer sem contexto)

| Arquivo | Por que é crítico |
|---|---|
| `src/types/template.types.ts` | Fachada de re-export — o contrato que todo o resto do app importa. Mudança de tipo quebra serialização de arquivos existentes |
| `src/template/TemplateSchema.ts` + `src/types/frame.types.ts` | Fonte real dos tipos (DEC-009). `template.types.ts` só reexporta daqui |
| `src/template/TemplateSerializer.ts` + `src/template/TemplateValidator.ts` | Qualquer bug corrompe ou rejeita arquivos `.editx` de usuários. Mudança só com `npm test` verde e teste novo para a regra mexida |
| `src/canvas/FrameText.ts` + `src/text/TextLayout.ts` | Motor de overflow próprio (DEC-006/DEC-017/DEC-018): mudança exige teste com a fonte real e conferência de tela |

---

## Contexto de Negócio / Produto

O usuário final típico é um profissional de marketing ou proprietário de negócio que:
1. Mantém uma planilha com produtos (nome, preço, foto, descrição, categoria)
2. Precisa gerar dezenas ou centenas de peças gráficas por semana (atualização de preços, promoções)
3. Quer que as peças sigam a identidade visual da marca (cores, fontes, layout)
4. Não tem habilidade técnica em Illustrator/InDesign
5. Precisa de saída em PDF para impressão ou PNG para digital (Instagram, WhatsApp)

O fluxo de uso principal é:
**Criar template** → **Importar CSV** → **Mapear colunas** → **Gerar lote** → **Baixar ZIP**

---

*Última atualização: 2026-12-29 — estilos na tela completos (DEC-034). Anterior: 2026-12-26 — projeto do zero (DEC-033). Anterior: 2026-12-25 — lote completo (DEC-032). Criação original: 2026-05-24.*
