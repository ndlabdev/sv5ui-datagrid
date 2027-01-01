import { describe, expect, it } from 'vitest'
import {
    createDataGrid,
    editing,
    getEditing,
    getRangeSelection,
    getSelection,
    grouping,
    rangeSelection,
    rowPinning,
    rowReorder,
    selection,
    type ColumnDef,
    type GridFeature,
    type GridState
} from '$lib/index.js'

interface Person {
    id: string
    name: string
    team: string
    pinned?: 'top' | 'bottom'
}

const columns: ColumnDef<Person>[] = [
    { id: 'name', editable: true },
    { id: 'team', editable: true }
]

const people = (): Person[] => [
    { id: 'a', name: 'An', team: 'x' },
    { id: 'b', name: 'Binh', team: 'y' },
    { id: 't', name: 'Top', team: 'x', pinned: 'top' },
    { id: 'z', name: 'Bottom', team: 'x', pinned: 'bottom' }
]

function gridWith(
    defs: ColumnDef<Person>[] = columns,
    ...extra: GridFeature<Person>[]
): GridState<Person> {
    return createDataGrid<Person>({
        columns: defs,
        data: people(),
        getRowId: (row) => row.id,
        features: [
            editing(),
            selection({ checkbox: false }),
            rowPinning({ isRowPinned: (row) => row.pinned ?? null }),
            ...extra
        ]
    })
}

function press(grid: GridState<Person>, key: string, modifiers: Partial<KeyboardEvent> = {}): void {
    grid.focus.handleKeydown({
        key,
        target: null,
        preventDefault: () => {},
        ...modifiers
    } as KeyboardEvent)
}

const names = (grid: GridState<Person>) => grid.data.map((row) => row.name)

for (const section of ['top', 'bottom'] as const) {
    describe(`with focus on a ${section} pinned row, a key never reaches the body row`, () => {
        const focused = (...extra: GridFeature<Person>[]) => {
            const grid = gridWith(columns, ...extra)
            grid.focus.focusCell({ row: 0, col: 0, section })
            expect(grid.focus.active.section).toBe(section)
            return grid
        }

        for (const key of ['F2', 'Enter']) {
            it(`${key} opens no editor`, () => {
                const grid = focused()
                press(grid, key)
                expect(getEditing(grid)!.active).toBeNull()
            })
        }

        it('paste writes nothing', () => {
            const grid = focused()
            const before = names(grid)
            expect(getEditing(grid)!.pasteText('X\nY')).toBe(false)
            expect(names(grid)).toEqual(before)
        })

        it('Space and Shift+Space select nothing', () => {
            const grid = focused()
            press(grid, ' ')
            press(grid, ' ', { shiftKey: true })
            expect(getSelection(grid)!.count).toBe(0)
        })

        it('Alt+ArrowDown moves nothing', () => {
            const grid = focused(rowReorder())
            const before = names(grid)
            press(grid, 'ArrowDown', { altKey: true })
            expect(names(grid)).toEqual(before)
        })

        it('Shift+ArrowDown starts no cell range', () => {
            const grid = focused(rangeSelection())
            press(grid, 'ArrowDown', { shiftKey: true })
            expect(getRangeSelection(grid)!.ranges).toEqual([])
        })

        it('Enter opens no group', () => {
            const grid = focused(grouping({ by: ['team'] }))
            press(grid, 'Enter')
            expect(grid.expansion.expandedIds.size).toBe(0)
        })
    })
}

describe('with focus on a header group', () => {
    it('paste writes nothing', () => {
        const grid = gridWith([{ id: 'person', header: 'Person', children: columns }])
        grid.focus.focusCell({ row: 0, col: 0, section: 'header' })
        expect(getEditing(grid)!.pasteText('X')).toBe(false)
        expect(names(grid)).toEqual(['An', 'Binh', 'Top', 'Bottom'])
    })
})

describe('with focus on a body row', () => {
    it('the same keys act on that row', () => {
        const grid = gridWith()
        grid.focus.focusCell({ row: 1, col: 0 })
        press(grid, ' ')
        expect([...getSelection(grid)!.selectedIds]).toEqual(['b'])

        getEditing(grid)!.pasteText('New')
        expect(names(grid)).toEqual(['An', 'New', 'Top', 'Bottom'])

        press(grid, 'F2')
        expect(getEditing(grid)!.active).toEqual({ rowId: 'b', columnId: 'name' })
    })
})
