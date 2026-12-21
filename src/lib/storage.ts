const PREFIX = "aether:";

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or disabled: the void forgets */
  }
}

export function wipe(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX)) localStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
}

/** Progress through the hidden signal. */
export type SignalStage = 0 | 1 | 2 | 3 | 4;

export const progress = {
  get stage(): SignalStage {
    return load<SignalStage>("signal", 0);
  },
  advance(to: SignalStage): void {
    if (to > progress.stage) save("signal", to);
  },
  get awakened(): boolean {
    return progress.stage >= 4;
  },
};
