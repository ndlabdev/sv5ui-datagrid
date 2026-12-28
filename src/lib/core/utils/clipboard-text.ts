interface Field {
    text: string
    end: number
}

function endsField(text: string, at: number): boolean {
    return at >= text.length || text[at] === '\t' || text[at] === '\n'
}

function quotedField(text: string, start: number): Field | null {
    if (text[start] !== '"') return null

    let close = text.indexOf('"', start + 1)
    while (close >= 0 && text[close + 1] === '"') close = text.indexOf('"', close + 2)
    if (close < 0 || !endsField(text, close + 1)) return null

    const body = text.slice(start + 1, close)
    return /[\t\n]/.test(body) ? { text: body.replaceAll('""', '"'), end: close + 1 } : null
}

function plainField(text: string, start: number): Field {
    let end = start
    while (!endsField(text, end)) end += 1
    return { text: text.slice(start, end), end }
}

export function splitClipboardText(text: string): string[][] {
    if (text === '') return []

    const rows: string[][] = [[]]
    for (let at = 0; ;) {
        const field = quotedField(text, at) ?? plainField(text, at)
        rows[rows.length - 1]!.push(field.text)
        if (field.end >= text.length) return rows
        if (text[field.end] === '\n') rows.push([])
        at = field.end + 1
    }
}
