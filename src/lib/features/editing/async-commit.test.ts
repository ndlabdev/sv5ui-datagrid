import type { StandardSchemaV1 } from '@standard-schema/spec'
import { describe, expect, it } from 'vitest'
import { createDataGrid } from '../../core/grid/index.js'
import type { ColumnDef } from '../../core/types/index.js'
import { editing, getEditing } from './index.js'
import type { EditingOptions } from './editing.types.js'

interface Row {
    id: string
    name: string
    note: string
}

type Answer = StandardSchemaV1.Result<unknown>

function heldValidator() {
    const waiting: { value: unknown; answer: (result: Answer) => void; fail: () => void }[] = []
    const schema: StandardSchemaV1 = {
        '~standard': {
            version: 1,
            vendor: 'test',
            validate: (value: unknown) =>
                new Promise<Answer>((resolve, reject) => {
                    waiting.push({
                        value,
                        answer: resolve,
                        fail: () => reject(new Error('offline'))
                    })
                })
        }
    }
    const accept = (at: number) => waiting[at].answer({ value: waiting[at].value })
    const refuse = (at: number) => waiting[at].answer({ issues: [{ message: 'taken' }] })
    return { schema, waiting, accept, refuse }
}

function setup(options: EditingOptions = {}) {
    const validator = heldValidator()
    const columns: ColumnDef<Row>[] = [
        { id: 'name', editable: true, schema: validator.schema },
        { id: 'note', editable: true }
    ]
    const grid = createDataGrid<Row>({
        columns,
        data: [
            { id: 'a', name: 'An', note: '' },
            { id: 'b', name: 'Binh', note: '' },
            { id: 'c', name: 'Chi', note: '' }
        ],
        getRowId: (row) => row.id,
        features: [editing(options)]
    })
    const edits: unknown[] = []
    grid.events.on('cellEdited', ({ rowId, newValue }) => edits.push([rowId, newValue]))
    grid.events.on('rowEdited', ({ rowId, changes }) => edits.push([rowId, changes]))
    grid.focus.focusCell({ row: 0, col: 0 })
    return { ...validator, grid, state: getEditing(grid)!, edits }
}

describe('a cell commit that waits for its validator', () => {
    it('writes once however many times it is committed', async () => {
        const { state, edits, waiting, accept } = setup()
        state.startEdit('a', 'name')
        state.setDraft('New')
        const answers = [state.commit(), state.commit()]
        expect(waiting).toHaveLength(1)

        accept(0)
        expect(await Promise.all(answers)).toEqual([true, true])
        expect(edits).toEqual([['a', 'New']])
        state.undo()
        expect(state.canUndo).toBe(false)
    })

    it('moves down one row, not one per Enter', async () => {
        const { grid, state, accept } = setup()
        state.startEdit('a', 'name')
        state.setDraft('New')
        state.commitAndMove('down')
        state.commitAndMove('down')
        accept(0)
        await state.commit()
        await Promise.resolve()
        expect(grid.focus.active).toEqual({ row: 1, col: 0 })
    })

    it('writes nothing once it was cancelled', async () => {
        const { grid, state, edits, accept } = setup()
        state.startEdit('a', 'name')
        state.setDraft('New')
        const answer = state.commit()
        state.cancel()
        accept(0)
        expect(await answer).toBe(false)
        expect(grid.data[0].name).toBe('An')
        expect(edits).toEqual([])
    })

    it('is still written after another cell was opened, and leaves that editor alone', async () => {
        const { grid, state, accept } = setup()
        state.startEdit('a', 'name')
        state.setDraft('New')
        const answer = state.commit()

        state.startEdit('b', 'note')
        state.setDraft('typing')
        accept(0)

        expect(await answer).toBe(true)
        expect(grid.data[0].name).toBe('New')
        expect(state.active).toEqual({ rowId: 'b', columnId: 'note' })
        expect(state.draft).toBe('typing')
    })

    it('does not show its error on the editor opened since', async () => {
        const { grid, state, refuse } = setup()
        state.startEdit('a', 'name')
        state.setDraft('New')
        const answer = state.commit()
        state.startEdit('b', 'note')
        refuse(0)

        expect(await answer).toBe(false)
        expect(state.error).toBeNull()
        expect(state.active).toEqual({ rowId: 'b', columnId: 'note' })
        expect(grid.data[0].name).toBe('An')
        expect(grid.announcer.message).toBe('taken')
    })

    it('takes the last value when the draft changed while it waited', async () => {
        const { grid, state, edits, accept } = setup()
        state.startEdit('a', 'name')
        state.setDraft('First')
        const first = state.commit()
        state.setDraft('Second')
        const second = state.commit()
        accept(1)
        accept(0)

        expect(await Promise.all([first, second])).toEqual([false, true])
        expect(grid.data[0].name).toBe('Second')
        expect(edits).toEqual([['a', 'Second']])
    })

    it('can be committed again after the validator threw', async () => {
        const { grid, state, waiting, accept } = setup()
        state.startEdit('a', 'name')
        state.setDraft('New')
        const failed = state.commit()
        waiting[0].fail()
        await expect(failed).rejects.toThrow('offline')

        const retried = state.commit()
        accept(1)
        expect(await retried).toBe(true)
        expect(grid.data[0].name).toBe('New')
    })
})

describe('a row commit that waits for its validator', () => {
    it('writes once however many times it is committed', async () => {
        const { state, edits, waiting, accept } = setup({ mode: 'row' })
        state.startRowEdit('a')
        state.setRowDraft('name', 'New')
        const answers = [state.commitRow(), state.commitRow()]
        expect(waiting).toHaveLength(1)
        accept(0)
        expect(await Promise.all(answers)).toEqual([true, true])
        expect(edits).toEqual([['a', { name: 'New', note: '' }]])
    })

    it('writes nothing once it was cancelled', async () => {
        const { grid, state, accept } = setup({ mode: 'row' })
        state.startRowEdit('a')
        state.setRowDraft('name', 'New')
        const answer = state.commitRow()
        state.cancelRow()
        accept(0)
        expect(await answer).toBe(false)
        expect(grid.data[0].name).toBe('An')
    })

    it('leaves the row opened since open', async () => {
        const { grid, state, accept } = setup({ mode: 'row' })
        state.startRowEdit('a')
        state.setRowDraft('name', 'New')
        const answer = state.commitRow()
        state.startRowEdit('b')
        accept(0)
        expect(await answer).toBe(true)
        expect(grid.data[0].name).toBe('New')
        expect(state.rowEditId).toBe('b')
        expect(state.drafts).toEqual({ name: 'Binh', note: '' })
    })
})
