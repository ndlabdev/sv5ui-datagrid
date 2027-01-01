import { describe, expect, it } from 'vitest'
import type { ColumnDef } from '../../core/types/index.js'
import { datedValue, takesDates, typedValue } from './typed-value.js'

const number: ColumnDef<object> = { id: 'n', type: 'number' }
const percent: ColumnDef<object> = { id: 'p', type: 'percent' }
const whole: ColumnDef<object> = { id: 'w', type: 'percent', typeOptions: { wholePercent: true } }
const boolean: ColumnDef<object> = { id: 'b', type: 'boolean' }

describe('text written into a number column', () => {
    it.each([
        ['42', 42],
        ['-1.5', -1.5],
        ['1e3', 1000],
        ['1,200', 1200],
        ['1,234,567.89', 1234567.89],
        ['1.234.567,89', 1234567.89],
        ['1 234,5', 1234.5],
        ["1'234.50", 1234.5],
        ['1\u2019234.50', 1234.5],
        ['1,23,456.00', 123456],
        ['1,5', 1.5],
        ['$1,200.50', 1200.5],
        ['-$1,200', -1200],
        ['1.200.000 ₫', 1_200_000],
        ['1,200 USD', 1200],
        ['EUR 1,200', 1200],
        ['(1,200)', -1200],
        ['\u22125', -5],
        ['12%', 0.12]
    ])('reads %s as %s', (text, expected) => {
        expect(typedValue(text, number)).toBe(expected)
    })

    it.each([
        'abc',
        'A-12',
        'abc123',
        '12 apples',
        '10 20',
        '1,2,3',
        '2026-02-03',
        '090-123',
        '1/2'
    ])('leaves %s as it was written, for the validator to refuse', (text) => {
        expect(typedValue(text, number)).toBe(text)
    })

    it('follows the decimal mark of the locale where one comma could be either', () => {
        expect(typedValue('1,200', number, 'en-US')).toBe(1200)
        expect(typedValue('1,200', number, 'de-DE')).toBe(1.2)
        expect(typedValue('1.200,50', number, 'vi-VN')).toBe(1200.5)
    })

    it('reads a percent as the column holds it', () => {
        expect(typedValue('12.5%', percent)).toBe(0.125)
        expect(typedValue('7%', whole)).toBe(7)
        expect(typedValue('0.07', percent)).toBe(0.07)
    })
})

describe('text written into a boolean column', () => {
    it.each([
        ['false', false],
        ['TRUE', true],
        ['0', false],
        ['yes', true]
    ])('reads %s as %s', (text, expected) => {
        expect(typedValue(text, boolean)).toBe(expected)
    })

    it('leaves a blank and a word it does not know alone', () => {
        expect(typedValue('', boolean)).toBe('')
        expect(typedValue('maybe', boolean)).toBe('maybe')
    })
})

describe('what is not text, or not typed', () => {
    it('passes through', () => {
        expect(typedValue(false, boolean)).toBe(false)
        expect(typedValue(null, number)).toBeNull()
        expect(typedValue('1,200', { id: 'free' })).toBe('1,200')
    })
})

describe('text pasted into a date column', () => {
    const held = new Date(2026, 0, 1)
    const day = (value: unknown) => {
        const date = value as Date
        return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    }

    it('becomes a Date where the column holds Dates', () => {
        expect(day(datedValue('2026-02-03', held))).toEqual([2026, 2, 3])
        expect(day(datedValue('3 Feb 2026', held))).toEqual([2026, 2, 3])
        expect(day(datedValue('25/02/2026', held, 'en-US'))).toEqual([2026, 2, 25])
    })

    it('reads day and month in the order of the locale', () => {
        expect(day(datedValue('03/02/2026', held, 'vi-VN'))).toEqual([2026, 2, 3])
        expect(day(datedValue('03/02/2026', held, 'en-US'))).toEqual([2026, 3, 2])
    })

    it('becomes a timestamp where the column holds timestamps', () => {
        expect(datedValue('2026-02-03', held.getTime())).toBe(new Date(2026, 1, 3).getTime())
    })

    it('stays text where the column holds text, or nothing yet', () => {
        expect(datedValue('2026-02-03', '2026-01-01')).toBe('2026-02-03')
        expect(datedValue('2026-02-03', undefined)).toBe('2026-02-03')
    })

    it.each(['Room 5', 'Room 2026', '2026-02-31', 'n/a', ''])('leaves %s alone', (text) => {
        expect(datedValue(text, held)).toBe(text)
    })

    it('is left to a column that parses or validates it itself', () => {
        expect(takesDates({ id: 'd', type: 'date' })).toBe(true)
        expect(takesDates({ id: 'd', type: 'date', parse: String })).toBe(false)
        expect(takesDates({ id: 'd' })).toBe(false)
    })
})
