import { describe, expect, it } from 'vitest'
import { createDataGrid } from '../../core/grid/index.js'
import type { ColumnDef } from '../../core/types/index.js'
import { editing, getEditing } from './index.js'

interface Row {
    id: string
    name: string
    score: number
}

const columns: ColumnDef<Row>[] = [
    { id: 'name', editable: true },
    { id: 'score', type: 'number', editable: true }
]

const PASTED = 200

function plainGrid() {
    const grid = createDataGrid<Row>({
        columns,
        data: Array.from({ length: 1000 }, (_, i) => ({ id: `r${i}`, name: `n${i}`, score: i })),
        getRowId: (row) => row.id,
        features: [editing()]
    })
    grid.focus.focusCell({ row: 0, col: 0 })
    return { grid, state: getEditing(grid)! }
}

function countedGrid() {
    const { grid, state } = plainGrid()
    let held = grid.data
    let writes = 0
    Object.defineProperty(grid, 'data', {
        get: () => held,
        set: (next: Row[]) => {
            writes += 1
            held = next
        }
    })
    return { grid, state, writes: () => writes }
}

const block = Array.from({ length: PASTED }, (_, i) => `x${i}\t${i + 5000}`).join('\n')

describe('an edit over many rows', () => {
    it('writes the data once for a paste, once for its undo and once for its redo', () => {
        const { grid, state, writes } = countedGrid()
        const before = grid.data

        state.pasteText(block)
        expect(writes()).toBe(1)
        expect(grid.data[PASTED - 1]).toEqual({ id: 'r199', name: 'x199', score: 5199 })
        expect(grid.data[PASTED]).toBe(before[PASTED])

        state.undo()
        expect(writes()).toBe(2)
        expect(grid.data).toEqual(before)

        state.redo()
        expect(writes()).toBe(3)
        expect(grid.data[0]).toEqual({ id: 'r0', name: 'x0', score: 5000 })
    })

    it('still tells listeners about every cell, in row order, with the old value', () => {
        const { grid, state } = plainGrid()
        const seen: unknown[] = []
        grid.events.on('cellEdited', (event) => seen.push(event))

        state.pasteText('a\t1\nb\t2')
        expect(seen).toEqual([
            { rowId: 'r0', columnId: 'name', oldValue: 'n0', newValue: 'a' },
            { rowId: 'r0', columnId: 'score', oldValue: 0, newValue: 1 },
            { rowId: 'r1', columnId: 'name', oldValue: 'n1', newValue: 'b' },
            { rowId: 'r1', columnId: 'score', oldValue: 1, newValue: 2 }
        ])
    })

    it('undoes the rows still there when one of them has gone', () => {
        const { grid, state } = plainGrid()
        state.pasteText('a\t1\nb\t2')
        grid.data = grid.data.slice(1)
        state.undo()
        expect(grid.data[0]).toEqual({ id: 'r1', name: 'n1', score: 1 })
        expect(grid.data).toHaveLength(999)
    })
})
