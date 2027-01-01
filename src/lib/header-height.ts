// The site header's height, for useSyncExternalStore: where a phone table's heading row stops as the page scrolls.
export function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}
export const headerHeight = () => document.querySelector<HTMLElement>("header[data-hue]")?.offsetHeight ?? 0;
