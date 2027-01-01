import { describe, expect, it } from 'vitest'
import {
    boundsOf,
    clampRange,
    containsCell,
    isInAnyRange,
    parseTsv,
    rangeBetween,
    rangeCols,
    rangeRows,
    rangeSize
} from './range.js'

describe('rangeBetween', () => {
    it('normalises whichever corner came first', () => {
        const forward = rangeBetween({ row: 1, col: 2 }, { row: 3, col: 5 })
        const backward = rangeBetween({ row: 3, col: 5 }, { row: 1, col: 2 })
        expect(forward).toEqual({ top: 1, left: 2, bottom: 3, right: 5 })
        expect(backward).toEqual(forward)
    })

    it('makes a single cell when both corners match', () => {
        expect(rangeBetween({ row: 2, col: 2 }, { row: 2, col: 2 })).toEqual({
            top: 2,
            left: 2,
            bottom: 2,
            right: 2
        })
    })
})

describe('membership', () => {
    const range = { top: 1, left: 1, bottom: 2, right: 3 }

    it('includes the edges and excludes the outside', () => {
        expect(containsCell(range, 1, 1)).toBe(true)
        expect(containsCell(range, 2, 3)).toBe(true)
        expect(containsCell(range, 0, 1)).toBe(false)
        expect(containsCell(range, 2, 4)).toBe(false)
    })

    it('checks several ranges at once', () => {
        const other = { top: 5, left: 0, bottom: 5, right: 0 }
        expect(isInAnyRange([range, other], 5, 0)).toBe(true)
        expect(isInAnyRange([range, other], 4, 0)).toBe(false)
        expect(isInAnyRange([], 1, 1)).toBe(false)
    })
})

describe('measurements', () => {
    it('counts rows, columns and cells', () => {
        const range = { top: 1, left: 1, bottom: 2, right: 3 }
        expect(rangeRows(range)).toBe(2)
        expect(rangeCols(range)).toBe(3)
        expect(rangeSize(range)).toBe(6)
    })

    it('bounds several ranges', () => {
        expect(
            boundsOf([
                { top: 3, left: 0, bottom: 4, right: 1 },
                { top: 1, left: 2, bottom: 2, right: 5 }
            ])
        ).toEqual({ top: 1, left: 0, bottom: 4, right: 5 })
        expect(boundsOf([])).toBeNull()
    })
})

describe('clampRange', () => {
    it('trims to the grid', () => {
        expect(clampRange({ top: -2, left: 0, bottom: 99, right: 99 }, 4, 2)).toEqual({
            top: 0,
            left: 0,
            bottom: 4,
            right: 2
        })
    })

    it('returns null when the range starts past the grid', () => {
        expect(clampRange({ top: 9, left: 0, bottom: 12, right: 1 }, 4, 2)).toBeNull()
    })
})

describe('parseTsv', () => {
    it('splits rows and columns', () => {
        expect(parseTsv('a\tb\nc\td')).toEqual([
            ['a', 'b'],
            ['c', 'd']
        ])
    })

    it('accepts CRLF and ignores a trailing newline', () => {
        expect(parseTsv('a\tb\r\nc\td\r\n')).toEqual([
            ['a', 'b'],
            ['c', 'd']
        ])
    })

    it('keeps empty cells', () => {
        expect(parseTsv('a\t\tc')).toEqual([['a', '', 'c']])
    })

    it('returns nothing for empty text', () => {
        expect(parseTsv('')).toEqual([])
        expect(parseTsv('\n')).toEqual([])
    })
})
