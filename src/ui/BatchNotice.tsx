import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import type { BatchState } from '../store/batchStore';
import type { EditorStores } from '../store/documentStore';
import styles from './SaveNotice.module.css';
import { describeWarning } from './batchText';
import { UI_TEXT } from './uiText';

const TEXT = UI_TEXT.batch;

/** O andamento do lote e o resultado, com a lista do que não saiu como o template pede (DEC-032). */
export function BatchNotice({
  stores,
  batch,
}: {
  stores: EditorStores;
  batch: StoreApi<BatchState>;
}): JSX.Element | null {
  const { status, cancel, dismiss } = useStore(batch);
  const template = useStore(stores.document, (s) => s.template);
  if (status.kind === 'idle') return null;

  if (status.kind === 'running') {
    return (
      <div className={styles.notice} role="status">
        <div className={styles.text}>
          <p>{status.cancelling ? TEXT.cancelling : TEXT.progress(status.done, status.total)}</p>
          <progress className={styles.progress} value={status.done} max={status.total} />
        </div>
        <button
          type="button"
          className={styles.button}
          disabled={status.cancelling}
          onClick={cancel}
        >
          {TEXT.cancel}
        </button>
      </div>
    );
  }

  const warnings = status.kind === 'done' ? status.warnings : [];
  const message = {
    done: () => (status.kind === 'done' ? TEXT.done(status.count, status.where) : ''),
    cancelled: () => (status.kind === 'cancelled' ? TEXT.cancelled(status.kept, status.where) : ''),
    failed: () => (status.kind === 'failed' ? TEXT.failed(status.kept, status.where) : ''),
    denied: () => TEXT.denied,
  }[status.kind]();
  return (
    <div className={styles.notice} role="alert">
      <div className={styles.text}>
        <p>{message}</p>
        {warnings.length > 0 && (
          <>
            <p>{TEXT.warnings}</p>
            <ul className={styles.list}>
              {warnings.map((warning) => (
                <li key={`${warning.kind} ${warning.subject}`}>
                  {describeWarning(template, warning)} {TEXT.where(warning.files)}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <button type="button" className={styles.button} onClick={dismiss}>
        {TEXT.close}
      </button>
    </div>
  );
}
