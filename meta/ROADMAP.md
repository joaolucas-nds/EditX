# ROADMAP.md — Plano Intencional de Evolução

> Cada fase tem um objetivo e um critério de conclusão. Estado: 🟢 concluída · 🟡 em curso/próxima · 🔵 futura · 🚫 descartada.
> Médio e longo prazo vivem AQUI, não no STATUS.

**Mudanças nesta revisão (2026-07-11):** arquivo estava vazio (nunca preenchido). Recebeu
o plano de 5 fases que antes estava incorretamente hospedado em STATUS.md → "Backlog por
Fase" — nada foi inventado, é o mesmo conteúdo, só realocado para o arquivo certo.

---

## 🟢 F0 — Arquitetura e Documentação *(concluída)*

**Objetivo:** Definir visão de produto, stack tecnológica, schema completo do `.editx`,
estrutura de pastas e um sistema de documentação operacional que sobrevive entre sessões.
**Critério de conclusão:** CONTEXT/STATUS/CHANGELOG/DECISIONS/IDEAS criados e coerentes;
schema `.editx` especificado por completo; decisões técnicas centrais registradas.
- Concepção de produto e stack tecnológica (ver CHANGELOG [0.0.0])
- Schema `.editx` completo (documento, páginas, 4 tipos de frame, textStyles, csvMapping)
- 10 ADRs registrados em DECISIONS.md
- Sistema de documentação alinhado ao template-update do KCM

---

## 🟢 F1 — MVP do Editor *(concluída em 2026-12-26, v0.1.0)*

**Objetivo:** Ter um editor funcional de ponta a ponta — canvas com frames de texto e
imagem, importação de CSV, mapeamento básico, geração de PNG em lote.
**Critério de conclusão:** um usuário consegue criar um template simples, importar um
CSV pequeno, mapear colunas e gerar N arquivos PNG sem travar a UI.
**Estimativa:** 3–4 meses (solo).
- [x] Boilerplate: Vite + React + TypeScript + ESLint + Prettier
- [x] `TemplateSchema.ts` — tipos completos do `.editx`
- [x] `TemplateSerializer.ts` — serialização/deserialização + validação
- [x] `StyleRegistry.ts` — estilos globais com herança (funções puras, DEC-015)
- [x] `CanvasEngine.ts` — wrapper Fabric.js (ciclo de vida, página, zoom — DEC-016)
- [x] `FrameText.ts` — overflow e desenho (motor de layout com os 4 modos + fontes: wo0006, DEC-017; contorno das letras no canvas: wo0007, DEC-018)
- [x] `FrameImage.ts` — fit modes (leitura por `ProjectFiles`, caminhos do projeto: wo0012, DEC-019)
- [x] `FrameShape.ts` — retângulo, elipse, linha (traço por dentro do frame: wo0014, DEC-020; polígono e SVG ainda não)
- [x] Stores: `documentStore`, `selectionStore`, `historyStore` (desfazer por patches do Immer: wo0016, DEC-021)
- [x] `SelectionManager.ts` — seleção, mover, redimensionar (alça por frame, cache das imagens, atalhos de desfazer: wo0020, DEC-021/DEC-023)
- [x] Multi-seleção, alinhamento, distribuição e setas (grupo que só move, ações sem atalho até a Toolbar: wo0023, DEC-024)
- [x] UI mínima: Toolbar (wo0025, DEC-025) + PropertiesPanel (wo0027 + wo0029, DEC-026) + LayersList (2026-12-22, DEC-028)
- [x] Abrir e salvar projeto = pasta (Chrome/Edge grava na pasta; Firefox/Safari lê e baixa — DEC-019, DEC-030; 2026-12-22)
- [x] `CsvParser.ts` + `ColumnMapper.ts` básico (com o painel «Dados»: DEC-031, 2026-12-23; a página mostrando uma linha de verdade, parte 2, no mesmo dia)
- [x] `BatchGenerator.ts` em Web Worker (PNG) — DEC-032, parte 2 (2026-12-25); trouxe da F3 o progresso e o ZIP do Firefox/Safari
- [x] Criar frames no editor e projeto do zero — entrou em 2026-12-25 (DEC-033): os itens acima não bastavam para o critério «criar um template simples»; pronto em 2026-12-26, com o critério conferido de ponta a ponta
- [x] Exportação PNG da página (era «por frame»: DEC-032, parte 1; 2026-12-25)

---

## 🟡 F2 — Tipografia e Estilos Avançados *(em curso desde 2026-12-26)*

**Objetivo:** Cobrir os 4 modos de overflow por completo e dar controle profissional de
tipografia e paleta ao usuário.
- Modos `grow-horizontal` e `fixed-shrink` — já prontos na F1 (wo0006 e o painel, wo0029)
- Upload de fontes customizadas (TTF/OTF via opentype.js)
- UI de estilos de texto (criar, editar, aplicar em massa) — primeira frente, decidida na DEC-034, em duas entregas: editar (2026-12-26); criar, renomear e apagar (2026-12-29) — pronta
- Painel de paleta de cores e temas da marca

---

## 🔵 F3 — Geração em Massa Robusta *(futuro)*

**Objetivo:** Tornar a geração em lote confiável em escala (200–500+ linhas de CSV) e
com boa experiência de preview/erro.
- `ImageResolver.ts` com busca por nome exato + fallback
- `BatchPreview.tsx` — preview dos N primeiros antes de gerar
- Editar o filtro de linhas na UI (`skipRowsWhere`; o lote já o aplica — DEC-032)

---

## 🔵 F4 — Tipos Editoriais Avançados *(futuro)*

**Objetivo:** Suportar os formatos editoriais que diferenciam o produto de um editor
genérico: catálogos multipágina, PDFs com índice, menus dobráveis.
- `PdfExporter.ts` — PDF multipáginas com índice automático
- Suporte a C-fold e Z-fold (guias de dobra, painéis corretos)
- Catálogo multipáginas (capa estática + loop de página de produto via `isDataPage`)
- Menu imprimível com marcas de corte e sangria

---

## 🔵 F5 — Desktop *(futuro)*

**Objetivo:** Versão desktop com acesso direto ao sistema de arquivos, sem upload manual
de imagens.
- Integração Tauri 2.x
- Acesso direto à pasta de imagens local
- Menu nativo do SO, atalhos de teclado

---

## 🚫 Itens descartados desta visão

*Nenhum item de escopo descartado até o momento.* Alternativas técnicas descartadas
(Konva.js, Electron, jsPDF, base64 sempre, Context API, Redux Toolkit) estão registradas
em IDEAS.md → "🚫 Ideias Descartadas", por serem decisões de implementação, não de escopo
de produto.
