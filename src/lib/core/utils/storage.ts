export function readStored(key: string): unknown {
    if (typeof localStorage === 'undefined') return undefined
    try {
        const raw = localStorage.getItem(key)
        return raw === null ? undefined : (JSON.parse(raw) as unknown)
    } catch {
        return undefined
    }
}

export function writeStored(key: string, value: unknown): boolean {
    if (typeof localStorage === 'undefined') return false
    try {
        localStorage.setItem(key, JSON.stringify(value))
        return true
    } catch {
        return false
    }
}
