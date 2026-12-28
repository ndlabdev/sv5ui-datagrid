import { tick } from 'svelte'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-svelte'
import { createDataGrid, DataGrid, editing, type ColumnDef } from '$lib/index.js'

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
        features: [editing()]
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
    return { grid, costOf, screen }
}

describe('what an edit redraws', () => {
    it('redraws one row for a committed edit, not the page', async () => {
        const { grid, costOf, screen } = await countingGrid()
        const cost = await costOf(() =>
            grid.api.applyEdits!([{ rowId: '3', changes: { c1: 'edited' } }])
        )

        expect(cost.cells).toBeLessThanOrEqual(COLUMNS)
        expect(cost.rows).toBe(1)
        await expect.element(screen.getByText('edited')).toBeVisible()
    })
})
