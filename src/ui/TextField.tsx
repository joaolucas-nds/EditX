import type { JSX, KeyboardEvent, Ref } from 'react';
import styles from './PropertiesPanel.module.css';
import { useDraft } from './useDraft';

export interface TextFieldProps {
  /** Nome do campo, em cima dele («Texto fixo»). */
  label: string;
  /** Dica no `title` (ex.: como confirmar). */
  title?: string;
  /** O valor do documento; sem foco, é o que o campo mostra. */
  value: string;
  /** `false`: o nome fica só no `aria-label` (o hexadecimal ao lado do seletor de cor). */
  showLabel?: boolean;
  /** Várias linhas (`<textarea>`): Enter quebra a linha e Ctrl+Enter confirma. */
  multiline?: boolean;
  /** O `<textarea>`, para quem precisa pôr o foco nele (só com `multiline`). */
  areaRef?: Ref<HTMLTextAreaElement>;
  /** O `<input>`, para o mesmo (sem `multiline`). */
  inputRef?: Ref<HTMLInputElement>;
  /** Grava o texto — a função de QUANDO o campo ganhou o foco (como no `NumberField`). */
  onCommit(text: string): void;
}

/**
 * Campo de texto do painel (DEC-026): o texto fixo de um frame, o caminho de uma imagem, a cor em
 * hexadecimal. Mesmas regras do `NumberField` — rascunho com foco, grava ao sair (e ao ser
 * desmontado), Esc cancela, só grava se o texto mudou. Numa linha, Enter confirma; em várias,
 * Enter é quebra de linha e Ctrl+Enter confirma.
 */
export function TextField({
  label,
  title,
  value,
  showLabel = true,
  multiline = false,
  areaRef,
  inputRef,
  onCommit,
}: TextFieldProps): JSX.Element {
  const draft = useDraft();

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      // O `blur` confirma e devolve o teclado ao editor.
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      draft.end(false);
      event.currentTarget.blur();
    }
  };
  const common = {
    'aria-label': label,
    value: draft.text ?? value,
    onFocus: () => draft.begin(value, onCommit),
    onChange: (event: { target: { value: string } }) => draft.change(event.target.value),
    onBlur: () => draft.end(true),
    onKeyDown,
  };

  return (
    <label className={styles.stack} title={title}>
      {showLabel && <span className={styles.fieldLabel}>{label}</span>}
      {multiline ? (
        <textarea ref={areaRef} className={styles.textarea} rows={3} {...common} />
      ) : (
        <input ref={inputRef} className={styles.textInput} type="text" {...common} />
      )}
    </label>
  );
}
