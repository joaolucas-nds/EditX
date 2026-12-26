import { ChevronLeft, ChevronRight, Image as ImageIcon, Type } from 'lucide-react';
import { useMemo } from 'react';
import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import { unreadableCells } from '../csv/CellFormat';
import { linkColumn, missingColumns } from '../csv/ColumnMapper';
import type { BatchState } from '../store/batchStore';
import { currentCsv } from '../store/csvStore';
import type { CsvState } from '../store/csvStore';
import type { EditorStores } from '../store/documentStore';
import { columnBlock } from '../template/FrameFactory';
import { BatchPanel } from './BatchPanel';
import { ChoiceField } from './ChoiceField';
import type { EditorActions } from './EditorActions';
import styles from './DataPanel.module.css';
import { UI_TEXT } from './uiText';

export interface DataPanelProps {
  stores: EditorStores;
  actions: Pick<EditorActions, 'insertColumn'>;
  csv: StoreApi<CsvState>;
  batch: StoreApi<BatchState>;
  onStartBatch(): void;
}

const TEXT = UI_TEXT.data;

/**
 * A seção «Dados», embaixo das camadas (DEC-031): importar o CSV da pasta do projeto, relê-lo depois de mudar a planilha,
 * escolher a linha que a página mostra, inserir uma coluna na página (DEC-033), resolver as colunas do template que ele não tem e gerar o lote. Só desenha: ler e escolher a
 * linha são do `csvStore`, ligar é do `ColumnMapper`.
 */
export function DataPanel({
  stores,
  actions,
  csv,
  batch,
  onStartBatch,
}: DataPanelProps): JSX.Element {
  const template = useStore(stores.document, (s) => s.template);
  const pageId = useStore(stores.document, (s) => s.pageId);
  const state = useStore(csv);
  const { busy, choices, problem } = state;
  const { sourceFile } = template.csvMapping;
  const data = currentCsv(template, state);
  // Percorre todas as linhas: só quando os dados ou o template mudam, não a cada troca de linha.
  const unreadable = useMemo(
    () => (data === null ? [] : unreadableCells(template, data)),
    [template, data],
  );
  // Na ordem do CSV; importar já pôs todas na lista do template.
  const columns = (data?.headers ?? []).flatMap((header) => {
    const column = template.csvMapping.columns.find((candidate) => candidate.csvName === header);
    return column === undefined
      ? []
      : [{ ...column, block: columnBlock(template, pageId, column.type) }];
  });
  /** O mesmo motivo vale para todas as desligadas: dito uma vez. */
  const block = columns.find((column) => column.block !== null)?.block ?? null;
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
        {unreadable.map(({ label, lines }) => (
          <p key={label} className={styles.problem}>
            {TEXT.unreadable(label, lines)}
          </p>
        ))}
      </div>

      {data !== null && data.rows.length > 0 && (
        <div className={styles.preview}>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={state.preview}
              onChange={(event) => {
                csv.getState().setPreview(event.target.checked);
                // O foco volta ao corpo: com a caixa focada, os atalhos do editor não valem (DEC-025).
                event.currentTarget.blur();
              }}
            />
            {TEXT.preview}
          </label>
          {state.preview && (
            <div className={styles.rows}>
              <button
                type="button"
                className={styles.step}
                title={TEXT.previous}
                aria-label={TEXT.previous}
                disabled={state.row === 0}
                onClick={() => csv.getState().showRow(state.row - 1)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <span className={styles.rowText}>
                {TEXT.row(state.row + 1, data.rows.length)}
                <span className={styles.excel}>{TEXT.excelRow(data.lines[state.row])}</span>
              </span>
              <button
                type="button"
                className={styles.step}
                title={TEXT.next}
                aria-label={TEXT.next}
                disabled={state.row === data.rows.length - 1}
                onClick={() => csv.getState().showRow(state.row + 1)}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {columns.length > 0 && (
        <div className={styles.insert}>
          <h3 className={styles.subtitle}>{TEXT.insert}</h3>
          {block !== null && <p className={styles.note}>{TEXT.blocked[block]}</p>}
          <div className={styles.columns}>
            {columns.map((column) => {
              const Icon = column.type === 'image' ? ImageIcon : Type;
              return (
                <button
                  key={column.csvName}
                  type="button"
                  className={styles.column}
                  title={TEXT.insertColumn(column.label)}
                  aria-label={TEXT.insertColumn(column.label)}
                  disabled={column.block !== null}
                  onClick={() => actions.insertColumn(column.csvName)}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span className={styles.columnName}>{column.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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
      {data !== null && (
        <BatchPanel template={template} data={data} batch={batch} onStart={onStartBatch} />
      )}
    </section>
  );
}
