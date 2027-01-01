import type { AdvancedFilterOp } from './advanced-filter.types.js'

export const ADVANCED_OPS: AdvancedFilterOp[] = [
    'contains',
    'notContains',
    'equals',
    'notEqual',
    'startsWith',
    'endsWith',
    'gt',
    'gte',
    'lt',
    'lte',
    'between',
    'before',
    'after',
    'in',
    'blank',
    'notBlank'
]
