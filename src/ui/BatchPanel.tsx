import { useMemo } from 'react';
import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import { planBatch } from '../export/BatchGenerator';
import type { BatchState } from '../store/batchStore';
import type { LoadedCsv } from '../store/csvStore';
import type { EditxTemplate } from '../template/TemplateSchema';
import styles from './DataPanel.module.css';
import { UI_TEXT } from './uiText';

const TEXT = UI_TEXT.batch;

/** O fim da seção «Dados»: que linhas entram no lote e o botão de gerar (DEC-032). O andamento é do `BatchNotice`. */
export function BatchPanel({
  template,
  data,
  batch,
  onStart,
}: {
  template: EditxTemplate;
  data: LoadedCsv;
  batch: StoreApi<BatchState>;
  onStart(): void;
}): JSX.Element {
  const running = useStore(batch, (state) => state.status.kind === 'running');
  const plan = useMemo(() => planBatch(template, data), [template, data]);
  const count = plan.items.length;
  return (
    <div className={styles.batch}>
      {plan.filter !== null && (
        <p className={styles.note}>
          {TEXT.filter(plan.filter, plan.rows.length, data.rows.length)}
        </p>
      )}
      {plan.missingColumn !== null && (
        <p className={styles.problem}>{TEXT.filterMissing(plan.missingColumn)}</p>
      )}
      {count === 0 && <p className={styles.note}>{TEXT.nothing}</p>}
      <button
        type="button"
        className={styles.primary}
        disabled={running || count === 0}
        onClick={onStart}
      >
        {TEXT.start(count)}
      </button>
    </div>
  );
}
