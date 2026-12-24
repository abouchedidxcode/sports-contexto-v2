/** Safari keeps the memory of a canvas long after it has left the page, unless it is emptied first. */
export function empty(...sheets: (HTMLCanvasElement | null)[]): void {
  for (const sheet of sheets) {
    if (!sheet) continue;
    sheet.width = 0;
    sheet.height = 0;
    delete sheet.dataset["print"];
  }
}
