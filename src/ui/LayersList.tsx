import { Eye, EyeOff, GripVertical, Lock, LockOpen } from 'lucide-react';
import { useState } from 'react';
import type { DragEvent, JSX } from 'react';
import { useStore } from 'zustand';
import type { EditorStores } from '../store/documentStore';
import { clickLayer, commitReorder, layersState, toggleLayer } from './layersState';
import styles from './LayersList.module.css';
import { UI_TEXT } from './uiText';

export interface LayersListProps {
  stores: EditorStores;
}

const TEXT = UI_TEXT.layers;

/**
 * O painel da esquerda (DEC-028): os frames da página mostrada, o da frente em cima. Lê os stores e desenha; o que
 * mostrar e o que cada gesto faz é do `layersState.ts`. Clicar no nome seleciona (Shift soma e tira); travado e
 * escondido não se selecionam — o clique mostra a dica. O olho e o cadeado mudam o frame sem trocar a seleção dos
 * outros. Arrastar um item reordena: o marcador mostra onde ele cai, e soltar é uma entrada de desfazer.
 */
export function LayersList({ stores }: LayersListProps): JSX.Element {
  const template = useStore(stores.document, (s) => s.template);
  const pageId = useStore(stores.document, (s) => s.pageId);
  const selectedIds = useStore(stores.selection, (s) => s.selectedIds);
  const items = layersState(template, pageId, selectedIds);
  /** O item sendo arrastado e a posição onde cairia (0 = antes do primeiro, n = depois do último). */
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  /** O item travado ou escondido em que se clicou — mostra a dica embaixo dele. */
  const [notice, setNotice] = useState<string | null>(null);

  /** Metade de cima do item: cai antes dele; metade de baixo: depois. */
  const slotFor = (event: DragEvent<HTMLLIElement>, index: number): number => {
    const box = event.currentTarget.getBoundingClientRect();
    return event.clientY < box.top + box.height / 2 ? index : index + 1;
  };
  const endDrag = (): void => {
    setDragId(null);
    setDropAt(null);
  };

  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>{TEXT.panel}</h2>
      {items.length === 0 && <p className={styles.note}>{TEXT.empty}</p>}
      <ul className={styles.list}>
        {items.map((item, index) => {
          const classes = [
            styles.item,
            item.selected ? styles.selected : '',
            item.visible ? '' : styles.hidden,
            dragId === item.frameId ? styles.dragging : '',
            dropAt === index ? styles.dropBefore : '',
            dropAt === index + 1 && index === items.length - 1 ? styles.dropAfter : '',
          ].join(' ');
          return (
            <li
              key={item.frameId}
              className={classes}
              draggable
              title={TEXT.drag}
              onDragStart={(event) => {
                setDragId(item.frameId);
                setNotice(null);
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', item.frameId);
              }}
              onDragOver={(event) => {
                if (dragId === null) return;
                // Sem o preventDefault o navegador não deixa soltar aqui.
                event.preventDefault();
                setDropAt(slotFor(event, index));
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragId !== null && dropAt !== null) commitReorder(stores, dragId, dropAt);
                endDrag();
              }}
              onDragEnd={endDrag}
            >
              <GripVertical className={styles.grip} size={14} aria-hidden="true" />
              <button
                type="button"
                className={styles.name}
                onClick={(event) => {
                  const selected = clickLayer(stores, item.frameId, event.shiftKey);
                  setNotice(selected ? null : item.frameId);
                  // O foco volta ao corpo: as setas e o Ctrl+Z voltam ao editor.
                  event.currentTarget.blur();
                }}
              >
                <span className={styles.label}>{item.title}</span>
                <span className={styles.id}>{item.frameId}</span>
              </button>
              <button
                type="button"
                className={item.visible ? styles.toggle : `${styles.toggle} ${styles.on}`}
                title={item.visible ? TEXT.hide : TEXT.show}
                aria-label={`${item.visible ? TEXT.hide : TEXT.show}: ${item.title}`}
                onClick={(event) => {
                  toggleLayer(stores, item.frameId, 'visible');
                  event.currentTarget.blur();
                }}
              >
                {item.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button
                type="button"
                className={item.lock ? `${styles.toggle} ${styles.on}` : styles.toggle}
                title={item.lock ? TEXT.unlock : TEXT.lock}
                aria-label={`${item.lock ? TEXT.unlock : TEXT.lock}: ${item.title}`}
                onClick={(event) => {
                  toggleLayer(stores, item.frameId, 'lock');
                  event.currentTarget.blur();
                }}
              >
                {item.lock ? <Lock size={14} /> : <LockOpen size={14} />}
              </button>
              {notice === item.frameId && !item.selectable && (
                <p className={styles.hint}>{item.lock ? TEXT.locked : TEXT.hidden}</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
