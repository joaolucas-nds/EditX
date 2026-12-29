import { ArrowLeft, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { JSX, ReactNode, Ref } from 'react';
import { useStore } from 'zustand';
import { findFrame } from '../canvas/SelectionGeometry';
import { tightTexts } from '../canvas/TextFit';
import type { TightText } from '../canvas/TextFit';
import type { EditorStores } from '../store/documentStore';
import { isPriceStyle } from '../template/FrameFactory';
import type { StyleNameProblem } from '../template/StyleEdits';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { FontRegistry } from '../text/FontRegistry';
import { ChoiceField } from './ChoiceField';
import { ColorField } from './ColorField';
import { formatDecimal } from './decimalText';
import { layerTitle } from './layersState';
import { NumberField } from './NumberField';
import styles from './PropertiesPanel.module.css';
import { RemoveStyle } from './RemoveStyle';
import {
  commitStyle,
  commitStyleName,
  inheritStyleProp,
  removeStyleFrom,
  selectedTexts,
  TEXT_ALIGNS,
  TEXT_CASES,
  VERTICAL_ALIGNS,
} from './styleProps';
import type { StyleKey, StyleState } from './styleProps';
import { TextField } from './TextField';
import { UI_TEXT } from './uiText';

const TEXT = UI_TEXT.styles;

/** As opções de uma lista; o valor atual entra no topo se não for uma delas (um `.editx` com texto justificado). */
function choices<T extends string>(
  values: readonly T[],
  names: Record<string, string>,
  now: string,
) {
  const known = values.map((value) => ({ value: value as string, label: names[value] }));
  return known.some(({ value }) => value === now)
    ? known
    : [{ value: now, label: names[now] ?? now }, ...known];
}

/** Os textos que não cabem, medidos de novo a cada mudança do que está na tela. */
function useTightTexts(shown: EditxTemplate, name: string, fonts: FontRegistry): TightText[] {
  const [tight, setTight] = useState<TightText[]>([]);
  useEffect(() => {
    let alive = true;
    tightTexts(shown, name, fonts).then(
      (found) => {
        if (alive) setTight(found);
      },
      (error: unknown) => console.error('Falha ao conferir se os textos cabem:', error),
    );
    return () => {
      alive = false;
    };
  }, [shown, name, fonts]);
  return tight;
}

export interface StylePanelProps {
  stores: EditorStores;
  state: StyleState;
  /** O template com a linha do CSV mostrada: é nele que se mede se o texto cabe. */
  shown: EditxTemplate;
  fonts: FontRegistry;
  /** O campo do nome, que ganha o foco num estilo recém-criado. */
  nameRef?: Ref<HTMLInputElement>;
  onBack(): void;
  /** O estilo mudou de nome: quem guarda qual está aberto o acompanha. */
  onRenamed(name: string): void;
  /** Cria um estilo ligado a este e o abre. */
  onCreate(): void;
}

/**
 * O painel da direita em modo «estilo» (DEC-034): edita um estilo de texto, que vale para todos os textos que o usam, e diz
 * quais deles não cabem na caixa. Só desenha — o que mostrar e como gravar é do `styleProps.ts`; se cabe, do `TextFit.ts`.
 */
export function StylePanel({
  stores,
  state,
  shown,
  fonts,
  nameRef,
  onBack,
  onRenamed,
  onCreate,
}: StylePanelProps): JSX.Element {
  const { name, values, usage, parent, dependents } = state;
  const tight = useTightTexts(shown, name, fonts);
  const { template } = stores.document.getState();
  const selectedIds = useStore(stores.selection, (s) => s.selectedIds);
  const [problem, setProblem] = useState<StyleNameProblem | null>(null);

  // O nome de AGORA, não o de quando o campo ganhou o foco: sair do campo «Nome» com Tab põe o foco no seguinte antes de a
  // tela redesenhar, e ele gravaria no nome velho, que não existe mais. Trocar de estilo desmonta o painel.
  const current = useRef(name);
  current.current = name;

  /** Quem grava o campo. */
  const commit = (key: StyleKey) => (text: string) => {
    commitStyle(stores, current.current, key, text);
  };

  const rename = (text: string): void => {
    const result = commitStyleName(stores, current.current, text);
    setProblem('problem' in result ? result.problem : null);
    if ('problem' in result) return;
    current.current = result.name;
    onRenamed(result.name);
  };

  /** Um campo, e num estilo com pai, de quem vem o valor. */
  const row = (key: StyleKey, field: ReactNode): JSX.Element => (
    <div
      key={key}
      className={parent !== null && !state.own.has(key) ? styles.inherited : undefined}
    >
      {field}
      {parent !== null &&
        (state.own.has(key) ? (
          <button
            type="button"
            className={styles.link}
            onClick={() => inheritStyleProp(stores, name, key)}
          >
            {TEXT.inherit(parent)}
          </button>
        ) : (
          <span className={styles.origin}>{TEXT.inherited(parent)}</span>
        ))}
    </div>
  );

  /** Leva ao texto: a página dele e, se não está travado, a seleção — que fecha o modo «estilo». */
  const goTo = ({ frameId, pageId }: TightText): void => {
    const { pageId: current, setPage } = stores.document.getState();
    if (current !== pageId) setPage(pageId);
    if (findFrame(template, frameId)?.lock === false) stores.selection.getState().select([frameId]);
  };

  return (
    <div className={styles.panel}>
      <button type="button" className={styles.link} onClick={onBack}>
        <ArrowLeft size={14} aria-hidden="true" />
        {TEXT.back}
      </button>
      <h2 className={styles.title}>{TEXT.title(name)}</h2>
      <p className={styles.note}>{TEXT.usage(usage.texts, usage.pages)}</p>
      {dependents.length > 0 && <p className={styles.note}>{TEXT.dependents(dependents)}</p>}

      <div role="status">
        {tight.length > 0 && (
          <div className={styles.tight}>
            <p>{TEXT.tight(tight.length)}</p>
            <ul>
              {tight.map((text) => {
                const frame = findFrame(template, text.frameId);
                return (
                  <li key={text.frameId}>
                    <button type="button" className={styles.link} onClick={() => goTo(text)}>
                      {frame === undefined ? text.frameId : layerTitle(frame)}
                    </button>
                    <span className={styles.origin}>
                      {TEXT.fit(formatDecimal(text.used), formatDecimal(text.asked), text.clipped)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className={styles.fields}>
        <div>
          <TextField label={TEXT.name} value={name} inputRef={nameRef} onCommit={rename} />
          {problem !== null && (
            <span className={styles.nameProblem} role="alert">
              {TEXT.nameProblems[problem]}
            </span>
          )}
          {isPriceStyle(name) && <span className={styles.origin}>{TEXT.price}</span>}
        </div>
        <p className={styles.note}>
          {TEXT.family}: {values.fontFamily}
        </p>
        {row(
          'fontSize',
          <NumberField
            label={TEXT.fontSize}
            title={TEXT.fontSize}
            unit="pt"
            value={values.fontSize}
            onCommit={commit('fontSize')}
          />,
        )}
        {row(
          'fontWeight',
          <ChoiceField
            label={TEXT.fontWeight}
            value={String(values.fontWeight)}
            choices={choices(state.weights.map(String), TEXT.weights, String(values.fontWeight))}
            onChoose={commit('fontWeight')}
          />,
        )}
        {row(
          'color',
          <ColorField
            label={TEXT.color}
            value={values.color}
            swatches={template.palette.brand}
            onCommit={commit('color')}
          />,
        )}
        {row(
          'align',
          <ChoiceField
            label={TEXT.align}
            value={values.align}
            choices={choices(TEXT_ALIGNS, TEXT.aligns, values.align)}
            onChoose={commit('align')}
          />,
        )}
        {row(
          'verticalAlign',
          <ChoiceField
            label={TEXT.verticalAlign}
            value={values.verticalAlign}
            choices={choices(VERTICAL_ALIGNS, TEXT.verticalAligns, values.verticalAlign)}
            onChoose={commit('verticalAlign')}
          />,
        )}
        {row(
          'transform',
          <ChoiceField
            label={TEXT.transform}
            value={values.transform}
            choices={choices(TEXT_CASES, TEXT.cases, values.transform)}
            onChoose={commit('transform')}
          />,
        )}
        {row(
          'lineHeight',
          <NumberField
            label={TEXT.lineHeight.short}
            title={TEXT.lineHeight.long}
            unit="×"
            value={values.lineHeight}
            onCommit={commit('lineHeight')}
          />,
        )}
        {row(
          'letterSpacing',
          <NumberField
            label={TEXT.letterSpacing.short}
            title={TEXT.letterSpacing.long}
            unit="%"
            value={values.letterSpacing * 100}
            onCommit={commit('letterSpacing')}
          />,
        )}
      </div>

      <div className={styles.styleActions}>
        <button type="button" className={styles.action} onClick={onCreate}>
          <Plus size={14} aria-hidden="true" />
          {TEXT.create(selectedTexts(template, selectedIds, name).length)}
        </button>
        <RemoveStyle
          state={state}
          onRemove={(replacement) => {
            if (removeStyleFrom(stores, name, replacement)) onBack();
          }}
        />
      </div>
    </div>
  );
}
