# CHANGELOG.md — EditX

> Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/)
> Versionamento: [Semantic Versioning](https://semver.org/lang/pt-BR/)
>
> **MAJOR.MINOR.PATCH**
> - MAJOR: mudança que quebra compatibilidade com arquivos `.editx` existentes
> - MINOR: nova funcionalidade (novo tipo de frame, novo modo de exportação, etc.)
> - PATCH: correção de bug sem quebrar compatibilidade

**Mudanças nesta revisão (2026-12-26, v0.1.0):** tudo o que estava em «Unreleased» virou a versão 0.1.0; «Planejado para
v0.1.0» saiu, porque os itens dele estão em «Adicionado». A nota de 2026-11-18 saiu.

---

## [Unreleased] — Em desenvolvimento

### Adicionado
- Estilos de texto na tela, parte 1 — editar tamanho, peso, cor, alinhamento, maiúsculas, entrelinha e espaço entre letras de um estilo, no painel da direita, mudando todos os textos que o usam; aviso dos textos que não cabem na caixa fixa. `ui/StylePanel.tsx`, `ui/styleProps.ts` (puro), `canvas/TextFit.ts`. Ver DEC-034
- Estilos de texto na tela, parte 2 — criar um estilo ligado ao aberto (já aplicado aos textos selecionados), renomear e apagar com substituto. `template/StyleEdits.ts` (puro), `ui/RemoveStyle.tsx`, `ui/StyleListView.tsx`. Ver DEC-034

### Corrigido
- Texto em caixa fixa que diminui a letra levava segundos com um tamanho muito grande (4848 pt: 3 s por texto): o motor testava um tamanho por meio ponto, inclusive os que nem uma linha caberia. Agora começa do maior possível, com o mesmo resultado (`text/TextLayout.ts`)

---

## [0.1.0] — 2026-12-26

**O MVP do editor (Fase 1).** Numa pasta sem projeto, cria-se um (A4, story ou post), importa-se um CSV, inserem-se as
colunas na página e gera-se um PNG por produto, sem escrever JSON.

**Limites conhecidos:** rotação, polígono e SVG customizado não se desenham; a tela não cria estilos, páginas nem cores da
marca, e não escolhe a pasta das fotos; não há PDF. No Firefox e no Safari a pasta abre só para leitura (salvar e gerar
baixam arquivos), e a tela deles não foi conferida.

**Formato `.editx`:** `0.1.0`. Daqui em diante, mudança que recuse ou altere um arquivo já salvo pede migração (DEC-009).

### Adicionado
- Boilerplate do projeto: Vite 8 + React 19 + TypeScript 6, ESLint 9 (flat config) + Prettier
- `TemplateSchema.ts` + `frame.types.ts` + `template.types.ts` — schema completo do `.editx` tipado (documento, páginas, 3 tipos de frame, textStyles com herança, csvMapping), com exemplo de validação em `__examples__/`
- `TemplateSerializer.ts` + `TemplateValidator.ts` — salvar e abrir `.editx` com validação estrita (erros com caminho `$.…`, versão de schema explícita, nunca grava arquivo inválido); Vitest 5 configurado (`npm test`). Ver DEC-013
- `StyleRegistry.ts` — estilo de texto final resolvido pela cadeia de `basedOn` (`resolveStyle`, com cache por mapa), estilos derivados (`dependentsOf`) e edição do mapa sem quebrar a herança (`setStyle`/`removeStyle`); funções puras sobre o mapa do documento. Ver DEC-015
- `CanvasEngine.ts` + `PageGeometry.ts` + `ui/CanvasView.tsx` — a página do documento aparece no canvas (área de corte, guia de sangria, zoom para caber, reenquadra ao redimensionar); o app deixa de ser o scaffold do Vite. Ver DEC-016
- Texto no canvas — fontes Montserrat embarcadas (`public/fonts/`, `text/FontRegistry.ts`), motor de layout com os 4 modos de overflow (`text/TextLayout.ts`) e desenho como contorno das letras (`text/TextDrawing.ts`, `canvas/FrameText.ts`). Ver DEC-017 e DEC-018
- Imagem no canvas — arquivos do projeto lidos por caminho relativo ao `.editx` (`project/ProjectFiles.ts`, `project/ProjectPath.ts`), posicionamento pelos 4 `fit` e o `align` (`canvas/ImageLayout.ts`) e desenho recortado pelo frame (`canvas/FrameImage.ts`, `CanvasEngine.setImageDrawings`); o validador passa a recusar caminho com `..` que sai da pasta do projeto; o exemplo ganha a pasta `public/exemplo/`. Ver DEC-019
- Stores do editor — `createEditorStores` (`store/documentStore.ts`, `historyStore.ts`, `selectionStore.ts`, em `zustand/vanilla`): documento aberto e página ativa, desfazer/refazer por patches do Immer (toda mudança passa por um ponto único; mudança vazia não entra), seleção por ids; o host lê o documento do store. Ver DEC-021
- Forma no canvas — retângulo (com cantos arredondados), elipse e linha, preenchimento sólido ou nenhum, traço contínuo, tracejado ou pontilhado por dentro do frame (`canvas/FrameShape.ts`, `CanvasEngine.setShapeDrawings`); forma, imagem e texto empilhados pelo `zIndex`; `?page=` na URL do host de desenvolvimento. Ver DEC-020
- Seleção no canvas — clicar seleciona (Esc ou clique fora limpa), arrastar move o frame com o conteúdo, as alças redimensionam (canto proporcional, Shift solta; texto que cresce só no eixo livre); cada arraste solto é uma entrada de desfazer; Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y (`canvas/SelectionManager.ts`, `canvas/SelectionGeometry.ts`, `ui/EditorShortcuts.ts`); `fromPx` em `PageGeometry.ts` (px → unidade do documento, a 0,01); cache das imagens decodificadas (`ImageCache` em `FrameImage.ts`). Ver DEC-023
- Multi-seleção no canvas — Shift+clique, retângulo arrastado no vazio e Ctrl+A; o grupo move junto numa entrada de desfazer; setas empurram 1 mm (Shift: 10 mm) e os toques seguidos juntam numa entrada; alinhar e distribuir como ações do editor (`ui/EditorActions.ts`, `canvas/SelectionLayout.ts`), sem atalho até a Toolbar; `setFrameTransforms` e a fusão de entradas no `historyStore`. Ver DEC-024
- Toolbar — barra fixa no topo com desfazer, refazer, a página mostrada, alinhar (6) e distribuir (2); ícones do `lucide-react` (dependência nova, 1.77.0 exata); textos em pt-BR (`ui/uiText.ts`); regra de cada botão pura e testada (`ui/toolbarState.ts`); `App` em grade com as colunas dos painéis previstas; variáveis `--ui-*` no `index.css`; `index.html` em pt-BR com o título «EditX». Ver DEC-025
- PropertiesPanel, parte 1 — coluna da direita com X, Y, largura e altura do frame selecionado, digitáveis com vírgula (`ui/decimalText.ts`), gravando ao confirmar numa entrada de desfazer (Esc cancela; `ui/NumberField.tsx`); com vários frames, só a contagem; regra do painel pura e testada (`ui/propertiesState.ts`). Ver DEC-026
- PropertiesPanel, parte 2 — a seção do tipo do frame: estilo (só escolhido), texto fixo ou coluna, modo de ajuste e letra mínima; arquivo ou coluna, ajuste, alinhamento e raio da imagem; preenchimento, traço e raio da forma; cores pelo seletor, em hexadecimal ou nas amostras da marca (`ui/frameProps.ts`, `ui/PropertySections.tsx`, campos `TextField`, `ChoiceField`, `ColorField`). Ação `setFrameProps` no `documentStore`, que valida o frame (`validateFrame`) e compara por conteúdo. Ver DEC-026
- LayersList — coluna da esquerda com os frames da página, o da frente em cima, com nome derivado (sem mudar o formato); clicar seleciona (travado e escondido não), olho e cadeado no item, arrastar reordena numa entrada de desfazer (renumera os `zIndex` da página). `ui/layersState.ts` (puro), `ui/LayersList.tsx`; `setFramesProps` no `documentStore`; `drawOrder` em `SelectionGeometry`. Ver DEC-028
- Abrir projeto = pasta, parte 1 — tela de entrada com «Reabrir <última pasta>» (Chrome/Edge, pasta lembrada no IndexedDB; o clique pede a permissão), «Abrir pasta…» (`showDirectoryPicker`; no Firefox/Safari, `<input webkitdirectory>`, só leitura) e «Ver o exemplo»; vários `.editx` na raiz pedem a escolha, nenhum avisa, um inválido mostra os erros do validador e não abre. `project/ProjectFolder.ts` e `project/openProject.ts` (puros, testados com pastas falsas), `project/browserFolders.ts`, `ui/StartScreen.tsx`; o corpo do editor sai do `App.tsx` para `ui/Editor.tsx` (stores por projeto). O exemplo deixa de abrir sozinho: `?exemplo` na URL abre direto. Ver DEC-030
- Abrir projeto = pasta, parte 2 (salvar) — botão «Salvar» e Ctrl+S gravam o `.editx` na pasta (Chrome/Edge) ou o baixam (Firefox/Safari e o exemplo); nome do arquivo e «Não salvo» na Toolbar; aviso ao fechar a aba com mudança; arquivo mudado fora do editor não é sobrescrito sem perguntar (`store/saveStore.ts`, `ui/SaveNotice.tsx`, `WritableFolder` em `project/ProjectFolder.ts`). A lista de erros do `.editx` inválido deixa de repetir o caminho. Ver DEC-030
- Importar o CSV, parte 1 — seção «Dados» na coluna da esquerda: importa o `.csv` da pasta do projeto (separador e codificação descobertos sozinhos, inclusive do Excel em português), liga as colunas às do template pelo nome, pede a escolha das que faltam e acrescenta as novas; «Atualizar dados» relê o arquivo; reabrir o projeto traz os dados. Campo opcional `csvMapping.sourceFile` no `.editx` (um EditX anterior recusa o arquivo que o tem). `csv/CsvParser.ts`, `csv/ColumnMapper.ts`, `store/csvStore.ts`, `ui/DataPanel.tsx`; `updateTemplate` no `documentStore`; o exemplo ganha `produtos.csv`. Ver DEC-031
- Importar o CSV, parte 2 — a página mostra uma linha de verdade, com anterior e próxima e o número da linha no Excel; formatos de moeda, data, maiúsculas e minúsculas aplicados (preço lido em pt-BR); aviso dos valores que saem sem formato; foto pela coluna, com o `fallback` quando falta, sem diferenciar maiúsculas no nome do arquivo. `template/TemplateRenderer.ts` (`renderRow`), `csv/CellFormat.ts`. Ver DEC-031
- Lote, parte 1 — «Exportar esta página»: PNG da página mostrada, com a linha do CSV, na resolução do documento e sem sangria, nomeado pelo `outputNaming`; avisa frame que ficou de fora e foto substituída. `export/PagePainter.ts` (sem Fabric, pronto para o Web Worker), `export/PageExporter.ts`, `export/PngDensity.ts`, `export/OutputName.ts`, `store/exportStore.ts`, `ui/ExportNotice.tsx`. Ver DEC-032
- Lote, parte 2 — «Gerar N PNG»: um arquivo por linha do CSV, a página fixa uma vez, em `gerados/<data e hora>/` na pasta do projeto (ZIP no Firefox/Safari e no exemplo); aplica o filtro do template, mostra o progresso, cancela, e lista o que não saiu como o template pede, na tela e em `avisos.txt`. `export/BatchGenerator.ts`, `export/render.worker.ts`, `export/BatchRenderer.ts`, `export/ZipOutput.ts`, `csv/RowFilter.ts`, `store/batchStore.ts`, `ui/BatchPanel.tsx`, `ui/BatchNotice.tsx`; `createOutput` e `batchReader` nas pastas. Ver DEC-032
- Criar frames, parte 1 — inserir texto, retângulo, elipse e linha pela Toolbar, no centro da página e já selecionados (o texto abre o campo do conteúdo); apagar com Delete, Backspace ou botão; duplicar com Ctrl+D ou botão, para um ou vários frames, cada ação numa entrada de desfazer. `template/FrameFactory.ts` (puro), `insert`/`remove`/`duplicate` em `ui/EditorActions.ts`. Ver DEC-033
- Criar frames, parte 2 — inserir uma coluna do CSV pela seção «Dados» (o frame nasce ligado a ela) e uma imagem da pasta do projeto por uma lista com busca (`ui/ImagePicker.tsx`, `ui/imageList.ts`), que também troca o arquivo de uma imagem fixa. `listImages` nas pastas de projeto; `newColumnFrame`, `newImageFrame` e `columnBlock` em `template/FrameFactory.ts`. Ver DEC-033
- Criar frames, parte 3 — projeto do zero: a pasta sem `.editx` oferece criar um (A4 em pé ou deitado, story, post quadrado), com uma página em branco e quatro estilos; «Formato da coluna» no painel do frame de dados (moeda, data, maiúsculas, minúsculas), e a coluna de moeda nasce com o estilo «preço». `template/NewProject.ts` (puro), `createProject` em `project/openProject.ts`, `commitColumnFormat` em `ui/frameProps.ts`. Ver DEC-033

### Corrigido
- Página em branco no `npm run dev`: a limpeza do `CanvasView` removia por diferença de filhos e apagava o canvas da 2ª montagem (StrictMode); agora remove só o próprio `<canvas>`. Ver FIX-001
- Canvas borrado com o zoom do navegador diferente de 100%: o buffer do `<canvas>` ficava de tamanho diferente da tela (retina do Fabric truncando e ignorando DPR < 1); agora o buffer recebe os px do dispositivo medidos pelo navegador. Ver FIX-002
- Campo do painel que se focava e se deixava sem digitar gravava assim mesmo (um valor de 3+ casas virava 2, com uma entrada de desfazer): agora só grava se o texto mudou desde o foco (`ui/draftText.ts`, wo0029)

### Modificado
- KCM v1.173.0: a regra de `.claude/` no CEREBRO (skills e `settings.json` pela pasta-pai, com `copy /Y`; gravar no lugar é a exceção), o GUIA e os carimbos das skills e do molde de WO. Ver DEC-029.
- Documentação e ferramentas alinhadas ao KCM v1.172.0, com o **método C** (o chat grava, a WO só confere e publica): CEREBRO e Instruções fundidos com o pacote por base, `GUIA-DO-KIT.md`, skills `apply-wo`/`wrap`/`sondar` e modelo de WO novos (forma «conferência»), `CLAUDE.md` com a linha do método, `git pull` no `.claude/settings.json`, bloco de git único com `git -C`. Ver DEC-027.
- `canvas/FrameObjects.ts` — a conversão de desenho em objeto do Fabric (texto, imagem, forma, erro) saiu do `CanvasEngine.ts`, que volta a ficar abaixo das ~300 linhas; sem mudança de comportamento (wo0022).
- Documentação e ferramentas alinhadas ao KCM v1.151.0: skills `apply-wo`/`wrap`/`sondar` e modelo de WO novos
  (cerca de quatro crases; parada do `/apply-wo` grava relatório), `meta/GUIA-DO-KIT.md` e `meta/SETUP.md` novos,
  CEREBRO e Instruções fundidos com o pacote como base, «Build e validação» no CONTEXT, «Entregas» no modelo de log,
  6 permissões de leitura no `.claude/settings.json`; `README.md` do EditX no lugar do scaffold do Vite. Ver DEC-022.
- Documentação e ferramentas alinhadas ao KCM v1.135.0 com modo Code: `CLAUDE.md`, `.claude/`
  (settings + skills `apply-wo`/`wrap`/`sondar`), `meta/workorders/_TEMPLATE.md`, `meta/SPEC.md`;
  CEREBRO fundido (seção ASU removida), INSTRUCOES reescritas (7.355 → 5.588 caracteres), cadência
  por turno/evento no lugar de «por sessão». Ver DEC-012.
- Formato `.editx` (antes do lançamento): `TextStyle` passa a ser raiz completo
  (`basedOn: null`) ou derivado só com as diferenças (`basedOn: "<pai>"`); novo tipo
  `TextStyleProps`. Motor do validador extraído para `ValidationRules.ts`. Ver DEC-014.

### Notas
- Sistema de documentação atualizado via template-update do KCM: backlog de fases
  migrado de STATUS.md para ROADMAP.md, IDEAS.md reestruturado em Ativas/Concluídas/
  Descartadas, GLOSSARY.md populado, HISTORICO.md renomeado para HISTORY.md, CEREBRO.md e
  instruções do projeto atualizados com protocolo mais recente. Ver DEC-010.
- Versões de dependências instaladas divergem das documentadas originalmente em maio
  (React 19/Vite 8/TS 6, não 18/5/5.4) — aceito como atualização natural do ecossistema,
  não regressão. ESLint fixado em 9.x (não 10.x) por incompatibilidade real com
  `eslint-plugin-react-hooks`. Ver DEC-011.

---

## [0.0.0] — 2026-05-24

### Adicionado
- Concepção completa do produto: visão, público-alvo, proposta de valor
- Decisão de stack tecnológica: React + TypeScript + Vite + Fabric.js + Zustand + Immer + pdf-lib + JSZip + PapaParse + opentype.js
- Estrutura de pastas do projeto projetada e documentada
- Schema do arquivo `.editx` especificado:
  - Raiz do documento (metadados, dimensões, paleta, modo de cor, sangria)
  - Frame de texto populável (vem do CSV, com `csvColumn` e `overflow`)
  - Frame de texto estático (digitado no canvas, com `content`)
  - Frame de imagem populável (resolve nome de arquivo → imagem)
  - Frame de forma/ornamento (rect, ellipse, line, polygon, custom-svg)
  - Sistema de `textStyles` com herança via `basedOn`
  - `csvMapping` com colunas tipadas, formatadores e `outputNaming`
- Modos de overflow de texto especificados: `grow-vertical`, `grow-horizontal`, `fixed-shrink`, `fixed-clip`
- Sistema de estilos de texto globais especificado (observer pattern, herança em cadeia)
- 8 ADRs registrados no DECISIONS.md
- Sistema completo de documentação do projeto (CONTEXT, STATUS, CHANGELOG, DECISIONS, IDEAS, logs)

### Decisões de arquitetura registradas
- Fabric.js escolhido sobre Konva.js (DEC-003)
- Tauri escolhido sobre Electron para desktop (DEC-005)
- Motor de overflow de texto customizado (sem lib existente que resolva) (DEC-006)
- Imagens referenciadas por caminho, não embutidas em base64 (DEC-007)
- BatchGenerator em Web Worker (DEC-008)

### Notas
- Projeto em fase pré-código. Toda a v0.0.0 é arquitetura e documentação.
- Nenhum arquivo de produção existe ainda além da documentação.

---

## Template para nova entrada (copie ao fazer commit/release)

```markdown
## [X.Y.Z] — YYYY-MM-DD

### Adicionado
-

### Alterado
-

### Corrigido
-

### Removido
-

### Notas
- [Observações técnicas, breaking changes para arquivos .editx existentes, instruções de migração]
```

---

> **Workflow Git recomendado:**
>
> ```bash
> # Antes de começar nova feature
> git checkout -b feature/nome-da-feature
>
> # Ao concluir
> git commit -m "feat: adiciona FrameText com overflow grow-vertical"
> git commit -m "fix: corrige cálculo de métricas de texto com opentype.js"
> git commit -m "docs: atualiza CHANGELOG e STATUS"
>
> # Versionar
> git tag v0.1.0
> git push origin main --tags
> ```
>
> **Atenção:** mudanças no schema do `.editx` que quebrem compatibilidade
> com arquivos existentes exigem bump de MAJOR e nota de migração no CHANGELOG.
