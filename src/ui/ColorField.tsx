import { useEffect, useRef } from 'react';
import type { JSX } from 'react';
import styles from './PropertiesPanel.module.css';
import { TextField } from './TextField';
import { UI_TEXT } from './uiText';
import { useDraft } from './useDraft';

export interface ColorFieldProps {
  /** Nome do campo («Cor do traço»). */
  label: string;
  /** A cor do documento, `#RRGGBB`. */
  value: string;
  /** As cores da marca (`palette.brand`), oferecidas como amostras. */
  swatches: readonly { name: string; hex: string }[];
  /**
   * Grava a cor — o texto como veio (seletor, digitado ou amostra); quem grava normaliza
   * (`parseHexColor`). A função de QUANDO o campo ganhou o foco, como nos outros campos.
   */
  onCommit(text: string): void;
}

/**
 * Campo de cor do painel (DEC-026): o seletor do navegador, o hexadecimal em texto e as amostras
 * da marca. O seletor grava ao FECHAR (o evento `change` nativo — o `onChange` do React dispara a
 * cada passo do arraste e encheria o histórico), e também se o painel for desmontado com ele
 * aberto; o texto grava ao confirmar; a amostra, no clique.
 */
export function ColorField({ label, value, swatches, onCommit }: ColorFieldProps): JSX.Element {
  const picker = useDraft();
  const pickerRef = useRef<HTMLInputElement>(null);
  const { end } = picker;

  useEffect(() => {
    const input = pickerRef.current;
    if (input === null) return;
    const onClose = (): void => {
      end(true);
      // O seletor focado seguraria o teclado do editor (`isTypingTarget`).
      input.blur();
    };
    input.addEventListener('change', onClose);
    return () => input.removeEventListener('change', onClose);
  }, [end]);

  return (
    <div className={styles.stack}>
      <span className={styles.fieldLabel}>{label}</span>
      <div className={styles.colorRow}>
        <input
          ref={pickerRef}
          className={styles.picker}
          type="color"
          aria-label={`${label} (${UI_TEXT.properties.picker})`}
          value={(picker.text ?? value).toLowerCase()}
          onFocus={() => picker.begin(value.toLowerCase(), onCommit)}
          onChange={(event) => picker.change(event.target.value)}
          onBlur={() => picker.end(true)}
        />
        <TextField
          label={`${label} (${UI_TEXT.properties.hex})`}
          showLabel={false}
          value={value}
          onCommit={onCommit}
        />
      </div>
      {swatches.length > 0 && (
        <div className={styles.swatches}>
          {swatches.map((swatch) => (
            <button
              key={swatch.name}
              type="button"
              className={styles.swatch}
              style={{ background: swatch.hex }}
              title={`${swatch.name} ${swatch.hex}`}
              aria-label={`${swatch.name} ${swatch.hex}`}
              onClick={() => onCommit(swatch.hex)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
