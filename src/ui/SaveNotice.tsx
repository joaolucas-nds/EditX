import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import type { SaveState } from '../store/saveStore';
import styles from './SaveNotice.module.css';
import { UI_TEXT } from './uiText';

const text = UI_TEXT.save;

/**
 * O aviso de que salvar não gravou (DEC-030), por cima do canvas: o arquivo mudou fora do editor (gravar por cima ou
 * cancelar), o navegador não deixou, ou falhou. Sem nada a dizer, não desenha.
 */
export function SaveNotice({ save }: { save: StoreApi<SaveState> }): JSX.Element | null {
  const { status, fileName, overwrite, dismiss } = useStore(save);
  if (status === 'idle' || status === 'saving') return null;
  const changed = status === 'changed';
  return (
    <div className={styles.notice} role="alert">
      <p>{text[status](fileName)}</p>
      {changed && (
        <button type="button" className={styles.button} onClick={() => void overwrite()}>
          {text.overwrite}
        </button>
      )}
      <button type="button" className={styles.button} onClick={dismiss}>
        {changed ? text.cancel : text.close}
      </button>
    </div>
  );
}
