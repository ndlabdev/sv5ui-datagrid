import { describe, expect, it } from 'vitest'
import { columnOps, createDataGrid, sorting, type ColumnDef } from '$lib/index.js'

interface Row {
    id: string
    age: number
}

describe('sorting by a column its group folded away', () => {
    const columns: ColumnDef<Row>[] = [
        { id: 'id' },
        { id: 'more', header: 'More', collapseMode: 'rail', children: [{ id: 'age' }] }
    ]

    it('keeps the order when the group folds to a rail', () => {
        const grid = createDataGrid<Row>({
            columns,
            data: [
                { id: 'a', age: 3 },
                { id: 'b', age: 1 },
                { id: 'c', age: 2 }
            ],
            getRowId: (row) => row.id,
            features: [sorting(), columnOps()]
        })
        const order = () => grid.nodes.map((node) => node.id)

        grid.api.setSort!([{ columnId: 'age', direction: 'asc' }])
        expect(order()).toEqual(['b', 'c', 'a'])

        grid.columns.toggleGroup('more')
        expect(grid.columns.all.some((column) => column.id === 'age')).toBe(false)
        expect(order()).toEqual(['b', 'c', 'a'])
    })
})
