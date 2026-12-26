import { Copy, Trash2 } from 'lucide-react';
import type { JSX, Ref } from 'react';
import { useStore } from 'zustand';
import type { EditorStores } from '../store/documentStore';
import type { EditorActions } from './EditorActions';
import { NumberField } from './NumberField';
import styles from './PropertiesPanel.module.css';
import { commitGeometry, propertiesState } from './propertiesState';
import { FrameSectionView } from './PropertySections';
import { UI_TEXT } from './uiText';

export interface PropertiesPanelProps {
  stores: EditorStores;
  actions: Pick<EditorActions, 'duplicate' | 'remove'>;
  /** O campo do texto fixo, que ganha o foco quando um texto é inserido (DEC-033). */
  contentRef?: Ref<HTMLTextAreaElement>;
  /** Abre a lista de imagens da pasta, para trocar o arquivo do frame (DEC-033). */
  onChooseImage(frameId: string): void;
}

const TEXT = UI_TEXT.properties;

/**
 * O painel da direita (DEC-026): as propriedades do frame selecionado. Lê os stores e desenha; o
 * que mostrar e como gravar é do `propertiesState.ts` e do `frameProps.ts`: posição e tamanho,
 * e a seção do tipo do frame (texto, imagem, forma — wo0029). No fim, duplicar e apagar (DEC-033),
 * que valem também para vários frames.
 */
export function PropertiesPanel({
  stores,
  actions,
  contentRef,
  onChooseImage,
}: PropertiesPanelProps): JSX.Element {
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
          <FrameSectionView
            stores={stores}
            frameId={state.frameId}
            section={state.section}
            brand={state.brand}
            contentRef={contentRef}
            onChooseImage={onChooseImage}
          />
        </>
      )}
      {state.kind !== 'none' && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.action}
            title={TEXT.duplicateHint}
            onClick={() => actions.duplicate()}
          >
            <Copy size={14} aria-hidden="true" />
            {TEXT.duplicate}
          </button>
          <button
            type="button"
            className={styles.action}
            title={TEXT.removeHint}
            onClick={() => actions.remove()}
          >
            <Trash2 size={14} aria-hidden="true" />
            {TEXT.remove}
          </button>
        </div>
      )}
    </div>
  );
}
