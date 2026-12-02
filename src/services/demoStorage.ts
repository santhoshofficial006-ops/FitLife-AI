const prefix = 'fitlife-'

export function loadDemoData<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${prefix}${key}`)
    return raw ? JSON.parse(raw) as T : fallback
  } catch {
    return fallback
  }
}

export function saveDemoData<T>(key: string, value: T): void {
  localStorage.setItem(`${prefix}${key}`, JSON.stringify(value))
}
