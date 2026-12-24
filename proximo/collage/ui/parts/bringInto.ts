/** Scrolls a list until one of its lines can be read, and nothing else: `scrollIntoView` would push every box around the list, too. */
export function bringInto(list: HTMLElement | null, line: HTMLElement | null): void {
  if (!list || !line) return;
  const [room, box] = [list.getBoundingClientRect(), line.getBoundingClientRect()];
  if (box.top < room.top) list.scrollTop -= room.top - box.top;
  else if (box.bottom > room.bottom) list.scrollTop += Math.min(box.bottom - room.bottom, box.top - room.top);
}
