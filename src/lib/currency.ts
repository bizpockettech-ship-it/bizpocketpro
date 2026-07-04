// Lightweight global currency store so formatters can render the user's
// preferred currency without every call site threading it through.
let current = "MYR";
const listeners = new Set<() => void>();

export function getCurrency(): string {
  return current;
}

export function setCurrency(code: string | null | undefined) {
  const next = (code || "MYR").toUpperCase();
  if (next === current) return;
  current = next;
  listeners.forEach((l) => l());
}

export function subscribeCurrency(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
