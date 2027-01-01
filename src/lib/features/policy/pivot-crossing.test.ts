import { describe, expect, it } from 'vitest'
import { createDataGrid } from '../../core/grid/index.js'
import { pivot } from '../pivot/index.js'
import { policy } from './policy.svelte.js'

interface Person {
    id: string
    dept: string
    salary: number
}

describe('a pivot that crosses by a masked column', () => {
    it('heads its columns with the mask', () => {
        const grid = createDataGrid<Person>({
            columns: [{ id: 'dept' }, { id: 'salary', type: 'number' }],
            data: [
                { id: '1', dept: 'Core', salary: 1234 },
                { id: '2', dept: 'Sales', salary: 5678 }
            ],
            getRowId: (row) => row.id,
            features: [
                policy<Person>({ rules: [{ columns: ['salary'], mask: 'hide' }] }),
                pivot<Person>({
                    rows: ['dept'],
                    columns: ['salary'],
                    values: [{ field: 'dept', agg: 'count' }]
                })
            ]
        })
        const crossed = grid.columns.visible.map((column) => `${column.id} ${column.header}`)

        expect(crossed.join()).not.toMatch(/1[,.]?234|5[,.]?678/)
    })
})
