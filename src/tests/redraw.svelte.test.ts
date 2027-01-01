import { tick } from 'svelte'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-svelte'
import {
    columnOps,
    createDataGrid,
    DataGrid,
    editing,
    getSelection,
    selection,
    type ColumnDef
} from '$lib/index.js'

interface Row {
    id: string
    [column: string]: string
}

const COLUMNS = 6
const ROWS = 20

async function countingGrid() {
    const drawn = { cells: 0, rows: 0 }
    const columns: ColumnDef<Row>[] = Array.from({ length: COLUMNS }, (_, index) => ({
        id: `c${index}`,
        editable: true,
        cellClass: () => {
            drawn.cells += 1
            return undefined
        }
    }))
    const data: Row[] = Array.from({ length: ROWS }, (_, row) => ({
        id: String(row),
        ...Object.fromEntries(columns.map((column) => [column.id, `${row}-${column.id}`]))
    }))
    const grid = createDataGrid<Row>({
        columns,
        data,
        getRowId: (row) => row.id,
        rowClass: () => {
            drawn.rows += 1
            return undefined
        },
        features: [selection(), editing(), columnOps()]
    })
    const screen = await render(DataGrid as never, { grid } as never)
    const cells = () => screen.container.querySelectorAll('[data-dg-cell$=":1"]').length
    await expect.poll(cells).toBeGreaterThan(ROWS - 1)

    const costOf = async (change: () => unknown) => {
        await tick()
        drawn.cells = 0
        drawn.rows = 0
        await change()
        await tick()
        return { ...drawn }
    }
    return { grid, costOf }
}

describe('what a change redraws', () => {
    it('redraws no cell while a column is resized, before or after an edit', async () => {
        const { grid, costOf } = await countingGrid()
        const resize = (width: number) => costOf(() => grid.columns.setWidth('c2', width))

        expect(await resize(180)).toEqual({ cells: 0, rows: 0 })
        grid.api.applyEdits!([{ rowId: '3', changes: { c1: 'edited' } }])
        expect(await resize(190)).toEqual({ cells: 0, rows: 0 })
    })

    it('redraws the row that was selected and no other', async () => {
        const { grid, costOf } = await countingGrid()
        expect(await costOf(() => getSelection(grid)!.toggle('4'))).toEqual({ cells: 0, rows: 1 })
    })
})
