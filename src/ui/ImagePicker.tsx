import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { decodeImageInBrowser } from '../canvas/FrameImage';
import type { ProjectData } from '../project/ProjectFiles';
import type { PickedImage } from '../template/FrameFactory';
import { searchImages } from './imageList';
import styles from './ImagePicker.module.css';
import { UI_TEXT } from './uiText';

export interface ImagePickerProps {
  files: Pick<ProjectData, 'read' | 'listImages'>;
  onPick(image: PickedImage): void;
  /** Fechou sem escolher (Esc, «Cancelar» ou clique fora). */
  onClose(): void;
}

const TEXT = UI_TEXT.images;

/**
 * A lista de imagens da pasta do projeto (DEC-033), numa janela por cima do editor: busca pelo nome, e um clique
 * escolhe. A pasta é lida de novo a cada abertura — o arquivo que o usuário acabou de pôr nela aparece. A imagem é
 * aberta ANTES de ser entregue: dá a proporção do frame, e a que não abre é recusada aqui, não vira erro na página.
 */
export function ImagePicker({ files, onPick, onClose }: ImagePickerProps): JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);
  /** Fechada no meio da leitura de uma imagem, a escolha não vale mais. */
  const openRef = useRef(true);
  const [paths, setPaths] = useState<string[] | null>(null);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    openRef.current = true;
    // Já aberta na 2ª montagem do StrictMode: `showModal` de novo lançaria em navegador mais velho.
    if (dialogRef.current?.open === false) dialogRef.current.showModal();
    files.listImages().then(
      (found) => {
        if (openRef.current) setPaths(found);
      },
      (error: unknown) => {
        console.error(error);
        if (openRef.current) setProblem(TEXT.failed);
      },
    );
    return () => {
      openRef.current = false;
    };
  }, [files]);

  const pick = async (path: string): Promise<void> => {
    if (busy) return; // uma por vez; desligar os botões tiraria o foco da janela
    setBusy(true);
    setProblem(null);
    try {
      const file = await files.read(path);
      if (file === null) throw new Error(`${path}: não encontrado`);
      const { width, height } = await decodeImageInBrowser(file);
      if (openRef.current) onPick({ path, width, height });
    } catch (error) {
      console.error(error);
      if (!openRef.current) return;
      setProblem(TEXT.unreadable(path));
      setBusy(false);
    }
  };

  const { shown, hidden } = searchImages(paths ?? [], query);
  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={TEXT.title}
      onClose={onClose}
      onClick={(event) => {
        // O alvo é o próprio <dialog> só no clique fora do conteúdo.
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className={styles.content}>
        <h2 className={styles.title}>{TEXT.title}</h2>
        <input
          type="search"
          className={styles.search}
          placeholder={TEXT.search}
          aria-label={TEXT.search}
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div role="status">
          {problem !== null && <p className={styles.problem}>{problem}</p>}
          {paths === null && problem === null && <p className={styles.note}>{TEXT.loading}</p>}
          {paths?.length === 0 && <p className={styles.note}>{TEXT.none}</p>}
          {paths !== null && paths.length > 0 && shown.length === 0 && (
            <p className={styles.note}>{TEXT.noMatch}</p>
          )}
        </div>
        <ul className={styles.list} aria-busy={busy}>
          {shown.map((path) => {
            const cut = path.lastIndexOf('/') + 1;
            return (
              <li key={path}>
                <button type="button" className={styles.item} onClick={() => void pick(path)}>
                  <span>{path.slice(cut)}</span>
                  {cut > 0 && <span className={styles.folder}>{path.slice(0, cut - 1)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {hidden > 0 && <p className={styles.note}>{TEXT.more(hidden)}</p>}
        <button type="button" className={styles.cancel} onClick={() => dialogRef.current?.close()}>
          {TEXT.cancel}
        </button>
      </div>
    </dialog>
  );
}
