const PAINT_PROPERTY =
    /^(--(?!dg-)[\w-]+|color|opacity|box-shadow|accent-color|caret-color|letter-spacing|white-space|(background|border|outline|font|text)(-[a-z-]+)?)$/

const PURE_FUNCTIONS = new Set([
    '',
    'rgb',
    'rgba',
    'hsl',
    'hsla',
    'hwb',
    'lab',
    'lch',
    'oklab',
    'oklch',
    'color',
    'color-mix',
    'light-dark',
    'var',
    'calc',
    'min',
    'max',
    'clamp',
    'linear-gradient',
    'radial-gradient',
    'conic-gradient',
    'repeating-linear-gradient',
    'repeating-radial-gradient',
    'repeating-conic-gradient'
])

function callsOnlyPureFunctions(value: string): boolean {
    for (const [, name] of value.matchAll(/([\w-]*)\(/g)) {
        if (!PURE_FUNCTIONS.has(name!.toLowerCase())) return false
    }
    return true
}

function isBalanced(value: string): boolean {
    let depth = 0
    for (const char of value) {
        if (char === '(') depth += 1
        if (char === ')') depth -= 1
        if (depth < 0) return false
    }
    return depth === 0
}

const isInert = (value: string): boolean =>
    !/[\\@<{}]|\/\*/.test(value) && callsOnlyPureFunctions(value)

export function inertColor(value: string | undefined): string | undefined {
    if (value === undefined || /["';]/.test(value)) return undefined
    return isInert(value) && isBalanced(value) ? value : undefined
}

export function inertStyle(style: Record<string, string>): Record<string, string> | undefined {
    const kept = Object.entries(style).filter(
        ([property, value]) => PAINT_PROPERTY.test(property) && isInert(value)
    )
    return kept.length > 0 ? Object.fromEntries(kept) : undefined
}
