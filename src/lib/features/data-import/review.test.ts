import { createDataGrid } from '../../core/grid/index.js'
import { type ColumnDef } from '../../core/types/index.js'
import { editing } from '../../features/editing/index.js'
import { describe, expect, it } from 'vitest'
import { dataImport, getDataImport } from './data-import.svelte.js'

interface Row {
    id: number
    name: string
    qty: number
}

const columns: ColumnDef<Row>[] = [
    { id: 'name', header: 'Name', editable: true },
    {
        id: 'qty',
        header: 'Qty',
        type: 'number',
        editable: true,
        validate: (value) => (Number(value) > 0 ? null : 'Qty must be positive')
    }
]

const FILE = 'Name,Qty\nChi,3\nAn,abc\n'

function makeGrid(existing: Row[] = [{ id: 1, name: 'Existing', qty: 1 }]) {
    return createDataGrid<Row>({
        columns,
        data: existing,
        getRowId: (row) => String(row.id),
        features: [
            editing(),
            dataImport<Row>({ onCommit: () => {}, newRow: (index) => ({ id: 100 + index }) })
        ]
    })
}

async function reviewed(grid: ReturnType<typeof makeGrid>) {
    const importing = getDataImport(grid)!
    await importing.takeText(FILE)
    await importing.review()
    return importing
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

describe('a staged row is a row the grid owns', () => {
    it('carries the id the app would give it, not one the import made up', async () => {
        const grid = makeGrid()
        await reviewed(grid)

        expect(grid.preWindowNodes.map((node) => node.id)).toEqual(['1', '100', '101'])
    })

    it('can be edited, which is the whole point of reviewing in the grid', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        grid.api.applyEdits?.([{ rowId: '101', changes: { qty: 9 } }])
        await settle()

        expect(grid.preWindowNodes.at(-1)!.row.qty).toBe(9)
        expect(importing.staged.at(-1)!.qty).toBe(9)
    })

    it('clears the mark once the cell is fixed', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)
        expect(importing.badRows.size).toBe(1)

        grid.api.applyEdits?.([{ rowId: '101', changes: { qty: 9 } }])
        await settle()

        expect(importing.problems).toEqual([])
        expect(importing.badRows.size).toBe(0)
    })

    it('cannot be edited into something the column refuses', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        grid.api.applyEdits?.([{ rowId: '100', changes: { qty: -5 } }])
        await settle()

        expect(grid.data.find((row) => row.id === 100)!.qty).toBe(3)
        expect(importing.problems.map((problem) => problem.columnId)).toEqual(['qty'])
        expect(importing.problems[0]!.rowIndex).toBe(1)
    })

    it('commits the fixed value, not the one that was read', async () => {
        const handed: Row[][] = []
        const grid = createDataGrid<Row>({
            columns,
            data: [],
            getRowId: (row) => String(row.id),
            features: [
                editing(),
                dataImport<Row>({
                    onCommit: (rows) => {
                        handed.push(rows)
                    },
                    newRow: (index) => ({ id: 100 + index })
                })
            ]
        })
        const importing = getDataImport(grid)!
        await importing.takeText(FILE)
        await importing.review()

        grid.api.applyEdits?.([{ rowId: '101', changes: { qty: 9 } }])
        await settle()
        await importing.commit()

        expect(handed[0]!.map((row) => row.qty)).toEqual([3, 9])
    })
})

describe('the grid goes back to what it was', () => {
    it('after cancelling', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)
        expect(grid.data).toHaveLength(3)

        importing.cancel()
        expect(grid.data.map((row) => row.id)).toEqual([1])
    })

    it('after stepping back to the mapping', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        importing.back()
        expect(grid.data.map((row) => row.id)).toEqual([1])
        expect(importing.step).toBe('mapping')
    })

    it('after committing, so the app decides what lands', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        await importing.commit()
        expect(grid.data.map((row) => row.id)).toEqual([1])
    })

    it('even when a second file is reviewed without cancelling the first', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        await importing.takeText('Name,Qty\nMai,5\n')
        await importing.review()

        expect(grid.data.map((row) => row.id)).toEqual([1, 100])
    })
})

describe('the wizard refuses rather than getting stuck', () => {
    it('keeps a review intact when an unreadable file is dropped onto it', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        await importing.take(new File(['x'], 'report.pdf'))

        expect(importing.step).toBe('review')
        expect(importing.error).toContain('report.pdf')
        expect(grid.data).toHaveLength(3)
    })

    it('will not review a file with no column matched to anything', async () => {
        const grid = makeGrid()
        const importing = getDataImport(grid)!
        await importing.takeText(FILE)

        for (const mapping of importing.mappings) importing.setMapping(mapping.columnId, null)

        expect(importing.canReview).toBe(false)
        await importing.review()
        expect(importing.step).toBe('mapping')
        expect(grid.data).toHaveLength(1)
    })
})

describe('state that moves while a review is open', () => {
    it('keeps a row the app added, and removes only what it staged', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        grid.data = [...grid.data, { id: 7, name: 'added by the app', qty: 1 }]
        importing.cancel()

        expect(grid.data.map((row) => row.id)).toEqual([1, 7])
    })

    it('leaves the review when the header line is reinterpreted', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        importing.setHasHeader(false)

        expect(importing.step).toBe('mapping')
        expect(grid.data.map((row) => row.id)).toEqual([1])
    })

    it('leaves the review when a column is mapped somewhere else', async () => {
        const grid = makeGrid()
        const importing = await reviewed(grid)

        importing.setMapping('qty', null)

        expect(importing.step).toBe('mapping')
        expect(grid.data.map((row) => row.id)).toEqual([1])
    })
})

describe('a file whose ids are repeated, taken or missing', () => {
    interface Entry {
        id?: string
        name: string
    }

    const original = (): Entry[] => [
        { id: '1', name: 'An' },
        { id: '2', name: 'Binh' }
    ]

    async function reviewing(
        file: string,
        getRowId: (row: Entry) => string = (row) => String(row.id)
    ) {
        const handed: Entry[] = []
        const data = original()
        const grid = createDataGrid<Entry>({
            columns: [
                { id: 'id', header: 'id', editable: true },
                { id: 'name', header: 'name', editable: true }
            ],
            data,
            getRowId,
            features: [
                editing(),
                dataImport<Entry>({
                    rememberAs: null,
                    onCommit: (rows) => void handed.push(...rows)
                })
            ]
        })
        const importing = getDataImport(grid)!
        await importing.takeText(file)
        await importing.review()
        return { grid, importing, data, handed, ids: () => grid.preWindowNodes.map(({ id }) => id) }
    }

    const TAKEN = 'id,name\n2,New\n3,Chi\n3,Again'

    it('puts the grid back exactly as it was, by cancel and by commit', async () => {
        const cancelled = await reviewing(TAKEN)
        cancelled.importing.cancel()
        expect(cancelled.grid.data).toEqual(original())

        const committed = await reviewing(TAKEN)
        await committed.importing.commit()
        expect(committed.grid.data).toEqual(original())
        expect(committed.grid.data[1]).toBe(committed.data[1])
    })

    it('gives every row on screen an id of its own, and keeps the ids that are free', async () => {
        const { ids } = await reviewing(TAKEN)
        expect(new Set(ids()).size).toBe(5)
        expect(ids().slice(0, 2)).toEqual(['1', '2'])
        expect(ids()[3]).toBe('3')
    })

    it('hands over the rows with the ids the file wrote, and nothing added to them', async () => {
        const { importing, handed } = await reviewing(TAKEN)
        await importing.commit()
        expect(handed).toStrictEqual([
            { id: '2', name: 'New' },
            { id: '3', name: 'Chi' },
            { id: '3', name: 'Again' }
        ])
        expect(handed.flatMap((row) => Object.getOwnPropertySymbols(row))).toEqual([])
    })

    it('edits the staged row and not the one that owns the id', async () => {
        const { grid, importing, handed, ids } = await reviewing(TAKEN)
        const staged = ids()[2]!
        expect(importing.isStaged(staged)).toBe(true)
        expect(importing.isStaged('2')).toBe(false)

        grid.api.applyEdits?.([{ rowId: staged, changes: { name: 'Fixed' } }])
        await settle()
        expect(grid.data[1]!.name).toBe('Binh')

        await importing.commit()
        expect(handed[0]).toEqual({ id: '2', name: 'Fixed' })
    })

    it('still takes a staged row out after its id was edited', async () => {
        const { grid, importing, ids } = await reviewing(TAKEN)
        grid.api.applyEdits?.([{ rowId: ids()[3]!, changes: { id: '1' } }])
        await settle()
        importing.cancel()
        expect(grid.data).toEqual(original())
    })

    it('reviews a file with no id column', async () => {
        const { importing, handed, ids } = await reviewing('name\nChi\nDung')
        expect(new Set(ids()).size).toBe(4)
        await importing.commit()
        expect(handed).toEqual([{ name: 'Chi' }, { name: 'Dung' }])
    })

    it('reviews a file with no id column when getRowId throws without one', async () => {
        const { importing, ids } = await reviewing('name\nChi\nDung', (row) => row.id!.toString())
        expect(importing.error).toBeNull()
        expect(new Set(ids()).size).toBe(4)
    })
})
