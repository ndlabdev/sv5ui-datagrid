import type { StandardSchemaV1 } from '@standard-schema/spec'
import { describe, expect, it } from 'vitest'
import { createDataGrid, type GridState } from '../../core/grid/index.js'
import type { ColumnDef } from '../../core/types/index.js'
import { getRangeSelection, rangeSelection } from '../range-selection/index.js'
import { parseClipboardMatrix } from './edit-batch.js'
import { editing, getEditing } from './index.js'

interface Person {
    id: number
    name: string
    age: number
    dept: string
    active: boolean
}

function people(): Person[] {
    return [
        { id: 1, name: 'Alice', age: 30, dept: 'Core', active: true },
        { id: 2, name: 'Bob', age: 25, dept: 'Data', active: true },
        { id: 3, name: 'Carol', age: 45, dept: 'Core', active: false }
    ]
}

const columns: ColumnDef<Person>[] = [
    { id: 'name', editable: true },
    { id: 'age', editable: true, parse: (input) => Number(input) },
    { id: 'dept', editable: (ctx) => ctx.row.active }
]

function grid(): GridState<Person> {
    return createDataGrid<Person>({
        columns,
        data: people(),
        getRowId: (person) => String(person.id),
        features: [editing()]
    })
}

describe('parseClipboardMatrix', () => {
    it('splits rows on newlines and cells on tabs', () => {
        expect(parseClipboardMatrix('a\tb\nc\td')).toEqual([
            ['a', 'b'],
            ['c', 'd']
        ])
    })

    it('drops one trailing newline and normalizes CRLF', () => {
        expect(parseClipboardMatrix('a\tb\r\nc\td\r\n')).toEqual([
            ['a', 'b'],
            ['c', 'd']
        ])
    })

    it('treats a plain value as a single cell', () => {
        expect(parseClipboardMatrix('hello')).toEqual([['hello']])
    })

    it('is empty for empty text', () => {
        expect(parseClipboardMatrix('')).toEqual([])
    })
})

describe('pasteText', () => {
    it('fills from the focused cell rightward and downward', () => {
        const g = grid()
        const edit = getEditing(g)!
        g.focus.focusCell({ row: 0, col: 0 })

        edit.pasteText('Alicia\t31\nBobby\t26')

        expect(g.data[0]).toMatchObject({ name: 'Alicia', age: 31 })
        expect(g.data[1]).toMatchObject({ name: 'Bobby', age: 26 })
        expect(typeof g.data[0].age).toBe('number')
    })

    it('lands the whole paste as one undo step', () => {
        const g = grid()
        const edit = getEditing(g)!
        g.focus.focusCell({ row: 0, col: 0 })

        edit.pasteText('Alicia\t31\nBobby\t26')
        expect(edit.canUndo).toBe(true)
        edit.undo()

        expect(g.data[0]).toMatchObject({ name: 'Alice', age: 30 })
        expect(g.data[1]).toMatchObject({ name: 'Bob', age: 25 })
    })

    it('skips cells on a non-editable column', () => {
        const g = grid()
        const edit = getEditing(g)!
        g.focus.focusCell({ row: 2, col: 2 })
        edit.pasteText('Ops')

        expect(g.data[2].dept).toBe('Core')
    })

    it('stops at the last row instead of creating rows', () => {
        const g = grid()
        const edit = getEditing(g)!
        g.focus.focusCell({ row: 2, col: 0 })
        edit.pasteText('X\nY\nZ')

        expect(g.data).toHaveLength(3)
        expect(g.data[2].name).toBe('X')
    })

    it('does nothing when focus is on the header', () => {
        const g = grid()
        const edit = getEditing(g)!
        g.focus.focusCell({ row: -1, col: 0 })
        expect(edit.pasteText('X')).toBe(false)
        expect(g.data[0].name).toBe('Alice')
    })
})

describe('a paste keeps the type of the column', () => {
    interface Line {
        id: string
        done?: unknown
        amount?: unknown
        due?: unknown
    }

    function lines(data: Line[], columns: ColumnDef<Line>[]): GridState<Line> {
        const built = createDataGrid<Line>({
            columns,
            data,
            getRowId: (row) => row.id,
            features: [editing(), rangeSelection()]
        })
        built.focus.focusCell({ row: 0, col: 0 })
        return built
    }

    const typed: ColumnDef<Line>[] = [
        { id: 'done', type: 'boolean', editable: true },
        { id: 'amount', type: 'number', editable: true },
        { id: 'due', type: 'date', editable: true }
    ]

    const held = (): Line[] => [
        { id: 'a', done: true, amount: 1, due: null },
        { id: 'b', done: true, amount: 2, due: new Date(2026, 0, 1) }
    ]

    const expected = { done: false, amount: 1200, due: new Date(2026, 1, 3) }

    it('at the focused cell, an empty date cell included', () => {
        const g = lines(held(), typed)
        getEditing(g)!.pasteText('false\t1,200\t2026-02-03')
        expect(g.data[0]).toEqual({ id: 'a', ...expected })
    })

    it('over a selected range', () => {
        const g = lines(held(), typed)
        const range = getRangeSelection(g)!
        range.startRange(0, 0)
        range.extendTo(1, 2)
        range.pasteText('false\t1,200\t2026-02-03')
        expect(g.data).toEqual([
            { id: 'a', ...expected },
            { id: 'b', ...expected }
        ])
    })

    it('keeps a line break in the cell it was copied from', () => {
        const g = lines(
            [{ id: 'a' }, { id: 'b' }, { id: 'c', done: 'left' }],
            [{ id: 'done', editable: true }]
        )
        getEditing(g)!.pasteText('"line 1\nline 2"\nnext')
        expect(g.data.map((row) => row.done)).toEqual(['line 1\nline 2', 'next', 'left'])
    })

    it('hands a schema the text, since that is what it was written for', () => {
        const seen: unknown[] = []
        const schema: StandardSchemaV1 = {
            '~standard': {
                version: 1,
                vendor: 'test',
                validate: (value: unknown) => {
                    seen.push(value)
                    return { value: new Date(String(value)) }
                }
            }
        }
        const g = lines([held()[1]!], [{ id: 'due', type: 'date', editable: true, schema }])
        getEditing(g)!.pasteText('2026-02-03')
        expect(seen).toEqual(['2026-02-03'])
    })
})
