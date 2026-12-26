/**
 * NewProject.ts
 *
 * O projeto do zero (DEC-033), PURO: um template com uma página em branco, do formato escolhido, e os quatro estilos de
 * texto que ele precisa ter — a tela ainda não cria estilos (F2), e sem nenhum não se insere texto. Quem o grava na pasta
 * é o `openProject.ts`.
 */

import type { TextStyleProps } from '../types/frame.types';
import type { DocumentSettings, DocumentType, EditxTemplate, TextStyleMap } from './TemplateSchema';

/** Os formatos que um projeto novo oferece. */
export type ProjectFormat = 'a4-portrait' | 'a4-landscape' | 'story' | 'post';

/** O corpo de cada estilo, em pt. */
interface StyleSizes {
  title: number;
  subtitle: number;
  body: number;
  price: number;
}

interface FormatSpec {
  type: DocumentType;
  document: DocumentSettings;
  sizes: StyleSizes;
}

/** Papel: sangria de 3 mm e 300 dpi, o que a gráfica pede. */
const PAPER = { unit: 'mm', dpi: 300, bleed: 3, colorMode: 'CMYK' } as const;
/** Tela: o PNG sai com estes pixels, 1 para 1; o `dpi` não conta (`PagePainter.ts`). */
const SCREEN = { unit: 'px', dpi: 96, bleed: 0, colorMode: 'RGB' } as const;

const PAPER_SIZES: StyleSizes = { title: 40, subtitle: 24, body: 14, price: 48 };
/** Maiores que no papel: 1080 px são vistos na largura de um celular. */
const SCREEN_SIZES: StyleSizes = { title: 60, subtitle: 38, body: 26, price: 64 };

const SPECS: Record<ProjectFormat, FormatSpec> = {
  'a4-portrait': {
    type: 'poster',
    document: { ...PAPER, width: 210, height: 297, orientation: 'portrait' },
    sizes: PAPER_SIZES,
  },
  'a4-landscape': {
    type: 'poster',
    document: { ...PAPER, width: 297, height: 210, orientation: 'landscape' },
    sizes: PAPER_SIZES,
  },
  story: {
    type: 'story',
    document: { ...SCREEN, width: 1080, height: 1920, orientation: 'portrait' },
    sizes: SCREEN_SIZES,
  },
  post: {
    type: 'poster',
    document: { ...SCREEN, width: 1080, height: 1080, orientation: 'portrait' },
    sizes: SCREEN_SIZES,
  },
};

/** Os formatos na ordem da tela, com as medidas para desenhar a miniatura. */
export const PROJECT_FORMATS: readonly { id: ProjectFormat; width: number; height: number }[] = (
  Object.keys(SPECS) as ProjectFormat[]
).map((id) => ({ id, width: SPECS[id].document.width, height: SPECS[id].document.height }));

const TEXT_COLOR = '#1F1F1F';
const PRICE_COLOR = '#C1121F';

/** Um estilo completo: nenhum herda de outro, para mudar um não mexer nos demais sem o usuário esperar. */
const style = (
  fontWeight: number,
  fontSize: number,
  lineHeight: number,
  color = TEXT_COLOR,
): { basedOn: null } & TextStyleProps => ({
  fontFamily: 'Montserrat',
  fontWeight,
  fontSize,
  lineHeight,
  letterSpacing: 0,
  color,
  align: 'left',
  verticalAlign: 'top',
  transform: 'none',
  decoration: 'none',
  basedOn: null,
});

/** Os quatro estilos (DEC-033). A ordem conta: o texto novo nasce com o primeiro (`newTextStyle`). */
const stylesFor = (sizes: StyleSizes): TextStyleMap => ({
  título: style(700, sizes.title, 1.1),
  subtítulo: style(600, sizes.subtitle, 1.2),
  texto: style(400, sizes.body, 1.3),
  preço: style(800, sizes.price, 1, PRICE_COLOR),
});

/** O que o projeto novo recebe de fora. */
export interface NewProjectInfo {
  name: string;
  /** Identificador único (UUID). */
  id: string;
  /** O instante da criação. */
  now: Date;
  /** Onde ficam as fotos do CSV, relativo ao `.editx`; `.` = ao lado dele. */
  imageBasePath: string;
}

/**
 * Um template com uma página em branco no formato pedido (DEC-033), válido para o `validateTemplate`.
 *
 * A página NÃO nasce marcada como de dados: sem nenhuma marcada, repete-se a que tiver frame de dados (`dataPages`), e um
 * cartaz só com texto fixo não sai igual uma vez por linha.
 */
export function newTemplate(format: ProjectFormat, info: NewProjectInfo): EditxTemplate {
  const { type, document, sizes } = SPECS[format];
  const createdAt = info.now.toISOString();
  return {
    version: '0.1.0',
    id: info.id,
    name: info.name,
    type,
    createdAt,
    updatedAt: createdAt,
    document: { ...document },
    palette: { brand: [] },
    pages: [{ id: 'page-1', label: 'Página 1', frames: [] }],
    textStyles: stylesFor(sizes),
    csvMapping: {
      delimiter: ';',
      encoding: 'UTF-8',
      hasHeader: true,
      imageBasePath: info.imageBasePath,
      columns: [],
      // Coluna que o CSV não tiver some do nome, e nome vazio vira o número da linha (`OutputName.ts`).
      outputNaming: '{nome}',
      skipEmptyRows: true,
    },
  };
}
