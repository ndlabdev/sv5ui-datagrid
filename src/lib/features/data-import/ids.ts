export function emptyIds(): ReadonlySet<string> {
    return new Set<string>()
}

export function idsOf(ids: readonly string[]): ReadonlySet<string> {
    return new Set(ids)
}

const UNSET = new Set(['', 'undefined', 'null', 'NaN'])

function ownId<TRow>(row: TRow, idOf: (row: TRow) => string): string | null {
    try {
        const id: unknown = idOf(row)
        return id === undefined || id === null || UNSET.has(String(id)) ? null : String(id)
    } catch {
        return null
    }
}

export function idsForStaged<TRow>(
    rows: readonly TRow[],
    held: readonly TRow[],
    idOf: (row: TRow) => string
): string[] {
    const taken = new Set(held.map(idOf))
    const wanted = rows.map((row) => ownId(row, idOf))

    const claimed = wanted.map((id) => {
        if (id === null || taken.has(id)) return null
        taken.add(id)
        return id
    })

    let next = 0
    return claimed.map((id) => {
        if (id !== null) return id
        while (taken.has(`import:${next}`)) next += 1
        const standIn = `import:${next}`
        taken.add(standIn)
        return standIn
    })
}
