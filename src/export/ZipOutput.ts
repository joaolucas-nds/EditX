/**
 * ZipOutput.ts
 *
 * O lote num ZIP baixado, para quem não tem pasta que grave: Firefox, Safari e o exemplo (DEC-032). O ZIP é montado na
 * memória, então um lote grande sai em partes.
 */

import type JSZip from 'jszip';
import type { BatchOutput } from './BatchGenerator';

/** Tamanho a partir do qual começa outra parte. */
const PART_BYTES = 300 * 1024 * 1024;

/**
 * Abre o destino.
 *
 * @param name - o nome do ZIP, sem extensão
 * @param download - entrega um arquivo pronto ao usuário
 */
export async function openZipOutput(
  name: string,
  download: (fileName: string, content: Blob) => void,
  partBytes = PART_BYTES,
): Promise<BatchOutput> {
  // Só quem gera ZIP baixa a biblioteca.
  const { default: Zip } = await import('jszip');
  let zip: JSZip = new Zip();
  let size = 0;
  let part = 1;

  /** Entrega o que está montado. Sem compressão: o PNG já é comprimido, e tentar de novo só gasta tempo. */
  const deliver = async (fileName: string): Promise<void> => {
    download(fileName, await zip.generateAsync({ type: 'blob', compression: 'STORE' }));
    zip = new Zip();
    size = 0;
  };

  return {
    label: `${name}.zip`,
    keepsPartial: false,
    write: async (fileName, content) => {
      if (size > 0 && size + content.length > partBytes) {
        await deliver(`${name} parte ${part}.zip`);
        part += 1;
      }
      zip.file(fileName, content);
      size += content.length;
    },
    close: () => deliver(part === 1 ? `${name}.zip` : `${name} parte ${part}.zip`),
  };
}
