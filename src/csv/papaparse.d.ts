/** O mínimo do PapaParse que o editor usa: o pacote vem sem tipos, e `@types/papaparse` pediria instalar mais um (DEC-031). */
declare module 'papaparse' {
  interface ParseError {
    type: 'Quotes' | 'Delimiter' | 'FieldMismatch';
    code: string;
    /** Índice da linha em `data` (com `header: false`, 0 = o cabeçalho). */
    row?: number;
  }
  const Papa: {
    parse(
      text: string,
      config: { delimiter: string; header: false },
    ): { data: string[][]; errors: ParseError[] };
  };
  export default Papa;
}
