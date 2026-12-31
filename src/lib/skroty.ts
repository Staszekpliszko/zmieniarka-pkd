type Klawisz = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>;

/** Cmd+F na Macu, Ctrl+F na Windows. Ctrl+F na Macu przesuwa kursor, więc zostaje systemowi. */
export function czySzukaj(e: Klawisz, mac: boolean): boolean {
  const glowny = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey;
  return glowny && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f';
}

export const napisSkrotu = (litera: string, mac: boolean): string => (mac ? `⌘${litera}` : `Ctrl+${litera}`);
