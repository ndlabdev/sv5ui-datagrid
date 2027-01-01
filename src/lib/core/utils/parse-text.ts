const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/
const ISO_ZONE = /(?:Z|[+-]\d{2}:?\d{2})$/i
const DMY = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/

export type DecimalMark = '.' | ','

function withMark(body: string, mark: DecimalMark): string {
    const other = mark === '.' ? ',' : '.'
    const stripped = body.split(other).join('')
    return mark === ',' ? stripped.replace(',', '.') : stripped
}

function separatorsOf(body: string): { normalized: string } {
    const lastComma = body.lastIndexOf(',')
    const lastDot = body.lastIndexOf('.')

    if (lastComma >= 0 && lastDot >= 0) {
        return {
            normalized:
                lastComma > lastDot
                    ? body.replace(/\./g, '').replace(',', '.')
                    : body.replace(/,/g, '')
        }
    }

    if (lastComma >= 0) {
        const decimals = body.length - lastComma - 1
        const grouped = (body.match(/,/g) ?? []).length > 1
        return {
            normalized: grouped || decimals === 3 ? body.replace(/,/g, '') : body.replace(',', '.')
        }
    }

    if ((body.match(/\./g) ?? []).length > 1) return { normalized: body.replace(/\./g, '') }
    return { normalized: body }
}

export function parseNumber(text: string, mark?: DecimalMark): number | null {
    const trimmed = text.trim().replace(/[\s\u00a0\u202f]/g, '')
    if (trimmed === '') return null

    const bracketed = /^\((.*)\)$/.exec(trimmed)
    const unwrapped = bracketed ? (bracketed[1] ?? '') : trimmed

    const percent = unwrapped.endsWith('%')
    const body = (percent ? unwrapped.slice(0, -1) : unwrapped).replace(/[^0-9,.\-+eE]/g, '')
    if (body === '') return null

    const parsed = Number(mark ? withMark(body, mark) : separatorsOf(body).normalized)
    if (!Number.isFinite(parsed)) return null

    const scaled = percent ? parsed / 100 : parsed
    return bracketed ? -Math.abs(scaled) : scaled
}

function exists(made: Date, year: number, month: number, day: number): boolean {
    return (
        !Number.isNaN(made.getTime()) &&
        made.getFullYear() === year &&
        made.getMonth() === month - 1 &&
        made.getDate() === day
    )
}

function fromIso(trimmed: string): Date | null {
    const iso = ISO_DATE.exec(trimmed)
    if (!iso) return null

    if (ISO_ZONE.test(trimmed)) {
        const zoned = new Date(trimmed)
        return Number.isNaN(zoned.getTime()) ? null : zoned
    }

    const [year, month, day] = [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    const made = new Date(
        year,
        month - 1,
        day,
        Number(iso[4] ?? 0),
        Number(iso[5] ?? 0),
        Number(iso[6] ?? 0)
    )
    return exists(made, year, month, day) ? made : null
}

const CENTURY_BREAK = 70

function centuryOf(twoDigits: number): number {
    return twoDigits < CENTURY_BREAK ? 2000 + twoDigits : 1900 + twoDigits
}

function dayAndMonth(first: number, second: number, monthFirst: boolean): [number, number] {
    if (first > 12) return [first, second]
    if (second > 12 || monthFirst) return [second, first]
    return [first, second]
}

function fromSlashes(trimmed: string, monthFirst: boolean): Date | null {
    const dmy = DMY.exec(trimmed)
    if (!dmy) return null

    const [day, month] = dayAndMonth(Number(dmy[1]), Number(dmy[2]), monthFirst)

    const written = dmy[3] ?? ''
    const year = written.length === 2 ? centuryOf(Number(written)) : Number(written)

    const made = new Date(year, month - 1, day)
    return exists(made, year, month, day) ? made : null
}

export function parseDate(text: string, monthFirst = false): Date | null {
    const trimmed = text.trim()
    if (trimmed === '') return null

    if (ISO_DATE.test(trimmed)) return fromIso(trimmed)
    if (DMY.test(trimmed)) return fromSlashes(trimmed, monthFirst)
    if (/^[+-]?\d+$/.test(trimmed)) return null

    const parsed = new Date(trimmed)
    return Number.isNaN(parsed.getTime()) ? null : parsed
}
