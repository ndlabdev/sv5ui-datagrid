import type { RowNode } from '../types/index.js'

export function reuseRowNodes<TRow>(
    data: TRow[],
    previous: readonly RowNode<TRow>[],
    getRowId: (row: TRow) => string
): RowNode<TRow>[] {
    return data.map((row, index) => {
        const held = previous[index]
        return held !== undefined && held.row === row ? held : { id: getRowId(row), row, index }
    })
}
