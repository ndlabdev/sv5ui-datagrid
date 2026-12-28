import type { ColumnDef, EditTransaction } from '../../core/types/index.js'
import {
    type DecimalMark,
    parseDate,
    parseNumber,
    toBoolean,
    toNumber
} from '../../core/utils/index.js'

const NUMERIC = new Set(['number', 'currency', 'percent'])
const DATED = new Set(['date', 'datetime'])

const CURRENCY = /\p{Sc}|đ|(?<![A-Za-z])[A-Z]{3}(?![A-Za-z])/gu
const GROUPED = /^[-+]?\d{1,3}([.,\s'\u2019])\d{3}(?:\1\d{3})*(?:[.,]\d+)?$/
const LAKH = /^[-+]?\d{1,2}(?:,\d{2})+,\d{3}(?:\.\d+)?$/
const PLAIN = /^[-+]?\d+(?:[.,]\d+)?$/

const WRITTEN_DATE =
    /^(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{4}$|(?=.*\d{4}).*\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/i

function decimalMarkOf(locale: string | undefined): DecimalMark | undefined {
    if (!locale) return undefined
    const parts = new Intl.NumberFormat(locale).formatToParts(1.5)
    return parts.find((part) => part.type === 'decimal')?.value === ',' ? ',' : undefined
}

function monthFirstIn(locale: string | undefined): boolean {
    const parts = new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).formatToParts(0)
    const order = parts.map((part) => part.type)
    return order.indexOf('month') < order.indexOf('day') && order.indexOf('year') > 0
}

function isWrittenNumber(text: string): boolean {
    return PLAIN.test(text) || GROUPED.test(text) || LAKH.test(text)
}

function writtenNumber(text: string, locale: string | undefined): number | null {
    const bare = text
        .replace(CURRENCY, '')
        .replaceAll('\u2212', '-')
        .trim()
        .replace(/^\((.+)\)$/, '-$1')
        .replace(/^([-+])\s+/, '$1')
    const digits = bare.replace(/\s*%$/, '')
    if (!isWrittenNumber(digits)) return null
    return parseNumber(bare, decimalMarkOf(locale)) ?? parseNumber(bare)
}

function numberIn<TRow>(text: string, def: ColumnDef<TRow>, locale?: string): number | null {
    const plain = toNumber(text)
    if (plain !== null) return plain
    const whole = def.type === 'percent' && def.typeOptions?.wholePercent === true
    return writtenNumber(whole ? text.replace('%', '') : text, locale)
}

export function typedValue<TRow>(raw: unknown, def: ColumnDef<TRow>, locale?: string): unknown {
    if (typeof raw !== 'string' || raw.trim() === '') return raw
    if (def.type === 'boolean') return toBoolean(raw) ?? raw
    if (NUMERIC.has(def.type ?? '')) return numberIn(raw, def, locale) ?? raw
    return raw
}

export function takesDates<TRow>(def: ColumnDef<TRow>): boolean {
    return DATED.has(def.type ?? '') && !def.parse && !def.schema
}

export function datedValue(text: string, held: unknown, locale?: string): unknown {
    if (!(held instanceof Date) && typeof held !== 'number') return text
    if (!WRITTEN_DATE.test(text.trim())) return text
    const date = parseDate(text, monthFirstIn(locale))
    if (!date) return text
    return held instanceof Date ? date : date.getTime()
}

interface DateSource<TRow> {
    defOf: (columnId: string) => ColumnDef<TRow> | undefined
    heldIn: (def: ColumnDef<TRow>) => unknown
    locale?: string
}

export function withDates<TRow>(
    edits: EditTransaction[],
    source: DateSource<TRow>
): EditTransaction[] {
    const held = new Map<string, unknown>()
    const read = (columnId: string, value: unknown): unknown => {
        const def = source.defOf(columnId)
        if (!def || typeof value !== 'string' || !takesDates(def)) return value
        if (!held.has(columnId)) held.set(columnId, source.heldIn(def))
        return datedValue(value, held.get(columnId), source.locale)
    }
    return edits.map(({ rowId, changes }) => ({
        rowId,
        changes: Object.fromEntries(
            Object.entries(changes).map(([id, value]) => [id, read(id, value)])
        )
    }))
}
