import type { EditTransaction } from '../../core/types/index.js'
import { splitClipboardText } from '../../core/utils/index.js'

export function groupChangesByRow(
    entries: { rowId: string; columnId: string; value: unknown }[]
): EditTransaction[] {
    const byRow = new Map<string, Record<string, unknown>>()
    for (const entry of entries) {
        const changes = byRow.get(entry.rowId)
        if (changes) changes[entry.columnId] = entry.value
        else byRow.set(entry.rowId, { [entry.columnId]: entry.value })
    }
    return [...byRow].map(([rowId, changes]) => ({ rowId, changes }))
}

export function parseClipboardMatrix(text: string): string[][] {
    return splitClipboardText(text.replace(/\r\n?/g, '\n').replace(/\n$/, ''))
}
