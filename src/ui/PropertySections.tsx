import type { JSX, Ref } from 'react';
import type { EditorStores } from '../store/documentStore';
import type { ColumnFormat } from '../template/TemplateSchema';
import { ChoiceField } from './ChoiceField';
import { ColorField } from './ColorField';
import {
  COLUMN_FORMATS,
  commitColumnFormat,
  commitProp,
  FILL_TYPES,
  IMAGE_ALIGNS,
  IMAGE_FITS,
  OVERFLOW_MODES,
  STROKE_STYLES,
} from './frameProps';
import type { FrameSection, PropKey, SourceState } from './frameProps';
import { NumberField } from './NumberField';
import styles from './PropertiesPanel.module.css';
import { TextField } from './TextField';
import { UI_TEXT } from './uiText';

const TEXT = UI_TEXT.properties;

export interface FrameSectionViewProps {
  stores: EditorStores;
  frameId: string;
  section: FrameSection;
  /** As cores da marca, para as amostras dos campos de cor. */
  brand: readonly { name: string; hex: string }[];
  /** O campo do texto fixo, que ganha o foco quando um texto é inserido (DEC-033). */
  contentRef?: Ref<HTMLTextAreaElement>;
  /** Abre a lista de imagens da pasta, para trocar o arquivo deste frame (DEC-033). */
  onChooseImage(frameId: string): void;
  /** Abre o estilo no painel (DEC-034). */
  onEditStyle(name: string): void;
}

/** As opções de uma lista, com os nomes em pt-BR. */
const choices = <T extends string>(values: readonly T[], names: Record<T, string>) =>
  values.map((value) => ({ value, label: names[value] }));

/** Os formatos da lista; o da coluna entra no topo se não for um deles (um `.editx` com dólar, por exemplo). */
function formatChoices(current: ColumnFormat) {
  const known = COLUMN_FORMATS.map((format) => ({
    value: format ?? '',
    label: TEXT.formats[format ?? 'none'],
  }));
  return known.some(({ value }) => value === (current ?? ''))
    ? known
    : [{ value: current ?? '', label: current ?? '' }, ...known];
}

/**
 * A seção do tipo do frame no PropertiesPanel (DEC-026, wo0029): texto, imagem ou forma. Só
 * desenha — o que mostrar e como gravar é do `frameProps.ts`. Cada campo tem como `key` o NOME
 * dele: trocar de frame do mesmo tipo mantém o mesmo campo (e o rascunho preso ao frame antigo).
 */
export function FrameSectionView({
  stores,
  frameId,
  section,
  brand,
  contentRef,
  onChooseImage,
  onEditStyle,
}: FrameSectionViewProps): JSX.Element {
  /** Quem grava o campo `key` — presa ao frame de AGORA; o campo a guarda no foco. */
  const commit = (key: PropKey) => (text: string) => {
    commitProp(stores, frameId, key, text);
  };

  /** Texto fixo, arquivo ou coluna — o que o papel do frame pede. */
  const source = (state: SourceState, staticKey: 'content' | 'src') =>
    state.role === 'data' ? (
      <ChoiceField
        key="csvColumn"
        label={TEXT.column}
        value={state.column}
        choices={state.columns.map((column) => ({
          value: column.csvName,
          label: column.mapped ? column.label : `${column.label} (${TEXT.unmapped})`,
        }))}
        onChoose={commit('csvColumn')}
      />
    ) : (
      <TextField
        key={staticKey}
        label={staticKey === 'content' ? TEXT.content : TEXT.src}
        title={staticKey === 'content' ? TEXT.contentHint : TEXT.srcHint}
        multiline={staticKey === 'content'}
        areaRef={contentRef}
        value={state.value}
        onCommit={commit(staticKey)}
      />
    );

  return (
    <section className={styles.section} aria-label={TEXT.sections[section.type]}>
      <h3 className={styles.sectionTitle}>{TEXT.sections[section.type]}</h3>
      <div className={styles.fields}>
        {section.type === 'text' && (
          <>
            <ChoiceField
              key="textStyle"
              label={TEXT.style}
              value={section.textStyle}
              choices={section.styleNames.map((name) => ({ value: name, label: name }))}
              onChoose={commit('textStyle')}
            />
            {section.style === null ? (
              <p className={styles.note}>{TEXT.styleError}</p>
            ) : (
              <p className={styles.styleInfo}>
                <span
                  className={styles.chip}
                  style={{ background: section.style.color }}
                  aria-hidden="true"
                />
                {section.style.fontFamily} · {section.style.fontWeight} · {section.style.fontSize}{' '}
                pt · {section.style.color}
              </p>
            )}
            <button
              type="button"
              className={styles.action}
              onClick={() => onEditStyle(section.textStyle)}
            >
              {TEXT.editStyle}
            </button>
            {source(section.source, 'content')}
            {section.source.role === 'data' && section.source.format !== undefined && (
              <ChoiceField
                key="columnFormat"
                label={TEXT.format}
                value={section.source.format ?? ''}
                choices={formatChoices(section.source.format)}
                onChoose={(value) => {
                  if (section.source.role !== 'data') return;
                  const format = value === '' ? null : (value as ColumnFormat);
                  commitColumnFormat(stores, section.source.column, format);
                }}
              />
            )}
            <ChoiceField
              key="overflowMode"
              label={TEXT.overflow}
              value={section.mode}
              choices={choices(OVERFLOW_MODES, TEXT.overflowModes)}
              onChoose={commit('overflowMode')}
            />
            {section.minFontSize !== null && (
              <NumberField
                key="minFontSize"
                label={TEXT.minFontSize.short}
                title={TEXT.minFontSize.long}
                unit="pt"
                value={section.minFontSize}
                onCommit={commit('minFontSize')}
              />
            )}
          </>
        )}
        {section.type === 'image' && (
          <>
            {source(section.source, 'src')}
            {section.source.role === 'static' && (
              <button
                type="button"
                className={styles.action}
                onClick={() => onChooseImage(frameId)}
              >
                {TEXT.choose}
              </button>
            )}
            <ChoiceField
              key="fit"
              label={TEXT.fit}
              value={section.fit}
              choices={choices(IMAGE_FITS, TEXT.fits)}
              onChoose={commit('fit')}
            />
            <ChoiceField
              key="align"
              label={TEXT.align}
              value={section.align}
              choices={choices(IMAGE_ALIGNS, TEXT.aligns)}
              onChoose={commit('align')}
            />
            <NumberField
              key="borderRadius"
              label={TEXT.borderRadius.short}
              title={TEXT.borderRadius.long}
              unit="mm"
              value={section.borderRadius}
              onCommit={commit('borderRadius')}
            />
          </>
        )}
        {section.type === 'shape' && (
          <>
            <ChoiceField
              key="fillType"
              label={TEXT.fill}
              value={section.fill.type}
              choices={choices(FILL_TYPES, TEXT.fillTypes)}
              onChoose={commit('fillType')}
            />
            {section.fill.type === 'solid' && (
              <ColorField
                key="fillColor"
                label={TEXT.fillColor}
                value={section.fill.color}
                swatches={brand}
                onCommit={commit('fillColor')}
              />
            )}
            <ColorField
              key="strokeColor"
              label={TEXT.strokeColor}
              value={section.stroke.color}
              swatches={brand}
              onCommit={commit('strokeColor')}
            />
            <div className={styles.grid}>
              <NumberField
                key="strokeWidth"
                label={TEXT.strokeWidth.short}
                title={TEXT.strokeWidth.long}
                unit="mm"
                value={section.stroke.width}
                onCommit={commit('strokeWidth')}
              />
              <NumberField
                key="borderRadius"
                label={TEXT.borderRadius.short}
                title={
                  section.radiusEnabled
                    ? TEXT.borderRadius.long
                    : `${TEXT.borderRadius.long} (${TEXT.rectOnly})`
                }
                unit="mm"
                value={section.borderRadius}
                disabled={!section.radiusEnabled}
                onCommit={commit('borderRadius')}
              />
            </div>
            <ChoiceField
              key="strokeStyle"
              label={TEXT.strokeStyle}
              value={section.stroke.style}
              choices={choices(STROKE_STYLES, TEXT.strokeStyles)}
              onChoose={commit('strokeStyle')}
            />
          </>
        )}
      </div>
    </section>
  );
}
