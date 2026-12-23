import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import { linkColumn, missingColumns } from '../csv/ColumnMapper';
import { currentCsv } from '../store/csvStore';
import type { CsvState } from '../store/csvStore';
import type { EditorStores } from '../store/documentStore';
import { ChoiceField } from './ChoiceField';
import styles from './DataPanel.module.css';
import { UI_TEXT } from './uiText';

export interface DataPanelProps {
  stores: EditorStores;
  csv: StoreApi<CsvState>;
}

const TEXT = UI_TEXT.data;

/**
 * A seção «Dados», embaixo das camadas (DEC-031): importar o CSV da pasta do projeto, relê-lo depois de mudar a planilha
 * e resolver as colunas do template que ele não tem. Só desenha: ler é do `csvStore`, ligar é do `ColumnMapper`.
 */
export function DataPanel({ stores, csv }: DataPanelProps): JSX.Element {
  const template = useStore(stores.document, (s) => s.template);
  const state = useStore(csv);
  const { busy, choices, problem } = state;
  const { sourceFile } = template.csvMapping;
  const data = currentCsv(template, state);
  const missing = data === null ? [] : missingColumns(template, data.headers);

  return (
    <section className={styles.panel} aria-label={TEXT.panel}>
      <h2 className={styles.title}>{TEXT.panel}</h2>
      {sourceFile === undefined ? (
        <p className={styles.note}>{TEXT.none}</p>
      ) : (
        <p className={styles.file}>
          <strong>{sourceFile}</strong>
          <span className={styles.note}>
            {data === null ? TEXT.notLoaded : TEXT.summary(data.rows.length, data.headers.length)}
          </span>
        </p>
      )}

      <div role="status">
        {busy && <p className={styles.note}>{TEXT.reading}</p>}
        {problem !== null && (
          <p className={styles.problem}>
            {TEXT.problem(problem)}
            {data !== null && ` ${TEXT.kept}`}
          </p>
        )}
        {data !== null && data.overflowing.length > 0 && (
          <p className={styles.problem}>{TEXT.overflowing(data.overflowing)}</p>
        )}
      </div>

      {choices === null ? (
        <div className={styles.actions}>
          {sourceFile !== undefined && (
            <button
              type="button"
              className={styles.button}
              disabled={busy}
              onClick={() => void csv.getState().refresh()}
            >
              {TEXT.refresh}
            </button>
          )}
          <button
            type="button"
            className={styles.button}
            disabled={busy}
            onClick={() => void csv.getState().browse()}
          >
            {sourceFile === undefined ? TEXT.browse : TEXT.change}
          </button>
        </div>
      ) : (
        <div className={styles.actions}>
          <p className={styles.note}>{TEXT.choose}</p>
          {choices.map((name) => (
            <button
              key={name}
              type="button"
              className={styles.button}
              onClick={() => void csv.getState().load(name)}
            >
              {name}
            </button>
          ))}
          <button
            type="button"
            className={styles.button}
            onClick={() => csv.getState().cancelChoice()}
          >
            {TEXT.cancel}
          </button>
        </div>
      )}

      {data !== null && missing.length > 0 && (
        <div className={styles.missing}>
          <p className={styles.problem}>{TEXT.missing(missing.length)}</p>
          {missing.map((name) => (
            <ChoiceField
              key={name}
              label={name}
              value=""
              choices={[
                { value: '', label: TEXT.pick },
                ...data.headers.map((header) => ({ value: header, label: header })),
              ]}
              onChoose={(header) => {
                if (header === '') return;
                stores.document
                  .getState()
                  .updateTemplate(`ligar ${name} a ${header}`, (draft) =>
                    linkColumn(draft, name, header),
                  );
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
