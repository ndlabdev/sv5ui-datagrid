import type { CellValueReader, ColumnDef, RowNode, SetFilterValue } from '../../core/types/index.js'
import { readCell, readerToken } from '../../core/grid/index.js'
import { setKeyOf } from '../../core/utils/index.js'

export { setKeyOf }

export const VALUES_DRAWN = 200

const cache = new WeakMap<object, Map<string, SetFilterValue[]>>()

export function distinctValuesCached<TRow>(
    nodes: RowNode<TRow>[],
    def: ColumnDef<TRow>,
    reader?: CellValueReader<TRow>
): SetFilterValue[] {
    let byColumn = cache.get(nodes)
    if (!byColumn) {
        byColumn = new Map()
        cache.set(nodes, byColumn)
    }
    const key = `${def.id}#${readerToken(reader)}`
    let values = byColumn.get(key)
    if (!values) {
        values = distinctValues(nodes, def, reader)
        byColumn.set(key, values)
    }
    return values
}

export function distinctValues<TRow>(
    nodes: RowNode<TRow>[],
    def: ColumnDef<TRow>,
    reader?: CellValueReader<TRow>
): SetFilterValue[] {
    const seen = new Set<SetFilterValue>()

    for (const node of nodes) seen.add(setKeyOf(readCell(node, def, reader)))

    const { compare } = new Intl.Collator()
    return [...seen].sort((a, b) => {
        if (a === null) return 1
        if (b === null) return -1
        if (typeof a === 'number' && typeof b === 'number') return a - b
        return compare(String(a), String(b))
    })
}
