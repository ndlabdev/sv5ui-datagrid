import { FormulaSyntaxError, type Node, parse } from '../formula/index.js'
import type { FormatPaint, FormatRule, FormatTarget } from './conditional-formatting.types.js'
import { classNames, inertClass, inertColor, inertStyle } from './css-values.js'

export const MAX_RULES = 64

const KINDS = new Set(['colorScale', 'dataBar', 'expression', 'duplicates', 'topN'])

export interface RuleParseError {
    message: string
    at: number
}

interface CompiledRule {
    node: Node | null
    error: RuleParseError | null
}

export type CompiledRules = ReadonlyMap<string, CompiledRule>

export const NO_COMPILED: CompiledRules = new Map<string, CompiledRule>()

export function ruleId(rule: FormatRule, index: number): string {
    return rule.id ?? `${rule.kind}:${index}`
}

export function appliesTo(
    rule: FormatRule,
    columnId: string,
    measureOf: (id: string) => number | undefined
): boolean {
    const target = rule.column
    if (target === undefined) return true
    if (typeof target === 'string') return target === columnId
    return measureOf(columnId) === target.measure
}

function freeId(kind: string, taken: Set<string>): string {
    let suffix = taken.size
    let id = `${kind}:${suffix}`
    while (taken.has(id)) id = `${kind}:${++suffix}`
    return id
}

export function normalizeRules(rules: readonly FormatRule[]): FormatRule[] {
    const kept = rules.slice(0, MAX_RULES)
    const taken = new Set<string>()
    const out: FormatRule[] = []

    for (const rule of kept) {
        const id = rule.id && !taken.has(rule.id) ? rule.id : freeId(rule.kind, taken)
        taken.add(id)
        out.push(rule.id === id ? rule : { ...rule, id })
    }
    return out
}

export function copyRules(rules: readonly FormatRule[]): FormatRule[] {
    return rules.map((rule) =>
        'style' in rule && rule.style ? { ...rule, style: { ...rule.style } } : { ...rule }
    )
}

export type ReportParseError = (ruleId: string, message: string, at: number) => void

export function compileRules(
    rules: readonly FormatRule[],
    report: ReportParseError
): CompiledRules {
    const out = new Map<string, CompiledRule>()
    for (const [index, rule] of rules.entries()) {
        if (rule.kind !== 'expression') continue
        const id = ruleId(rule, index)
        try {
            out.set(id, { node: parse(rule.when), error: null })
        } catch (error) {
            const failure = {
                message: error instanceof Error ? error.message : String(error),
                at: error instanceof FormulaSyntaxError ? error.at : 0
            }
            out.set(id, { node: null, error: failure })
            report(id, failure.message, failure.at)
        }
    }
    return out
}

function styleOf(value: unknown): Record<string, string> | undefined {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined
    const out: Record<string, string> = {}
    for (const [property, declaration] of Object.entries(value as Record<string, unknown>)) {
        if (typeof declaration === 'string') out[property] = declaration
    }
    return inertStyle(out)
}

const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)

const color = (value: unknown): string | undefined => inertColor(text(value))

const finite = (value: unknown): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined

const flag = (value: unknown): boolean | undefined =>
    typeof value === 'boolean' ? value : undefined

function paintFields(source: Record<string, unknown>, declared: readonly string[]): FormatPaint {
    return { class: inertClass(text(source.class), declared), style: styleOf(source.style) }
}

export function classesOf(rules: readonly FormatRule[]): string[] {
    return rules.flatMap((rule) => ('class' in rule ? classNames(rule.class) : []))
}

function targetOf(value: unknown): FormatTarget | undefined {
    const named = text(value)
    if (named) return named

    const shape = value as { measure?: unknown } | null
    const measure = shape?.measure
    if (typeof measure !== 'number' || !Number.isInteger(measure) || measure < 0) return undefined
    return { measure }
}

function ruleOf(source: Record<string, unknown>, declared: readonly string[]): FormatRule | null {
    const kind = source.kind
    if (typeof kind !== 'string' || !KINDS.has(kind)) return null
    const column = targetOf(source.column)
    if (kind !== 'expression' && column === undefined) return null

    const base = { id: text(source.id), column }

    switch (kind) {
        case 'colorScale':
            return {
                ...base,
                column: column!,
                kind,
                from: color(source.from),
                to: color(source.to),
                via: color(source.via),
                min: finite(source.min),
                max: finite(source.max)
            }
        case 'dataBar':
            return {
                ...base,
                column: column!,
                kind,
                color: color(source.color),
                negativeColor: color(source.negativeColor),
                min: finite(source.min),
                max: finite(source.max)
            }
        case 'expression': {
            const when = text(source.when)
            return when ? { ...base, kind, when, ...paintFields(source, declared) } : null
        }
        case 'duplicates':
            return {
                ...base,
                column: column!,
                kind,
                unique: flag(source.unique),
                ...paintFields(source, declared)
            }
        default:
            return {
                ...base,
                column: column!,
                kind: 'topN',
                n: finite(source.n),
                bottom: flag(source.bottom),
                ...paintFields(source, declared)
            }
    }
}

export function sanitizeRules(
    slice: unknown,
    declared: readonly string[] = []
): FormatRule[] | null {
    if (!Array.isArray(slice)) return null
    const out: FormatRule[] = []
    for (const entry of slice) {
        if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) continue
        const rule = ruleOf(entry as Record<string, unknown>, declared)
        if (rule) out.push(rule)
        if (out.length === MAX_RULES) break
    }
    return normalizeRules(out)
}
