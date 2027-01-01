import { describe, expect, it } from 'vitest'
import {
    conditionalFormatting,
    createDataGrid,
    filtering,
    getConditionalFormatting,
    getFiltering,
    getSavedViews,
    getSorting,
    savedViews,
    sorting,
    type ColumnDef,
    type GridFeature,
    type GridSnapshot,
    type GridState
} from '$lib/index.js'

interface Person {
    id: string
    name: string
    age: number
}

const columns: ColumnDef<Person>[] = [
    { id: 'name', sortable: true, filter: 'text' },
    { id: 'age', type: 'number', sortable: true, filter: 'number' }
]

const people: Person[] = [
    { id: 'a', name: 'An', age: 1 },
    { id: 'b', name: 'Binh', age: 2 }
]

function gridWith(...features: GridFeature<Person>[]): GridState<Person> {
    return createDataGrid<Person>({ columns, data: people, getRowId: (row) => row.id, features })
}

const byAge = [{ columnId: 'age', direction: 'desc' as const }]

describe('a snapshot taken with nothing set turns things off again', () => {
    it('clears the sort', () => {
        const grid = gridWith(sorting())
        const clean = grid.getState()
        getSorting(grid)!.setSort(byAge)
        grid.setState(clean)
        expect(getSorting(grid)!.sort).toEqual([])
    })

    it('clears the column filters and the quick filter', () => {
        const grid = gridWith(filtering())
        const clean = grid.getState()
        const state = getFiltering(grid)!
        state.setColumnFilter('name', { kind: 'text', op: 'contains', value: 'an' })
        state.setQuickFilter('an')
        grid.setState(clean)
        expect(state.model).toEqual({ quick: '', columns: {} })
    })

    it('clears the format rules', () => {
        const grid = gridWith(conditionalFormatting())
        const clean = grid.getState()
        getConditionalFormatting(grid)!.addRule({ kind: 'colorScale', column: 'age' })
        expect(getConditionalFormatting(grid)!.rules).toHaveLength(1)
        grid.setState(clean)
        expect(getConditionalFormatting(grid)!.rules).toEqual([])
    })

    it('goes back to the standard density', () => {
        const grid = gridWith()
        const clean = grid.getState()
        grid.density = 'compact'
        grid.setState(clean)
        expect(grid.density).toBe('standard')
    })

    it('remembers that the reader cleared a sort the grid starts with', () => {
        const before = gridWith(sorting({ initial: byAge }))
        getSorting(before)!.setSort([])
        const stored = JSON.parse(JSON.stringify(before.getState())) as GridSnapshot

        const after = gridWith(sorting({ initial: byAge }))
        after.setState(stored)
        expect(getSorting(after)!.sort).toEqual([])
    })

    it('lets a saved view with no sort take the sort off', () => {
        const grid = gridWith(sorting(), savedViews({ storage: null }))
        const views = getSavedViews(grid)!
        const plain = views.save('Plain')!
        getSorting(grid)!.setSort(byAge)
        views.apply(plain.id)
        expect(getSorting(grid)!.sort).toEqual([])
        expect(views.modified).toBe(false)
    })
})

describe('what a snapshot leaves alone', () => {
    it('keeps the sort when the snapshot says nothing about it', () => {
        const grid = gridWith(sorting())
        getSorting(grid)!.setSort(byAge)
        grid.setState({ version: 1 })
        expect(getSorting(grid)!.sort).toEqual(byAge)
    })

    it('announces no change when there was nothing to clear', () => {
        const grid = gridWith(sorting(), filtering())
        let changes = 0
        grid.events.on('sortChanged', () => changes++)
        grid.events.on('filterChanged', () => changes++)
        grid.setState(grid.getState())
        expect(changes).toBe(0)
    })

    it('does not call a view saved before this one changed', () => {
        const old = { id: 'old', name: 'Old', snapshot: { version: 1 } as GridSnapshot }
        const grid = gridWith(sorting(), filtering(), savedViews({ storage: null, views: [old] }))
        const views = getSavedViews(grid)!
        views.apply('old')
        expect(views.modified).toBe(false)
    })
})
