import { isLineBreak } from "./classify.js";

/** A standard Japanese manuscript page (genko yoshi) has 20 rows of 20 cells. */
export const GENKO_CELLS_PER_ROW = 20;
export const GENKO_ROWS_PER_PAGE = 20;
export const GENKO_CELLS_PER_PAGE = GENKO_CELLS_PER_ROW * GENKO_ROWS_PER_PAGE;

export interface GenkoPages {
  /** Rows used when a line break ends the current row. */
  readonly rows: number;
  /** Pages needed for `rows`. */
  readonly layoutPages: number;
  /** Pages needed if the text filled every cell: characters / 400, rounded up. */
  readonly simplePages: number;
}

/**
 * Converts characters from `splitCharacters` to manuscript pages.
 * One character uses one cell. The function applies no punctuation-wrapping
 * rules and adds no paragraph indent.
 */
export function genkoPages(characters: readonly string[]): GenkoPages {
  let completedRows = 0;
  let column = 0;
  let cells = 0;
  let rowJustFilled = false;

  for (const character of characters) {
    if (isLineBreak(character)) {
      // A break right after a full row moves to the row that already started.
      if (!rowJustFilled) completedRows += 1;
      column = 0;
      rowJustFilled = false;
      continue;
    }
    cells += 1;
    column += 1;
    rowJustFilled = column === GENKO_CELLS_PER_ROW;
    if (rowJustFilled) {
      completedRows += 1;
      column = 0;
    }
  }

  const rows = completedRows + (column > 0 ? 1 : 0);
  return {
    rows,
    layoutPages: Math.ceil(rows / GENKO_ROWS_PER_PAGE),
    simplePages: Math.ceil(cells / GENKO_CELLS_PER_PAGE),
  };
}
