import { describe, expect, it } from 'vitest'
import {
    createDataGrid,
    getPagination,
    getServerRowModel,
    getSorting,
    pagination,
    serverRowModel,
    sorting,
    type GetRowsRequest,
    type GridState
} from '$lib/index.js'

interface Row {
    id: string
}

const TOTAL = 350

function gridOver(answer: (request: GetRowsRequest, call: number) => void | Promise<void>) {
    const requests: GetRowsRequest[] = []
    const grid: GridState<Row> = createDataGrid<Row>({
        columns: [{ id: 'id', sortable: true }],
        data: [],
        getRowId: (row) => row.id,
        rowModel: 'server',
        features: [
            sorting(),
            pagination({ pageSize: 25 }),
            serverRowModel<Row>({
                getRows: async (request) => {
                    requests.push(request)
                    await answer(request, requests.length)
                    const end = Math.min(request.endRow, TOTAL)
                    return {
                        rows: Array.from(
                            { length: Math.max(0, end - request.startRow) },
                            (_, i) => ({
                                id: `r${request.startRow + i}`
                            })
                        ),
                        rowCount: TOTAL
                    }
                }
            })
        ]
    })
    return { grid, requests, model: getServerRowModel(grid)! }
}

describe('fetchAll', () => {
    it('rejects with the error of the source when a batch fails', async () => {
        const { model } = gridOver((_, call) => {
            if (call === 2) throw new Error('503')
        })
        await expect(model.fetchAll({ batchSize: 100 })).rejects.toThrow('503')
    })

    it('stops loading once a batch has failed', async () => {
        const { model } = gridOver(() => {
            throw new Error('503')
        })
        await expect(model.fetchAll({ batchSize: 100 })).rejects.toThrow()
        expect(model.loading).toBe(false)
    })

    it('still answers every row when the reader turns the page meanwhile', async () => {
        const { grid, model } = gridOver((request) => {
            if (request.startRow === 100) getPagination(grid)!.setPage(2)
        })
        const rows = await model.fetchAll({ batchSize: 100 })
        expect(rows).toHaveLength(TOTAL)
    })

    it('asks every batch in the order the export started with', async () => {
        const { grid, requests, model } = gridOver((request) => {
            if (request.startRow === 100 && request.endRow === 200) {
                getSorting(grid)!.setSort([{ columnId: 'id', direction: 'desc' }])
            }
        })
        const rows = await model.fetchAll({ batchSize: 100 })
        const batches = requests.filter((request) => request.endRow - request.startRow === 100)
        expect(rows).toHaveLength(TOTAL)
        expect(batches.map((request) => request.sortModel)).toEqual([[], [], [], []])
    })
})
