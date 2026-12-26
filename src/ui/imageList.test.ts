import { describe, expect, it } from 'vitest';
import { searchImages, SHOWN_IMAGES } from './imageList';

describe('searchImages', () => {
  const paths = ['imagens/Café Preto.jpg', 'imagens/cafe-leite.jpg', 'logo.png'];

  it('AQ1: acha por qualquer pedaço do caminho, sem maiúsculas nem acentos, em qualquer ordem', () => {
    expect(searchImages(paths, 'CAFÉ').shown).toEqual(paths.slice(0, 2));
    expect(searchImages(paths, 'preto cafe').shown).toEqual([paths[0]]);
    expect(searchImages(paths, 'imagens leite').shown).toEqual([paths[1]]);
    expect(searchImages(paths, '  ').shown).toEqual(paths);
    expect(searchImages(paths, 'xyz')).toEqual({ shown: [], hidden: 0 });
  });

  it('AQ2: mostra até o limite e diz quantas ficaram de fora', () => {
    const many = Array.from({ length: SHOWN_IMAGES + 7 }, (_, index) => `f${index}.png`);
    const { shown, hidden } = searchImages(many, 'f');
    expect([shown.length, hidden]).toEqual([SHOWN_IMAGES, 7]);
  });
});
