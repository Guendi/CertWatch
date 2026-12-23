/**
 * Target tab for a key according to the ARIA tabs pattern: arrow right/left cycle through the tabs,
 * Home/End jump to the first or last one. Other keys return null.
 */
export function nextTabIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case "ArrowRight":
      return (current + 1) % count;
    case "ArrowLeft":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}
