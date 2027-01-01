import { parseDate, parseTime, Time, type DateValue } from '@internationalized/date'
import { dayOf, dayText, isBlank, timeText, toDate } from '../../core/utils/index.js'

export function toDateValue(value: unknown): DateValue | undefined {
    if (isBlank(value)) return undefined

    const date = toDate(value)
    if (!date) return undefined
    try {
        return parseDate(dayOf(date))
    } catch {
        return undefined
    }
}

export function fromDateValue(
    value: { year: number; month: number; day: number } | undefined
): string {
    if (!value) return ''
    return dayText(value.year, value.month, value.day)
}

export function toTimeValue(value: unknown): Time | undefined {
    if (isBlank(value)) return undefined
    try {
        return parseTime(String(value))
    } catch {
        return undefined
    }
}

export function fromTimeValue(value: { hour: number; minute: number } | undefined): string {
    if (!value) return ''
    return timeText(value.hour, value.minute)
}
