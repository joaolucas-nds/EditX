import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import { findFrame } from '../canvas/SelectionGeometry';
import type { EditorStores } from '../store/documentStore';
import type { ExportState } from '../store/exportStore';
import { layerTitle } from './layersState';
import styles from './SaveNotice.module.css';
import { UI_TEXT } from './uiText';

const text = UI_TEXT.export;

/**
 * O aviso de que a página exportada não saiu inteira, ou não saiu (DEC-032). O arquivo certo não avisa nada: o navegador já
 * mostra o download.
 */
export function ExportNotice({
  stores,
  exporter,
}: {
  stores: EditorStores;
  exporter: StoreApi<ExportState>;
}): JSX.Element | null {
  const { status, dismiss } = useStore(exporter);
  const template = useStore(stores.document, (s) => s.template);
  if (status.kind === 'idle' || status.kind === 'working') return null;
  /** O nome que o frame tem na lista de camadas; o id, se ele já foi apagado. */
  const titleOf = (frameId: string): string => {
    const frame = findFrame(template, frameId);
    return frame === undefined ? frameId : layerTitle(frame);
  };
  return (
    <div className={styles.notice} role="alert">
      {status.kind === 'failed' ? (
        <p>{text.failed}</p>
      ) : (
        <div className={styles.text}>
          <p>{text.done(status.fileName)}</p>
          <ul className={styles.list}>
            {status.problems.map(({ frameId, kind }) => (
              <li key={frameId}>{text.problems[kind](titleOf(frameId))}</li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" className={styles.button} onClick={dismiss}>
        {text.close}
      </button>
    </div>
  );
}
