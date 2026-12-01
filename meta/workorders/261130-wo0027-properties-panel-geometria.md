# WO 0027 — PropertiesPanel, parte 1: o painel da direita com posição e tamanho (DEC-026)

> **Tipo:** mista — CÓDIGO (painel, campo de número em pt-BR, testes) + DOC (registro nos `meta/` e no log).
> **Config sugerida:** Opus · `/effort` médio — componentes novos e um host trocado; nenhum store, canvas ou dependência muda.
> **Pré-requisito:** escrita sobre `f340e67` (`docs: registra a conferencia de tela da Toolbar`), já em `origin/main`; árvore limpa exceto os arquivos do chat (lista abaixo) e esta WO. 221 testes verdes (relatório da wo0025).
> **Base:** `meta/analises/261130-ANALISE-properties-panel.md`, decidida pelo dono em 2026-11-30 (as quatro recomendações, em duas WOs) → DEC-026, registrada por esta WO (Edição 13). Esta é a primeira das duas.
> **Depende de:** wo0025 (`5fb715c`: grade do `App`, `uiText.ts`, variáveis `--ui-*`).
> **Arquivos que o chat gravou no disco e esta WO versiona** (`sha1sum` medido pelo chat ao gravar; diferente = PARE e reporte):
> - `e0cf8308b170a8e36d502cbb0e0ff90a1f8d6e82  meta/CONTEXT.md`
> - `d36620e718b60a5b739141da4e40e90d5ad9093b  meta/analises/261130-ANALISE-properties-panel.md` (`??`; agora «Decidida»)
> - `61275727677773983a3a81899040df033f10ccc2  logs/2026-11-30.md` (` M`: o chat acrescentou duas seções; você acrescenta a sua no fim — o hash vale só ANTES disso)
> **Arquivos substituídos inteiros** (Edições 8–11) — `sha1sum` de ANTES, medido pelo chat no disco sobre `f340e67`:
> - `5c2df45389540f2af9a5e0a0d1ceee724a20c3d4  src/ui/uiText.ts`
> - `58cd146fd7efc1a82d40f09309a384e2a34fc2b5  src/App.tsx`
> - `46481664eb74fabeb11e17bd120239a514b8552e  src/App.module.css`
> - `64f5858b9ce4772ffbd9a5a9c9167458f3d42f84  src/index.css`
> **Âncora semântica:** se um trecho-âncora não bater EXATAMENTE, **PARE e reporte** — nunca chute um lugar próximo.
> **Idempotência:** antes de cada edição, procure o texto NOVO INTEIRO no arquivo. Já está lá **e a âncora não** (salvo a forma «trocar», em que a âncora está dentro do texto novo) = já aplicada: **PULE** e diga no relatório. Arquivo novo que já existe: **PARE**. Arquivo substituído cujo `sha1sum` não é o de antes nem o do texto novo: **PARE**.
> **Âncoras lidas em** (pelo chat, 2026-11-30, no disco, neste turno, sobre `f340e67`; recortadas por script e conferidas como ocorrência única): os quatro arquivos substituídos, inteiros (hashes acima); `meta/STATUS.md` — a linha inteira «- **Toolbar** …», a linha «*Nada em progresso — …*», a linha do backlog da UI mínima e o bloco de «**2026-11-30** — conferência de tela da Toolbar …» até o rodapé; `meta/DECISIONS.md` — a última linha da DEC-025 até o título do template de ADR; `meta/ROADMAP.md` — a linha da UI mínima; `meta/CHANGELOG.md` — a linha inteira «- Toolbar — barra fixa …»; `meta/IDEAS.md` — o item «Barra flutuante sobre a seleção» (3 linhas).
> **Medido pelo chat** (2026-11-30): em Node, `Number('12,5')` = `NaN` e `parseFloat('12,5')` = `12`; no fonte do Fabric 6.9.1 (`node_modules/fabric/dist/index.mjs`, `_onMouseDown`), o `mousedown` do canvas não chama `preventDefault` — clicar no canvas tira o foco do campo, DEPOIS de a seleção mudar.
> **Simulado pelo chat:** numa cópia Linux do repositório com `npm ci` — `npm run lint` 0, `npm run build` verde, `npx vitest run` `Tests  230 passed (230)`, `prettier --check` nos arquivos novos e substituídos; as duas provas de vida abaixo derrubaram exatamente o previsto. As edições aplicadas a partir do texto DESTA WO, duas passadas (a segunda pulando todas).
>
> **Canal dos meta neste ciclo = CODE** para `STATUS.md`, `ROADMAP.md`, `CHANGELOG.md`, `DECISIONS.md`, `IDEAS.md` e a sua seção no log (Edições 12–17). `meta/CONTEXT.md`, a análise e as seções do chat no `logs/2026-11-30.md` são do chat e já estão gravados — **só versione** (e acrescente a sua seção).

---

## 1. Por que

Hoje um frame só muda arrastando. Esta WO põe na coluna da direita o PropertiesPanel da DEC-026, primeira parte: com um frame selecionado, X, Y, largura e altura na unidade do documento, digitáveis com vírgula; com vários, só «N frames selecionados»; sem seleção, um aviso. Cada campo grava ao confirmar (Enter, Tab, sair do campo) — uma entrada de desfazer —, e Esc cancela. No texto que cresce, o campo do eixo que cresce fica desligado, como as alças. A segunda WO traz as seções de texto, imagem e forma.

Se digitar «12,5» gravar 12; se clicar noutro frame com um campo aberto gravar no frame novo; ou se clicar no vazio perder o que foi digitado, a aplicação saiu errada — são os riscos da análise.

---

## Edição 0 — conferência antes de tudo (não edita nada)

1. `sha1sum` nos três arquivos do chat e nos quatro substituídos inteiros (cabeçalho). Hash diferente = **PARE e reporte**.
2. Baseline: `npm run lint`, `npm run build`, `npm test` — cru. Esperado: 0 erros, build verde, `Tests  221 passed (221)`.
3. `git status -sb` sem `ahead`/`behind`; `git status --short -uall` = ` M logs/2026-11-30.md`, ` M meta/CONTEXT.md`, `?? meta/analises/261130-ANALISE-properties-panel.md`, `?? meta/workorders/261130-wo0027-properties-panel-geometria.md` (4 entradas).

## Edição 1 — `src/ui/decimalText.ts` · criar (número digitado em pt-BR — puro)

**Criar arquivo novo** (se já existir: **PARE e reporte**):

````
/**
 * decimalText.ts
 *
 * Número digitado ↔ texto mostrado, em pt-BR (DEC-026). PURO, testável em Node. Medido em
 * 2026-11-30: `Number('12,5')` dá `NaN` e `parseFloat('12,5')` dá 12 sem aviso — um campo
 * ingênuo gravaria o número errado. Aqui vírgula e ponto valem como separador decimal, e o resto
 * é recusado.
 */

/** Um número com sinal opcional e UM separador decimal (vírgula ou ponto); sem milhar. */
const DECIMAL = /^-?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

/**
 * Lê o que foi digitado num campo de número.
 *
 * @param text o texto do campo, como está (espaços nas pontas são ignorados).
 * @returns o número, ou `null` se o texto não é um número (vazio, letras, «1.234,5»).
 */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (!DECIMAL.test(trimmed)) return null;
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/**
 * O número como o campo mostra: até 2 casas (a precisão do `.editx`, DEC-021), vírgula decimal,
 * sem zeros à direita e nunca `-0`.
 */
export function formatDecimal(value: number): string {
  const rounded = Math.round(value * 100) / 100 + 0;
  return String(rounded).replace('.', ',');
}
````

## Edição 2 — `src/ui/decimalText.test.ts` · criar (testes N1–N3)

**Criar arquivo novo** (se já existir: **PARE e reporte**):

````
import { describe, expect, it } from 'vitest';
import { formatDecimal, parseDecimal } from './decimalText';

describe('parseDecimal', () => {
  it('N1: vírgula e ponto valem como decimal; espaços nas pontas não contam', () => {
    expect(parseDecimal('12,5')).toBe(12.5);
    expect(parseDecimal('12.5')).toBe(12.5);
    expect(parseDecimal(' 7 ')).toBe(7);
    expect(parseDecimal('-3,25')).toBe(-3.25);
    expect(parseDecimal(',5')).toBe(0.5);
    expect(parseDecimal('12,')).toBe(12);
  });

  it('N2: o que não é número é recusado (null), nunca vira um número parecido', () => {
    for (const text of ['', '  ', 'abc', '12a', '1.234,5', '1,2,3', '--1', '-', ',']) {
      expect(parseDecimal(text)).toBeNull();
    }
  });
});

describe('formatDecimal', () => {
  it('N3: até 2 casas, vírgula decimal, sem zeros à direita e sem -0', () => {
    expect(formatDecimal(12.5)).toBe('12,5');
    expect(formatDecimal(10)).toBe('10');
    expect(formatDecimal(0.1 + 0.2)).toBe('0,3');
    expect(formatDecimal(-0)).toBe('0');
    expect(formatDecimal(43.912)).toBe('43,91');
  });
});
````

## Edição 3 — `src/ui/propertiesState.ts` · criar (o que o painel mostra e como grava — puro)

**Criar arquivo novo** (se já existir: **PARE e reporte**):

````
/**
 * propertiesState.ts
 *
 * A parte PURA do PropertiesPanel (DEC-026), testável em Node: o que o painel mostra para a
 * seleção atual e como um valor digitado vira mudança no documento. Sem React — o
 * `PropertiesPanel.tsx` só desenha. Primeira parte: posição e tamanho; as seções de texto,
 * imagem e forma vêm na WO seguinte.
 */

import { fromPx, toPx } from '../canvas/PageGeometry';
import {
  findFrame,
  MIN_FRAME_MM,
  resizeAxes,
  sameTransform,
  selectableFrames,
} from '../canvas/SelectionGeometry';
import type { EditorStores } from '../store/documentStore';
import type { DocumentUnit, EditxTemplate } from '../template/TemplateSchema';
import type { Frame, Transform } from '../types/frame.types';
import { parseDecimal } from './decimalText';

/** Os campos de posição e tamanho, na ordem do painel. */
export type GeometryKey = 'x' | 'y' | 'width' | 'height';
export const GEOMETRY_KEYS: readonly GeometryKey[] = ['x', 'y', 'width', 'height'];

export interface GeometryField {
  key: GeometryKey;
  /** O valor do `transform`, na unidade do documento. */
  value: number;
  /** Desligado no eixo que o texto faz crescer (a mesma regra das alças, DEC-023). */
  enabled: boolean;
}

/** O que o painel mostra. */
export type PropertiesState =
  | { kind: 'none' }
  /** Vários frames: só a contagem — sem edição em lote (DEC-026). */
  | { kind: 'many'; count: number }
  | {
      kind: 'one';
      frameId: string;
      frameType: Frame['type'];
      unit: DocumentUnit;
      geometry: GeometryField[];
    };

/**
 * O estado do painel. Conta só os frames selecionáveis da página (visíveis e destravados) — as
 * mesmas regras da Toolbar e das ações.
 */
export function propertiesState(
  template: EditxTemplate,
  pageId: string,
  selectedIds: readonly string[],
): PropertiesState {
  const selectable = new Set(selectableFrames(template, pageId).map((frame) => frame.frameId));
  const ids = selectedIds.filter((id) => selectable.has(id));
  if (ids.length === 0) return { kind: 'none' };
  if (ids.length > 1) return { kind: 'many', count: ids.length };
  const frame = findFrame(template, ids[0]);
  if (frame === undefined) return { kind: 'none' };
  return {
    kind: 'one',
    frameId: frame.id,
    frameType: frame.type,
    unit: template.document.unit,
    geometry: GEOMETRY_KEYS.map((key) => ({
      key,
      value: frame.transform[key],
      enabled: geometryEnabled(frame, key),
    })),
  };
}

/** O campo `key` deste frame aceita edição? */
function geometryEnabled(frame: Frame, key: GeometryKey): boolean {
  const axes = resizeAxes(frame);
  if (key === 'width') return axes !== 'height';
  if (key === 'height') return axes !== 'width';
  return true;
}

/**
 * O `transform` novo com o texto digitado no campo `key`, ou `null` se recusado: texto que não é
 * número, ou campo desligado. Arredonda a 0,01 da unidade (como o `fromPx`); largura e altura não
 * ficam abaixo de `MIN_FRAME_MM` — a mesma regra do arraste.
 */
export function geometryChange(
  frame: Frame,
  unit: DocumentUnit,
  key: GeometryKey,
  text: string,
): Transform | null {
  const parsed = parseDecimal(text);
  if (parsed === null || !geometryEnabled(frame, key)) return null;
  let value = Math.round(parsed * 100) / 100 + 0;
  if (key === 'width' || key === 'height') {
    value = Math.max(value, fromPx(toPx(MIN_FRAME_MM, 'mm'), unit));
  }
  return { ...frame.transform, [key]: value };
}

/**
 * Grava o texto do campo `key` no frame `frameId` — o frame de QUANDO o campo ganhou o foco, não
 * o selecionado agora (clicar noutro frame confirma no antigo). Uma entrada de desfazer; valor
 * recusado ou igual não muda nada.
 *
 * @returns se o documento mudou.
 */
export function commitGeometry(
  stores: EditorStores,
  frameId: string,
  key: GeometryKey,
  text: string,
): boolean {
  const { template } = stores.document.getState();
  const frame = findFrame(template, frameId);
  if (frame === undefined) return false;
  const next = geometryChange(frame, template.document.unit, key, text);
  if (next === null || sameTransform(next, frame.transform)) return false;
  stores.document.getState().setFrameTransform(frameId, next);
  return true;
}
````

## Edição 4 — `src/ui/propertiesState.test.ts` · criar (testes Q1–Q6)

**Criar arquivo novo** (se já existir: **PARE e reporte**):

````
import { describe, expect, it } from 'vitest';
import { findFrame } from '../canvas/SelectionGeometry';
import { createEditorStores } from '../store/documentStore';
import type { EditorStores } from '../store/documentStore';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { Frame } from '../types/frame.types';
import { commitGeometry, geometryChange, propertiesState } from './propertiesState';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const PRECO = 'frame-preco-produto';

const state = (selectedIds: string[], pageId = 'page-produto') =>
  propertiesState(catalogoSimplesExample, pageId, selectedIds);
const frame = (id: string): Frame => findFrame(catalogoSimplesExample, id) as Frame;
const transformOf = (stores: EditorStores, id: string) =>
  findFrame(stores.document.getState().template, id)?.transform;

describe('propertiesState', () => {
  it('Q1: nada selecionado, vários, ou um com posição e tamanho na unidade do documento', () => {
    expect(state([])).toEqual({ kind: 'none' });
    expect(state([FOTO, NOME])).toEqual({ kind: 'many', count: 2 });
    const one = state([FOTO]);
    expect(one.kind === 'one' && one.unit).toBe('mm');
    expect(one.kind === 'one' && one.frameType).toBe('image');
    expect(one.kind === 'one' && one.geometry.map((field) => [field.key, field.value])).toEqual([
      ['x', 10],
      ['y', 60],
      ['width', 190],
      ['height', 120],
    ]);
  });

  it('Q2: no texto que cresce na vertical, a altura fica desligada; o resto liga', () => {
    const nome = state([NOME]);
    expect(nome.kind === 'one' && nome.geometry.map((field) => field.enabled)).toEqual([
      true,
      true,
      true,
      false,
    ]);
    const preco = state([PRECO]);
    expect(preco.kind === 'one' && preco.geometry.every((field) => field.enabled)).toBe(true);
  });

  it('Q3: frame travado (ou de outra página) não conta', () => {
    expect(state(['frame-fundo-capa'], 'page-capa')).toEqual({ kind: 'none' });
    expect(state(['frame-titulo-capa'])).toEqual({ kind: 'none' });
    expect(state([FOTO, 'frame-titulo-capa'])).toMatchObject({ kind: 'one', frameId: FOTO });
  });
});

describe('geometryChange', () => {
  it('Q4: lê vírgula, arredonda a 0,01, segura o mínimo de 1 mm e recusa o inválido', () => {
    const foto = frame(FOTO);
    expect(geometryChange(foto, 'mm', 'x', '12,5')?.x).toBe(12.5);
    expect(geometryChange(foto, 'mm', 'y', '7.126')?.y).toBe(7.13);
    expect(geometryChange(foto, 'mm', 'x', '-4')?.x).toBe(-4);
    expect(geometryChange(foto, 'mm', 'width', '0,2')?.width).toBe(1);
    expect(geometryChange(foto, 'mm', 'x', 'abc')).toBeNull();
    expect(geometryChange(foto, 'mm', 'x', '')).toBeNull();
    // O resto do transform fica como estava.
    expect(geometryChange(foto, 'mm', 'x', '12,5')).toEqual({ ...foto.transform, x: 12.5 });
    // Campo desligado (altura do texto que cresce) não grava.
    expect(geometryChange(frame(NOME), 'mm', 'height', '50')).toBeNull();
  });
});

describe('commitGeometry', () => {
  it('Q5: confirmar grava UMA entrada de desfazer; valor igual ou recusado não grava', () => {
    const stores = createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
    expect(commitGeometry(stores, FOTO, 'x', '25')).toBe(true);
    expect(transformOf(stores, FOTO)?.x).toBe(25);
    expect(stores.history.getState().past).toHaveLength(1);
    expect(commitGeometry(stores, FOTO, 'x', '25,00')).toBe(false);
    expect(commitGeometry(stores, FOTO, 'x', 'x')).toBe(false);
    expect(stores.history.getState().past).toHaveLength(1);
    stores.document.getState().undo();
    expect(transformOf(stores, FOTO)?.x).toBe(10);
  });

  it('Q6: grava no frame de quando o campo ganhou o foco, mesmo com outra seleção agora', () => {
    const stores = createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
    stores.selection.getState().select([FOTO]);
    // O campo ganhou o foco com a FOTO; antes do blur, o clique selecionou o PREÇO.
    stores.selection.getState().select([PRECO]);
    expect(commitGeometry(stores, FOTO, 'y', '70')).toBe(true);
    expect(transformOf(stores, FOTO)?.y).toBe(70);
    expect(transformOf(stores, PRECO)?.y).toBe(40);
  });
});
````

## Edição 5 — `src/ui/NumberField.tsx` · criar (o campo de número)

**Criar arquivo novo** (se já existir: **PARE e reporte**):

````
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { formatDecimal } from './decimalText';
import styles from './PropertiesPanel.module.css';

export interface NumberFieldProps {
  /** Rótulo curto, ao lado do campo («X»). */
  label: string;
  /** Nome inteiro, no `title` e no `aria-label` («Posição horizontal»). */
  title: string;
  /** Unidade mostrada depois do valor («mm»). */
  unit: string;
  /** O valor do documento; sem foco, é o que o campo mostra. */
  value: number;
  disabled?: boolean;
  /**
   * Grava o texto digitado. O campo guarda a função de QUANDO ganhou o foco: quem a cria a
   * amarra ao frame de então (DEC-026, escolha técnica 5).
   */
  onCommit(text: string): void;
}

/**
 * Campo de número do painel (DEC-026). Enquanto tem o foco, mostra um rascunho local — o
 * documento mudando por fora não apaga o que se digita. Enter, Tab e sair do campo confirmam;
 * Esc volta ao valor. Confirma também se for desmontado com rascunho (clicar no vazio do canvas
 * esvazia o painel ANTES do `blur`: a seleção muda no `mousedown`, e o foco só sai depois).
 */
export function NumberField({
  label,
  title,
  unit,
  value,
  disabled = false,
  onCommit,
}: NumberFieldProps): JSX.Element {
  const [draft, setDraft] = useState<string | null>(null);
  // Refs, não estado: o `blur` e a desmontagem precisam do valor de AGORA, sem esperar render.
  const draftRef = useRef<string | null>(null);
  const commitRef = useRef<((text: string) => void) | null>(null);

  /** Fecha a edição: grava o rascunho (se `save`) e volta a mostrar o documento. */
  const finish = (save: boolean): void => {
    const commit = commitRef.current;
    const text = draftRef.current;
    commitRef.current = null;
    draftRef.current = null;
    if (save && commit !== null && text !== null) commit(text);
  };

  useEffect(
    () => () => {
      // Desmontado com rascunho: grava. Sem rascunho, `finish` não faz nada.
      finish(true);
    },
    // Só na desmontagem: `finish` lê refs, então não depende de nada que mude.
    [],
  );

  return (
    <label className={styles.field} title={title}>
      <span className={styles.fieldLabel}>{label}</span>
      <input
        className={styles.input}
        type="text"
        inputMode="decimal"
        aria-label={title}
        disabled={disabled}
        value={draft ?? formatDecimal(value)}
        onFocus={(event) => {
          commitRef.current = onCommit;
          draftRef.current = formatDecimal(value);
          setDraft(draftRef.current);
          event.currentTarget.select();
        }}
        onChange={(event) => {
          draftRef.current = event.target.value;
          setDraft(event.target.value);
        }}
        onBlur={() => {
          finish(true);
          setDraft(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            // O `blur` confirma; o foco volta ao corpo e as setas voltam ao editor.
            event.currentTarget.blur();
          } else if (event.key === 'Escape') {
            finish(false);
            event.currentTarget.blur();
          }
        }}
      />
      <span className={styles.unit}>{unit}</span>
    </label>
  );
}
````

## Edição 6 — `src/ui/PropertiesPanel.tsx` · criar (o painel)

**Criar arquivo novo** (se já existir: **PARE e reporte**):

````
import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { EditorStores } from '../store/documentStore';
import { NumberField } from './NumberField';
import styles from './PropertiesPanel.module.css';
import { commitGeometry, propertiesState } from './propertiesState';
import { UI_TEXT } from './uiText';

export interface PropertiesPanelProps {
  stores: EditorStores;
}

const TEXT = UI_TEXT.properties;

/**
 * O painel da direita (DEC-026): as propriedades do frame selecionado. Lê os stores e desenha; o
 * que mostrar e como gravar é do `propertiesState.ts`. Primeira parte: posição e tamanho.
 */
export function PropertiesPanel({ stores }: PropertiesPanelProps): JSX.Element {
  const template = useStore(stores.document, (s) => s.template);
  const pageId = useStore(stores.document, (s) => s.pageId);
  const selectedIds = useStore(stores.selection, (s) => s.selectedIds);
  const state = propertiesState(template, pageId, selectedIds);

  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>{TEXT.panel}</h2>
      {state.kind === 'none' && <p className={styles.note}>{TEXT.none}</p>}
      {state.kind === 'many' && (
        <>
          <p className={styles.note}>{TEXT.many(state.count)}</p>
          <p className={styles.note}>{TEXT.manyHint}</p>
        </>
      )}
      {state.kind === 'one' && (
        <>
          <p className={styles.frame}>
            {TEXT.types[state.frameType]} · <code>{state.frameId}</code>
          </p>
          <section className={styles.section} aria-label={TEXT.geometry}>
            <h3 className={styles.sectionTitle}>{TEXT.geometry}</h3>
            <div className={styles.grid}>
              {/* Chave = o campo, não o frame: trocar de frame mantém o MESMO <input> (e o foco). */}
              {state.geometry.map((field) => {
                const names = TEXT.fields[field.key];
                const frameId = state.frameId;
                return (
                  <NumberField
                    key={field.key}
                    label={names.short}
                    title={field.enabled ? names.long : `${names.long} (${TEXT.grows})`}
                    unit={state.unit}
                    value={field.value}
                    disabled={!field.enabled}
                    onCommit={(text) => {
                      commitGeometry(stores, frameId, field.key, text);
                    }}
                  />
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
````

## Edição 7 — `src/ui/PropertiesPanel.module.css` · criar (estilo do painel)

**Criar arquivo novo** (se já existir: **PARE e reporte**):

````
/* PropertiesPanel.module.css — o painel da direita (DEC-026). Cores e tamanhos pelas variáveis do index.css. */

.panel {
  padding: 12px;
  color: var(--ui-text);
  font-size: 13px;
}

.title {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
}

.note {
  margin: 0 0 6px;
  color: var(--ui-muted);
}

.frame {
  margin: 0 0 12px;
  overflow-wrap: anywhere;
}

.frame code {
  font-size: 12px;
  color: var(--ui-muted);
}

.section {
  margin: 0 0 12px;
}

.sectionTitle {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ui-muted);
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.field {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding: 0 6px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-surface);
}

.field:focus-within {
  outline: 2px solid var(--ui-accent);
  outline-offset: -1px;
}

.fieldLabel,
.unit {
  color: var(--ui-muted);
  font-size: 12px;
}

.input {
  flex: 1;
  min-width: 0;
  height: 26px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  outline: none;
}

.input:disabled {
  color: var(--ui-disabled);
}
````

## Edição 8 — `src/ui/uiText.ts` · substituir (textos do painel)

Entram os textos do painel (`properties`) e dois `import type`; o resto igual.

**Substituir o arquivo inteiro por** (o `sha1sum` dele antes da edição tem de ser `5c2df45389540f2af9a5e0a0d1ceee724a20c3d4` — Edição 0; diferente = **PARE**):

````
/**
 * uiText.ts
 *
 * Os textos da interface, em pt-BR, num lugar só (DEC-025): uma tradução futura troca este
 * módulo, não os componentes. Atalho de teclado vai entre parênteses no próprio texto do botão.
 */

import type { AlignEdge, DistributeAxis } from '../canvas/SelectionLayout';
import type { Frame } from '../types/frame.types';
import type { GeometryKey } from './propertiesState';

export const UI_TEXT = {
  toolbar: 'Barra de ferramentas',
  undo: 'Desfazer (Ctrl+Z)',
  redo: 'Refazer (Ctrl+Shift+Z)',
  page: 'Página',
  align: {
    left: 'Alinhar à esquerda',
    hcenter: 'Centralizar na horizontal',
    right: 'Alinhar à direita',
    top: 'Alinhar ao topo',
    vcenter: 'Centralizar na vertical',
    bottom: 'Alinhar à base',
  } satisfies Record<AlignEdge, string>,
  /** Complemento do texto de alinhar: a referência muda com o número de frames (DEC-024). */
  alignTarget: { page: 'da página', selection: 'da seleção' },
  distribute: {
    horizontal: 'Distribuir na horizontal (3 ou mais)',
    vertical: 'Distribuir na vertical (3 ou mais)',
  } satisfies Record<DistributeAxis, string>,
  properties: {
    panel: 'Propriedades',
    none: 'Selecione um frame para ver as propriedades.',
    /** Com vários frames o painel não edita (DEC-026). */
    many: (count: number): string => `${count} frames selecionados`,
    manyHint: 'Alinhar e distribuir estão na barra de cima.',
    types: { text: 'Texto', image: 'Imagem', shape: 'Forma' } satisfies Record<
      Frame['type'],
      string
    >,
    geometry: 'Posição e tamanho',
    /** Rótulo curto (no campo) e nome inteiro (`title`/`aria-label`). */
    fields: {
      x: { short: 'X', long: 'Posição horizontal' },
      y: { short: 'Y', long: 'Posição vertical' },
      width: { short: 'L', long: 'Largura' },
      height: { short: 'A', long: 'Altura' },
    } satisfies Record<GeometryKey, { short: string; long: string }>,
    /** Por que o campo está desligado no texto que cresce. */
    grows: 'cresce com o texto',
  },
} as const;
````

## Edição 9 — `src/App.tsx` · substituir (o painel na coluna da direita)

O que muda: o `<aside>` com o `PropertiesPanel` depois do canvas, dois imports e o comentário do componente. Lógica, stores, ações e atalhos iguais.

**Substituir o arquivo inteiro por** (o `sha1sum` dele antes da edição tem de ser `58cd146fd7efc1a82d40f09309a384e2a34fc2b5` — Edição 0; diferente = **PARE**):

````
import { useStore } from 'zustand';
import styles from './App.module.css';
import { UrlProjectFiles } from './project/ProjectFiles';
import { createEditorStores } from './store/documentStore';
import { catalogoSimplesExample } from './template/__examples__/catalogo-simples.example';
import type { Transform } from './types/frame.types';
import { CanvasView } from './ui/CanvasView';
import { createEditorActions } from './ui/EditorActions';
import type { FrameBoxes } from './ui/EditorActions';
import { useEditorShortcuts } from './ui/EditorShortcuts';
import { PropertiesPanel } from './ui/PropertiesPanel';
import { Toolbar } from './ui/Toolbar';
import { UI_TEXT } from './ui/uiText';

/**
 * Pasta de projeto do exemplo, servida pelo Vite a partir de `public/exemplo/` (DEC-019).
 * No escopo do módulo: a mesma instância a cada renderização (é dependência de efeito).
 */
const exampleFiles = new UrlProjectFiles('/exemplo/');

/**
 * O editor aberto com o exemplo (DEC-021). Página inicial: `?page=<id>` na URL (ex.:
 * `?page=page-capa`), ou a de produto — atalho de desenvolvimento até existir a UI.
 */
const stores = createEditorStores(catalogoSimplesExample, {
  pageId: new URLSearchParams(window.location.search).get('page') ?? 'page-produto',
});

/** Quem fornece as caixas desenhadas: o `CanvasView` preenche enquanto o canvas existe. */
const canvasBoxes: { current: FrameBoxes | null } = { current: null };

/** Selecionar tudo, alinhar, distribuir e empurrar (DEC-024). No escopo do módulo: as mesmas sempre. */
const actions = createEditorActions(stores, () => canvasBoxes.current);

// Só no `npm run dev`: o console alcança os stores e as ações (ex.:
// `__editx.document.getState().undo()`, `__editx.actions.align('left')`).
if (import.meta.env.DEV) {
  (window as unknown as { __editx?: typeof stores & { actions: typeof actions } }).__editx = {
    ...stores,
    actions,
  };
}

/** O gesto no canvas troca a seleção (DEC-023, DEC-024). No escopo do módulo: a mesma função sempre. */
const selectFrames = (ids: string[]): void => stores.selection.getState().select(ids);

/** O arraste solto grava os `transform` novos — uma entrada de desfazer por gesto (DEC-021, DEC-024). */
const changeFrames = (changes: Record<string, Transform>): void =>
  stores.document.getState().setFrameTransforms(changes);

/**
 * O editor: a Toolbar em cima (desfazer, refazer, página, alinhar, distribuir — DEC-025) e a página
 * ativa no canvas, com seleção (um ou vários frames), mover, redimensionar, setas e os atalhos de
 * desfazer; à direita, o PropertiesPanel (posição e tamanho do frame selecionado — DEC-026). A
 * coluna do LayersList já está no layout, vazia.
 */
export default function App() {
  const template = useStore(stores.document, (state) => state.template);
  const pageId = useStore(stores.document, (state) => state.pageId);
  const selectedIds = useStore(stores.selection, (state) => state.selectedIds);
  useEditorShortcuts(stores, actions);
  return (
    <div className={styles.app}>
      <div className={styles.toolbar}>
        <Toolbar stores={stores} actions={actions} />
      </div>
      <div className={styles.canvas}>
        <CanvasView
          template={template}
          pageId={pageId}
          files={exampleFiles}
          selectedIds={selectedIds}
          onSelect={selectFrames}
          onFramesChange={changeFrames}
          boxes={canvasBoxes}
        />
      </div>
      <aside className={styles.properties} aria-label={UI_TEXT.properties.panel}>
        <PropertiesPanel stores={stores} />
      </aside>
    </div>
  );
}
````

## Edição 10 — `src/App.module.css` · substituir (coluna da direita)

Entra `.properties` (largura `--ui-panel-width`, borda à esquerda, rolagem própria); o comentário do topo fala do painel.

**Substituir o arquivo inteiro por** (o `sha1sum` dele antes da edição tem de ser `46481664eb74fabeb11e17bd120239a514b8552e` — Edição 0; diferente = **PARE**):

````
/*
 * App.module.css — o layout do editor (DEC-025, DEC-026): a Toolbar em cima, o canvas no meio e o
 * PropertiesPanel à direita. A coluna da esquerda é a do LayersList: vazia, ocupa zero até a WO dele.
 */

.app {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas:
    'toolbar toolbar toolbar'
    'layers canvas properties';
  height: 100%;
}

.toolbar {
  grid-area: toolbar;
}

.properties {
  grid-area: properties;
  width: var(--ui-panel-width);
  min-height: 0;
  overflow-y: auto;
  border-left: 1px solid var(--ui-border);
  background: var(--ui-surface);
}

.canvas {
  grid-area: canvas;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
````

## Edição 11 — `src/index.css` · substituir (duas variáveis)

Entram `--ui-muted` e `--ui-panel-width`.

**Substituir o arquivo inteiro por** (o `sha1sum` dele antes da edição tem de ser `64f5858b9ce4772ffbd9a5a9c9167458f3d42f84` — Edição 0; diferente = **PARE**):

````
/* index.css — reset mínimo e as variáveis da interface (DEC-025): os componentes usam as
   variáveis, não cores soltas, para os painéis herdarem o mesmo visual. */
:root {
  --ui-surface: #ffffff;
  --ui-border: #dadce0;
  --ui-text: #202124;
  --ui-disabled: #bdc1c6;
  --ui-muted: #5f6368;
  --ui-hover: #f1f3f4;
  --ui-accent: #1a73e8;
  --ui-toolbar-height: 44px;
  --ui-panel-width: 240px;
}

html,
body,
#root {
  margin: 0;
  height: 100%;
}

body {
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
}
````

## Edição 12a — `meta/STATUS.md` · Funcionando (painel)

A âncora é a linha inteira (longa); o texto novo a repete.

**Âncora:**

````
- **Toolbar** *(wo0025, DEC-025; conferido pelo chat no navegador embutido em 2026-11-30)* — barra fixa no topo: desfazer e refazer (ligados pelo histórico), a página mostrada (`<select>` com as páginas do documento, que solta o foco depois de trocar; o `?page=` segue como página inicial), alinhar (6 botões; um frame alinha à página, dois ou mais à seleção) e distribuir (2, com três ou mais). Ícones do `lucide-react` (1.77.0, exata), textos pt-BR com o atalho em `title`/`aria-label` (`ui/uiText.ts`); o que cada botão faz e quando liga em `ui/toolbarState.ts`, puro — UMA ação por botão. O `App` é uma grade com as colunas dos painéis já previstas. Testado em Node (W1–W6)
````

**Substituir por:**

````
- **PropertiesPanel, parte 1 — posição e tamanho** *(wo0027, DEC-026; conferência de tela pelo chat a fazer)* — coluna da direita: com um frame selecionável, o tipo e o id, e X, Y, largura e altura na unidade do documento; com vários, só «N frames selecionados»; sem seleção, um aviso. Campo de número com vírgula ou ponto (`ui/decimalText.ts`; recusa o que não é número), até 2 casas; Enter, Tab ou sair do campo grava UMA entrada de desfazer, Esc cancela; o campo guarda o frame de quando ganhou o foco e grava também ao ser desmontado (`ui/NumberField.tsx`). Largura e altura não ficam abaixo de 1 mm; no texto que cresce, o campo do eixo que cresce fica desligado. O que mostrar e como gravar em `ui/propertiesState.ts`, puro. Testado em Node (N1–N3, Q1–Q6)
- **Toolbar** *(wo0025, DEC-025; conferido pelo chat no navegador embutido em 2026-11-30)* — barra fixa no topo: desfazer e refazer (ligados pelo histórico), a página mostrada (`<select>` com as páginas do documento, que solta o foco depois de trocar; o `?page=` segue como página inicial), alinhar (6 botões; um frame alinha à página, dois ou mais à seleção) e distribuir (2, com três ou mais). Ícones do `lucide-react` (1.77.0, exata), textos pt-BR com o atalho em `title`/`aria-label` (`ui/uiText.ts`); o que cada botão faz e quando liga em `ui/toolbarState.ts`, puro — UMA ação por botão. O `App` é uma grade com as colunas dos painéis já previstas. Testado em Node (W1–W6)
````

## Edição 12b — `meta/STATUS.md` · Em Progresso

**Âncora:**

````
*Nada em progresso — o próximo item do backlog é o resto da UI mínima (PropertiesPanel, LayersList).*
````

**Substituir por:**

````
*Nada em progresso — o próximo item do backlog é a parte 2 do PropertiesPanel (texto, imagem, forma).*
````

## Edição 12c — `meta/STATUS.md` · Backlog (painel parte 1)

**Âncora:**

````
- [ ] UI mínima: PropertiesPanel + LayersList (sem estilização avançada) ← **próximo**
````

**Substituir por:**

````
- [ ] PropertiesPanel — parte 1 feita (estrutura, posição e tamanho: wo0027, DEC-026); parte 2: texto, imagem e forma, com a ação `setFrameProps` ← **próximo**
- [ ] LayersList — as camadas da página; travar, esconder e a ordem (`zIndex`) moram aqui, não no painel (DEC-026)
````

## Edição 12d — `meta/STATUS.md` · Última conversa, Onde parou e rodapé

**Âncora:**

````
**2026-11-30** — conferência de tela da Toolbar (wo0025) pelo chat; registro: wo0026. Detalhe em
`logs/2026-11-30.md`. Antes, em 2026-11-23: a análise da Toolbar decidida (DEC-025) e a wo0025 —
`logs/2026-11-23.md`.
**Onde parou:** Toolbar conferida no navegador embutido: página inteira abaixo da barra, alinhar, distribuir,
desfazer e refazer pelos botões numa entrada cada, seletor de página que solta o foco. Os três riscos da DEC-025
não apareceram.

---

*Próximo passo: a análise do PropertiesPanel ou do LayersList — qual primeiro é do dono.*
````

**Substituir por:**

````
**2026-11-30** — conferência de tela da Toolbar (wo0026), a análise do PropertiesPanel decidida pelo dono (DEC-026)
e a wo0027 (parte 1 do painel). Detalhe em `logs/2026-11-30.md`.
**Onde parou:** wo0027 aplicada (painel à direita com posição e tamanho). Falta a conferência de tela pelo chat:
digitar com vírgula, Enter e Esc, clicar noutro frame e no vazio com um campo aberto, Ctrl+Z dentro e fora do campo.

---

*Próximo passo: conferência de tela da wo0027 pelo chat; depois, a WO da parte 2 do painel (texto, imagem, forma).*
````

## Edição 13 — `meta/DECISIONS.md` · DEC-026 (nova, antes do template de ADR)

**Âncora:**

````
  caixas atrasadas segue aberta: botão que chame duas ações espera a correção.

---

## Template para novo ADR (copie e preencha)
````

**Substituir por:**

````
  caixas atrasadas segue aberta: botão que chame duas ações espera a correção.

---

## DEC-026 — PropertiesPanel: um frame, posição e tamanho mais o de cada tipo, estilo escolhido, grava ao confirmar

**Data:** 2026-11-30
**Status:** aceita
**Autor:** dono (as quatro escolhas de comportamento e a ordem) + chat (análise e desenho)

### Contexto
Depois da Toolbar (DEC-025), o PropertiesPanel é a primeira peça que edita o documento por campos. Um frame só mudava
arrastando; não havia como escolher estilo, coluna do CSV, ajuste da imagem, cor da forma ou o texto fixo (que não se
digita no canvas, DEC-018). Análise: `meta/analises/261130-ANALISE-properties-panel.md` — os tipos de frame, o store,
o estilo compartilhado (DEC-014/015), o Canva, o Figma e o InDesign.

### Decisão
- **O que entra (dono):** posição e tamanho (X, Y, L, A) e o que é de cada tipo — texto: estilo, texto fixo ou coluna,
  modo de ajuste; imagem: ajuste, alinhamento, raio, arquivo ou coluna; forma: preenchimento, traço, raio. Fora:
  girar (não desenhado), travar, esconder e `zIndex` (LayersList).
- **Estilo de texto (dono):** o painel ESCOLHE o estilo e mostra os valores dele só para ler. Editar estilos fica para
  uma interface de estilos (IDEAS).
- **Vários frames (dono):** o painel diz «N frames selecionados»; sem edição em lote (IDEAS).
- **Quando grava (dono):** ao confirmar — Enter, Tab ou sair do campo —, uma entrada de desfazer; Esc cancela; listas e
  cores gravam ao escolher.
- **Ordem (dono):** duas WOs — a wo0027 (estrutura, posição e tamanho) e a seguinte (texto, imagem, forma).
- **Como (chat):** campo de número em texto com leitor próprio (vírgula ou ponto, recusa o resto; nada de
  `parseFloat`), até 2 casas; limites do canvas (mínimo 1 mm; eixo que o texto faz crescer desligado); o que mostrar e
  como gravar é puro (`ui/propertiesState.ts`); o campo guarda o frame de quando ganhou o foco e grava também ao ser
  desmontado (a seleção muda no `mousedown`, antes do `blur`); rascunho local enquanto focado; posição e tamanho pelo
  `setFrameTransform`; a ação genérica `setFrameProps` entra na segunda WO, onde é usada.

### Alternativas consideradas
- **Só posição e tamanho** — o painel não resolveria o que dói (estilo, coluna, texto fixo, cor).
- **Editar o estilo no painel, com aviso** — o painel do frame mudaria outros frames; num catálogo, a página inteira.
- **Ajuste local por frame** (o `+` do InDesign) — campo novo no formato, no validador, no motor e no lote.
- **Campos com «Misto»** (Figma) — três estados por campo; é onde o Figma é mais criticado.
- **Gravar a cada tecla** — valores pela metade no documento («1» antes de «120»).

### Consequências
- **Positivas:** valor exato sem arrastar; o caminho campo → store → canvas → desfazer fica provado antes das seções
  por tipo.
- **Negativas:** «este preço maior» pede um estilo derivado, que ainda não tem interface; o canvas só mostra o valor
  novo depois de confirmar.
- **Riscos:** gravar no frame errado ao clicar noutro com um campo aberto; perder o digitado ao clicar no vazio;
  número em pt-BR gravado errado; Ctrl+Z dentro do campo desfazendo o digitado, e não o documento — conferência de
  tela pelo chat depois da wo0027.

---

## Template para novo ADR (copie e preencha)
````

## Edição 14 — `meta/ROADMAP.md` · F1 (painel parte 1)

**Âncora:**

````
- [ ] UI mínima: Toolbar (feita: wo0025, DEC-025) + PropertiesPanel + LayersList
````

**Substituir por:**

````
- [ ] UI mínima: Toolbar (feita: wo0025, DEC-025) + PropertiesPanel (parte 1 feita: wo0027, DEC-026) + LayersList
````

## Edição 15 — `meta/CHANGELOG.md` · Adicionado (painel)

A âncora é a linha inteira (longa); o texto novo a repete.

**Âncora:**

````
- Toolbar — barra fixa no topo com desfazer, refazer, a página mostrada, alinhar (6) e distribuir (2); ícones do `lucide-react` (dependência nova, 1.77.0 exata); textos em pt-BR (`ui/uiText.ts`); regra de cada botão pura e testada (`ui/toolbarState.ts`); `App` em grade com as colunas dos painéis previstas; variáveis `--ui-*` no `index.css`; `index.html` em pt-BR com o título «EditX». Ver DEC-025
````

**Substituir por:**

````
- Toolbar — barra fixa no topo com desfazer, refazer, a página mostrada, alinhar (6) e distribuir (2); ícones do `lucide-react` (dependência nova, 1.77.0 exata); textos em pt-BR (`ui/uiText.ts`); regra de cada botão pura e testada (`ui/toolbarState.ts`); `App` em grade com as colunas dos painéis previstas; variáveis `--ui-*` no `index.css`; `index.html` em pt-BR com o título «EditX». Ver DEC-025
- PropertiesPanel, parte 1 — coluna da direita com X, Y, largura e altura do frame selecionado, digitáveis com vírgula (`ui/decimalText.ts`), gravando ao confirmar numa entrada de desfazer (Esc cancela; `ui/NumberField.tsx`); com vários frames, só a contagem; regra do painel pura e testada (`ui/propertiesState.ts`). Ver DEC-026
````

## Edição 16 — `meta/IDEAS.md` · Adiadas (estilos, lote, contas)

**Âncora:**

````
- **Barra flutuante sobre a seleção** (Canva, Balsamiq) — descartada como primeira barra na DEC-025: precisa seguir a
  seleção no canvas (zoom, borda da página). **Volta quando** a barra fixa ficar longe demais do frame em uso (tela
  grande, página pequena).
````

**Substituir por:**

````
- **Barra flutuante sobre a seleção** (Canva, Balsamiq) — descartada como primeira barra na DEC-025: precisa seguir a
  seleção no canvas (zoom, borda da página). **Volta quando** a barra fixa ficar longe demais do frame em uso (tela
  grande, página pequena).
- **Interface de estilos de texto** (criar e editar estilos; «preço grande» baseado em «preço») — fora da DEC-026: o
  painel do frame só ESCOLHE o estilo, porque o estilo é compartilhado (DEC-014). **Volta quando** um template pedir
  um frame com letra diferente dos outros do mesmo estilo — aí um painel de estilos, com «Baseado em».
- **Edição em lote com «Misto»** (como o Figma) — fora da DEC-026: com vários frames o painel só conta. **Volta
  quando** o uso pedir mudar a mesma propriedade em vários frames de uma vez (mesma largura, mesma cor).
- **Contas nos campos de número** (`+ - * /`, como o Figma) — o `parseDecimal` recusa. **Volta quando** alguém pedir
  «somar 5 ao X» no campo.
````

## Edição 17 — `logs/2026-11-30.md` · a sua seção

O arquivo já tem as seções da wo0026 e duas do chat. Acrescente NO FIM a sua, `## Code (execução) — wo0027`, no formato do `meta/LOG-TEMPLATE.md` (Feito, Entregas, Arquivos modificados, Onde parei), com o corpo escrito por você. Não mexa nas outras seções.

---

## Fora de escopo

- As seções de texto, imagem e forma e a ação `setFrameProps` (a próxima WO); travar, esconder e `zIndex` (LayersList); girar; edição em lote, interface de estilos e contas nos campos (IDEAS).
- Mudar o `documentStore`, o canvas, as ações, os atalhos ou a Toolbar.

## Armadilhas desta WO

- **Python não serve:** `python3` do Git Bash desta máquina trava. Use `node`.
- **Nada de `Number(texto)` nem `parseFloat` num campo** — `parseDecimal` (o texto da Edição 1). Medido: `parseFloat('12,5')` = 12.
- **O `NumberField` grava ao ser desmontado** (o `useEffect` de limpeza com `[]`) — não «simplifique» tirando: clicar no vazio do canvas desmonta o painel antes do `blur`, e o digitado se perderia. Também não ponha o `frameId` na `key` do campo.
- **Prefixos de teste:** N (`decimalText`) e Q (`propertiesState`) — D e P já existem no projeto.
- **Os testes novos não importam React nem o DOM:** `decimalText.test.ts` e `propertiesState.test.ts` só tocam funções puras e os stores.
- **Cores só pelas variáveis `--ui-*`** — nenhum `#hex` nos `.module.css`.
- **Edições 12a, 12d, 13 e 15 têm âncoras longas** — recorte-as do arquivo, não da tela.
- **Não suba o `npm run dev` para «conferir»** — o dono deixa o dele rodando e o chat confere a tela.

---

## Depois de aplicar — conferência antes do commit

- [ ] `git status --short -uall` mostra **exatamente**: ` M logs/2026-11-30.md`, ` M meta/CHANGELOG.md`, ` M meta/CONTEXT.md`, ` M meta/DECISIONS.md`, ` M meta/IDEAS.md`, ` M meta/ROADMAP.md`, ` M meta/STATUS.md`, ` M src/App.module.css`, ` M src/App.tsx`, ` M src/index.css`, ` M src/ui/uiText.ts`, `?? meta/analises/261130-ANALISE-properties-panel.md`, `?? meta/workorders/261130-wo0027-properties-panel-geometria.md`, `?? src/ui/NumberField.tsx`, `?? src/ui/PropertiesPanel.module.css`, `?? src/ui/PropertiesPanel.tsx`, `?? src/ui/decimalText.test.ts`, `?? src/ui/decimalText.ts`, `?? src/ui/propertiesState.test.ts`, `?? src/ui/propertiesState.ts` (20 entradas). Um a mais ou a menos = **VERMELHO**.
- [ ] `npm run lint` — 0 erros e 0 avisos. `npm run build` — passa. Cru.
- [ ] `npm test` — passa com **pelo menos 230 testes** (221 + N1–N3 + Q1–Q6). Linha de resumo crua. Menos = **VERMELHO**.
- [ ] **Prova de vida 1 (a vírgula):** em `src/ui/decimalText.ts`, troque temporariamente `Number(trimmed.replace(',', '.'))` por `Number(trimmed)` e rode `npm test` — esperado **falhar só N1 e Q4** (2 testes). Restaure; verde. Cole as linhas cruas.
      - **Quem roda:** quem aplica. **Chega no ramo?** `decimalText.test.ts` → `parseDecimal`; `propertiesState.test.ts` → `geometryChange` → `parseDecimal`. **NÃO responde:** se o campo na tela chama o leitor — isso é a conferência de tela do chat.
- [ ] **Prova de vida 2 (o mínimo de 1 mm):** em `src/ui/propertiesState.ts`, troque temporariamente `value = Math.max(value, fromPx(toPx(MIN_FRAME_MM, 'mm'), unit));` por `value = Math.max(value, 0);` e rode `npm test` — esperado **falhar só Q4** (1 teste). Restaure; verde. Cole as linhas cruas.
      - **Quem roda:** quem aplica. **Chega no ramo?** `propertiesState.test.ts` → `geometryChange` → o limite. **NÃO responde:** se o frame aparece com 1 mm na tela.
- [ ] Conferências (`grep -c` conta LINHAS):
      - `grep -lE "from '(react|fabric|zustand)'" src/ui/decimalText.ts src/ui/decimalText.test.ts src/ui/propertiesState.ts src/ui/propertiesState.test.ts | wc -l` = 0
      - `grep -n "parseFloat" src/ui/decimalText.ts src/ui/propertiesState.ts src/ui/NumberField.tsx` = UMA linha, `src/ui/decimalText.ts:5:`, no comentário do topo (a medição) — nenhuma chamada
      - `grep -c "finish(true);" src/ui/NumberField.tsx` = 2 (no `blur` e na desmontagem)
      - `grep -cE "#[0-9a-fA-F]{3,6}" src/ui/PropertiesPanel.module.css src/App.module.css` = `0` nos dois
      - `grep -c "<PropertiesPanel stores={stores} />" src/App.tsx` = 1
      - `grep -c "^- \*\*PropertiesPanel, parte 1" meta/STATUS.md` = 1
      - `grep -c "^- \[ \] LayersList" meta/STATUS.md` = 1
      - `grep -c "^## DEC-026 " meta/DECISIONS.md` = 1
      - `grep -c "PropertiesPanel (parte 1 feita: wo0027" meta/ROADMAP.md` = 1
      - `grep -c "^- PropertiesPanel, parte 1" meta/CHANGELOG.md` = 1
      - `grep -c "^- \*\*Interface de estilos de texto\*\*" meta/IDEAS.md` = 1
      - `grep -c "^## Code (execução) — wo0027" logs/2026-11-30.md` = 1
      *(escritos pelo chat e simulados na VM Linux, não no seu shell — vermelho aqui é suspeita do instrumento: confira abrindo o arquivo.)*
- [ ] **Teste de tela:** NÃO é seu. O chat confere no navegador embutido com o `npm run dev` do dono.
- [ ] Nada aberto fora do repo.

## Relatório de aplicação *(quem aplica preenche ao terminar)*

Grave em `../AAMMDD-HHMM-code-editx-apply-wo0027.txt` (`date +%y%m%d-%H%M`, na hora), pela ferramenta de escrita de arquivo. Inclua as saídas cruas acima, `wc -l` dos arquivos novos e dos substituídos, e qualquer decisão sua. **Se o push falhar**, diga o erro cru e deixe o commit local.

## Commit — blocos separados, mensagem SEM acento

Na linha `Co-Authored-By`, troque `MODELO` pelo modelo que está aplicando (ex.: `Claude Sonnet 5.5`) — a assinatura é de quem aplica.

```
git add logs/2026-11-30.md meta/CHANGELOG.md meta/CONTEXT.md meta/DECISIONS.md meta/IDEAS.md meta/ROADMAP.md meta/STATUS.md meta/analises/261130-ANALISE-properties-panel.md meta/workorders/261130-wo0027-properties-panel-geometria.md src/App.module.css src/App.tsx src/index.css src/ui/NumberField.tsx src/ui/PropertiesPanel.module.css src/ui/PropertiesPanel.tsx src/ui/decimalText.test.ts src/ui/decimalText.ts src/ui/propertiesState.test.ts src/ui/propertiesState.ts src/ui/uiText.ts
```

```
git commit -m "feat(ui): painel de propriedades com posicao e tamanho do frame" -m "Coluna da direita com X, Y, largura e altura digitaveis com virgula, gravando ao confirmar numa entrada de desfazer (Esc cancela); com varios frames, so a contagem; regra do painel pura e testada. DEC-026, parte 1 (wo0027)." -m "Co-Authored-By: MODELO <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_011Thgau7MeSCcJyCaD9vXsd"
```

```
git push
```
