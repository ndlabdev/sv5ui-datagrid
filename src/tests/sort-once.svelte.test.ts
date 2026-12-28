import { tick } from 'svelte'
import { expect, describe, it } from 'vitest'
import { render } from 'vitest-browser-svelte'
import { columnOps, createDataGrid, DataGrid, sorting } from '$lib/index.js'

interface Row {
    id: string
}

const ROWS = 20

describe('the order of the rows', () => {
    it('is not worked out again when a column is pinned or hidden', async () => {
        let compared = 0
        const grid = createDataGrid<Row>({
            columns: [
                { id: 'c0', sortable: true, sortFn: (a, b) => (compared++, a.id < b.id ? 1 : -1) },
                { id: 'c1' },
                { id: 'c2' }
            ],
            data: Array.from({ length: ROWS }, (_, index) => ({ id: String(index) })),
            getRowId: (row) => row.id,
            features: [columnOps(), sorting()]
        })
        await render(DataGrid as never, { grid } as never)
        grid.api.setSort!([{ columnId: 'c0', direction: 'asc' }])
        await tick()
        expect(compared).toBeGreaterThan(0)

        compared = 0
        grid.api.pinColumn!('c2', 'left')
        await tick()
        grid.columns.setHidden('c1', true)
        await tick()
        expect(compared).toBe(0)
    })
})
