/**
 * Runs a callback once the app is idle, after running animations and touches.
 * React Native 0.87 removed InteractionManager; requestIdleCallback replaces it.
 * Some browsers lack requestIdleCallback, so fall back to a short timeout there.
 */
export function afterInteractions(callback: () => void) {
  const idle = (globalThis as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  if (typeof idle === "function") idle(callback, { timeout: 500 });
  else setTimeout(callback, 16);
}
