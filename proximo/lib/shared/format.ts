/** Run totals read better with a thousands separator (1,000). */
export function formatPoints(n: number): string {
  return n.toLocaleString("en-US");
}
