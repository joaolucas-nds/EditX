/**
 * TextFit.ts
 *
 * Quais textos não cabem na caixa fixa com o tamanho que o estilo pede (DEC-034): no `fixed-shrink` a letra sai menor, e
 * no `fixed-clip` o texto sai cortado. Sem este aviso, aumentar um estilo pode não mudar nada na página e parecer defeito.
 * Mede com o mesmo motor do desenho; recebe o template JÁ com a linha do CSV mostrada.
 */

import { dependentsOf, resolveStyle } from '../template/StyleRegistry';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { FontRegistry } from '../text/FontRegistry';
import { frameRect, frameText } from '../text/TextDrawing';
import { layoutText } from '../text/TextLayout';

/** Um texto que não sai como o estilo pede. */
export interface TightText {
  frameId: string;
  pageId: string;
  /** O tamanho que o estilo pede, em pt. */
  asked: number;
  /** O tamanho que saiu, em pt. */
  used: number;
  /** Mesmo assim o texto passa da caixa e é cortado. */
  clipped: boolean;
}

/**
 * Os textos visíveis, de todas as páginas, com o estilo `name` ou um que herda dele, que não cabem na caixa fixa.
 *
 * @throws StyleRegistryError se o estilo não existe; Error (promessa rejeitada) se uma fonte não carrega.
 */
export async function tightTexts(
  template: EditxTemplate,
  name: string,
  fonts: FontRegistry,
): Promise<TightText[]> {
  const { textStyles, document } = template;
  const names = new Set([name, ...dependentsOf(textStyles, name)]);
  const found: TightText[] = [];
  for (const page of template.pages) {
    for (const frame of page.frames) {
      if (frame.type !== 'text' || !frame.visible || !names.has(frame.textStyle)) continue;
      if (!frame.overflow.mode.startsWith('fixed-')) continue;
      const style = resolveStyle(textStyles, frame.textStyle);
      const { width, height } = frameRect(frame, document);
      const { fontSize, clipped } = layoutText({
        text: frameText(frame),
        font: await fonts.load(style.fontFamily, style.fontWeight),
        style,
        overflow: frame.overflow,
        width,
        height,
      });
      if (fontSize < style.fontSize || clipped) {
        found.push({
          frameId: frame.id,
          pageId: page.id,
          asked: style.fontSize,
          used: fontSize,
          clipped,
        });
      }
    }
  }
  return found;
}
