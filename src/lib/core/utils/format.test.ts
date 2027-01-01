import { describe, expect, it } from 'vitest'
import type { ColumnDef } from '../types/index.js'
import {
    clampToMax,
    DEFAULT_EMPTY_TEXT,
    formatCellText,
    formatCurrency,
    formatDate,
    formatNumber,
    formatPercent,
    isBlank,
    toDate,
    toNumber
} from './format.js'

describe('coercion', () => {
    it('reads numbers from numbers and numeric strings', () => {
        expect(toNumber(42)).toBe(42)
        expect(toNumber('42.5')).toBe(42.5)
    })

    it.each([null, undefined, '', '  ', 'abc', NaN, Infinity, {}])(
        'refuses %p rather than producing NaN',
        (value) => {
            expect(toNumber(value)).toBeNull()
        }
    )

    it('reads dates from Date, ISO strings and epoch numbers', () => {
        const iso = '2026-03-14T10:30:00.000Z'
        expect(toDate(new Date(iso))?.toISOString()).toBe(iso)
        expect(toDate(iso)?.toISOString()).toBe(iso)
        expect(toDate(Date.parse(iso))?.toISOString()).toBe(iso)
    })

    it('reads a plain date as the day it spells, not as UTC midnight', () => {
        const date = toDate('2026-03-14')!
        expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 2, 14])
        expect(formatDate('2026-03-14', { locale: 'en-US' })).toBe('Mar 14, 2026')
    })

    it('keeps a year under a hundred out of the 1900s', () => {
        const date = toDate('0002-01-05')!
        expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2, 0, 5])
        expect(toDate('0099-12-31')?.getFullYear()).toBe(99)
        expect(toDate('0100-01-01')?.getFullYear()).toBe(100)
    })

    it('refuses a plain date whose components cannot mean a day', () => {
        expect(toDate('2026-02-30')).toBeNull()
        expect(toDate('2026-13-01')).toBeNull()
    })

    it.each([null, undefined, 'not a date', new Date('nope')])(
        'refuses %p rather than rendering Invalid Date',
        (value) => {
            expect(toDate(value)).toBeNull()
        }
    )

    it('treats only null, undefined and empty string as blank', () => {
        expect([null, undefined, ''].every(isBlank)).toBe(true)
        expect([0, false, 'x', NaN].some(isBlank)).toBe(false)
    })
})

describe('formatting', () => {
    it('formats numbers with grouping for the given locale', () => {
        expect(formatNumber(1234567.891, { locale: 'en-US' })).toBe('1,234,567.891')
        expect(formatNumber(1234.5, { locale: 'de-DE' })).toBe('1.234,5')
    })

    it('honours explicit Intl options', () => {
        expect(
            formatNumber(1.23456, { locale: 'en-US', numberFormat: { maximumFractionDigits: 2 } })
        ).toBe('1.23')
    })

    it('formats currency and lets the code be overridden', () => {
        expect(formatCurrency(1234.5, { locale: 'en-US' })).toBe('$1,234.50')
        expect(formatCurrency(1234.5, { locale: 'en-US', currency: 'EUR' })).toBe('€1,234.50')
    })

    it('treats percent input as a ratio by default', () => {
        expect(formatPercent(0.42, { locale: 'en-US' })).toBe('42%')
    })

    it('accepts whole percents when told to', () => {
        expect(formatPercent(42, { locale: 'en-US', wholePercent: true })).toBe('42%')
    })

    it('formats dates and datetimes', () => {
        const value = new Date('2026-03-14T10:30:00Z')
        const options = { locale: 'en-US', dateFormat: { timeZone: 'UTC' } as const }
        expect(formatDate(value, options)).toBe('Mar 14, 2026')
        expect(formatDate(value, options, true)).toBe('Mar 14, 2026, 10:30 AM')
    })

    describe('a dateFormat that names its own parts', () => {
        const value = new Date('2026-03-14T10:30:05Z')
        const dated = (dateFormat: Intl.DateTimeFormatOptions, withTime = false) =>
            formatDate(
                value,
                { locale: 'en-US', dateFormat: { timeZone: 'UTC', ...dateFormat } },
                withTime
            )

        it('draws those parts and no others', () => {
            const day = { year: 'numeric', month: 'short', day: 'numeric' } as const
            expect(dated(day)).toBe('Mar 14, 2026')
            expect(dated(day, true)).toBe('Mar 14, 2026')
            expect(dated({ month: 'long', year: 'numeric' })).toBe('March 2026')
            expect(dated({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, true)).toBe(
                '10:30'
            )
        })

        it.each<Intl.DateTimeFormatOptions>([
            { weekday: 'short' },
            { era: 'short' },
            { year: 'numeric' },
            { month: 'short' },
            { day: 'numeric' },
            { dayPeriod: 'short' },
            { hour: 'numeric' },
            { minute: 'numeric' },
            { second: 'numeric' },
            { fractionalSecondDigits: 3 },
            { timeZoneName: 'short' }
        ])('takes %o on its own', (part) => {
            const expected = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...part })
            expect(dated(part)).toBe(expected.format(value))
            expect(dated(part, true)).toBe(expected.format(value))
        })

        it('keeps the default style for an option that is not a part', () => {
            expect(dated({ hour12: false }, true)).toBe('Mar 14, 2026, 10:30')
            expect(dated({ year: undefined })).toBe('Mar 14, 2026')
        })

        it('keeps a style the column asks for', () => {
            expect(dated({ dateStyle: 'long' })).toBe('March 14, 2026')
            expect(dated({ dateStyle: 'short' }, true)).toBe('3/14/26, 10:30 AM')
            expect(dated({ timeStyle: 'short' })).toBe('Mar 14, 2026, 10:30 AM')
        })
    })

    it('returns an empty string rather than NaN or Invalid Date', () => {
        expect(formatNumber('abc')).toBe('')
        expect(formatCurrency(null)).toBe('')
        expect(formatPercent(undefined)).toBe('')
        expect(formatDate('nonsense')).toBe('')
    })
})

describe('clampToMax', () => {
    it('keeps a value inside 0..max', () => {
        expect(clampToMax(50, 100)).toBe(50)
        expect(clampToMax(150, 100)).toBe(100)
        expect(clampToMax(-10, 100)).toBe(0)
    })

    it('treats unreadable values as zero', () => {
        expect(clampToMax('abc', 5)).toBe(0)
        expect(clampToMax(null, 5)).toBe(0)
    })
})

describe('a typed column handed text it cannot read', () => {
    const number: ColumnDef<{ v: unknown }> = { id: 'v', type: 'number' }
    const date: ColumnDef<{ v: unknown }> = { id: 'v', type: 'date' }
    const currency: ColumnDef<{ v: unknown }> = { id: 'v', type: 'currency' }

    it('declines rather than answering the empty string', () => {
        expect(formatCellText('notanumber', number)).toBeUndefined()
        expect(formatCellText('1234-56-78', date)).toBeUndefined()
        expect(formatCellText('maybe', currency)).toBeUndefined()
    })

    it('keeps answering for a value it can read, and for a blank', () => {
        expect(formatCellText('42', number)).toBe('42')
        expect(formatCellText('', number)).toBe(DEFAULT_EMPTY_TEXT)
        expect(formatCellText(null, number)).toBe(DEFAULT_EMPTY_TEXT)
    })
})
