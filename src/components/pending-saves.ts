/**
 * Saves that are still on their way to the server. Pages wait for them before
 * reading, so leaving the editor right after an edit can't show older data.
 */
const pending = new Set<Promise<void>>();

export function trackSave(save: Promise<void>): void {
  const settled = save.catch(() => {}).finally(() => pending.delete(settled));
  pending.add(settled);
}

export async function waitForSaves(): Promise<void> {
  await Promise.all(pending);
}
