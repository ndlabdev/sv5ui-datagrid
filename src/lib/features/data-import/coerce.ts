import { type ColumnDef } from '../../core/types/index.js'
import { type DecimalMark, parseDate, parseNumber, toBoolean } from '../../core/utils/index.js'
import type { SourceValue } from './mapping.js'

type CoerceKind = 'text' | 'number' | 'date' | 'boolean'

interface Coerced {
    value: unknown
    problem: 'number' | 'date' | 'boolean' | null
}

const BY_COLUMN_TYPE: Record<string, CoerceKind> = {
    number: 'number',
    currency: 'number',
    percent: 'number',
    progress: 'number',
    rating: 'number',
    date: 'date',
    datetime: 'date',
    boolean: 'boolean'
}

export function kindOfColumn<TRow>(column: ColumnDef<TRow>): CoerceKind {
    return BY_COLUMN_TYPE[column.type ?? 'text'] ?? 'text'
}

export function parseBoolean(text: string): boolean | null {
    return toBoolean(text)
}

function coerceNumber(raw: SourceValue, mark?: DecimalMark): Coerced {
    if (typeof raw === 'number') return { value: raw, problem: null }
    if (typeof raw === 'boolean') return { value: raw ? 1 : 0, problem: null }
    if (raw instanceof Date) return { value: raw.getTime(), problem: null }

    const parsed = parseNumber(String(raw), mark)
    return parsed === null ? { value: null, problem: 'number' } : { value: parsed, problem: null }
}

function coerceDate(raw: SourceValue): Coerced {
    if (raw instanceof Date) return { value: raw, problem: null }
    if (typeof raw === 'number') return { value: new Date(raw), problem: null }
    if (typeof raw === 'boolean') return { value: null, problem: 'date' }

    const parsed = parseDate(String(raw))
    return parsed === null ? { value: null, problem: 'date' } : { value: parsed, problem: null }
}

function coerceBoolean(raw: SourceValue): Coerced {
    if (typeof raw === 'boolean') return { value: raw, problem: null }
    if (typeof raw === 'number') return { value: raw !== 0, problem: null }
    if (raw instanceof Date) return { value: null, problem: 'boolean' }

    const parsed = parseBoolean(String(raw))
    return parsed === null ? { value: null, problem: 'boolean' } : { value: parsed, problem: null }
}

function coerceText(raw: SourceValue): Coerced {
    if (raw instanceof Date) return { value: raw.toISOString().slice(0, 10), problem: null }
    return { value: String(raw), problem: null }
}

export function coerce(raw: SourceValue, kind: CoerceKind, mark?: DecimalMark): Coerced {
    if (raw === null || raw === undefined || raw === '') return { value: null, problem: null }

    switch (kind) {
        case 'number':
            return coerceNumber(raw, mark)
        case 'date':
            return coerceDate(raw)
        case 'boolean':
            return coerceBoolean(raw)
        default:
            return coerceText(raw)
    }
}
