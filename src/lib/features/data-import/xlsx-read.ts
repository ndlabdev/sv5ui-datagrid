import { readArchive } from './unzip.js'
import { attributeOf, elementsOf, firstBody } from './xml-scan.js'

interface SheetCell {
    value: string | number | boolean | Date | null
}

const ENTITIES: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'"
}

const EXCEL_EPOCH = Date.UTC(1899, 11, 30)
const MS_PER_DAY = 86_400_000

const MAX_CODE_POINT = 0x10ffff

function fromCode(code: number, whole: string): string {
    if (!Number.isFinite(code) || code < 0 || code > MAX_CODE_POINT) return whole
    return String.fromCodePoint(code)
}

export function unescapeXml(text: string): string {
    return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole, entity: string) => {
        if (entity.startsWith('#x') || entity.startsWith('#X')) {
            return fromCode(Number.parseInt(entity.slice(2), 16), whole)
        }
        if (entity.startsWith('#')) return fromCode(Number.parseInt(entity.slice(1), 10), whole)
        return ENTITIES[entity] ?? whole
    })
}

function refuseDoctype(xml: string, what: string): void {
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
        throw new Error(
            `${what} carries a DOCTYPE or ENTITY declaration. Those are how a small file expands ` +
                'into a huge one, and this reader does not resolve them.'
        )
    }
}

function textOf(node: string): string {
    let out = ''
    for (const { body } of elementsOf(node, 't')) out += unescapeXml(body ?? '')
    return out
}

export function readSharedStrings(xml: string | undefined): string[] {
    if (!xml) return []
    refuseDoctype(xml, 'sharedStrings.xml')

    const strings: string[] = []
    for (const { body } of elementsOf(xml, 'si')) strings.push(textOf(body ?? ''))
    return strings
}

export function columnIndexOf(reference: string): number {
    let index = 0
    for (const char of reference) {
        const code = char.charCodeAt(0)
        if (code < 65 || code > 90) break
        index = index * 26 + (code - 64)
    }
    return index - 1
}

export function serialToDate(serial: number): Date {
    return new Date(EXCEL_EPOCH + Math.round(serial * MS_PER_DAY))
}

interface CellContext {
    type: string | undefined
    style: number | undefined
    strings: string[]
    dateStyles: Set<number>
}

function typedValue(text: string, context: CellContext): SheetCell['value'] | undefined {
    if (context.type === 's') return context.strings[Number(text)] ?? ''
    if (context.type === 'str') return text
    if (context.type === 'b') return text === '1'
    if (context.type === 'e') return null
    return undefined
}

function cellValue(cell: string, context: CellContext): SheetCell['value'] {
    if (context.type === 'inlineStr') return textOf(cell)

    const raw = firstBody(cell, 'v')
    if (raw === undefined) return null

    const text = unescapeXml(raw)
    const typed = typedValue(text, context)
    if (typed !== undefined) return typed

    const numeric = Number(text)
    if (!Number.isFinite(numeric)) return text
    if (context.style !== undefined && context.dateStyles.has(context.style)) {
        return serialToDate(numeric)
    }
    return numeric
}

function customDateFormats(stylesXml: string): Set<number> {
    const ids = new Set<number>([14, 15, 16, 17, 22, 45, 46, 47])
    for (const { attributes } of elementsOf(stylesXml, 'numFmt')) {
        const id = attributeOf(attributes, 'numFmtId')
        if (id === undefined) continue

        const code = unescapeXml(attributeOf(attributes, 'formatCode') ?? '')
        if (/[dmyhs]/i.test(code) && !/[#0]/.test(code.replace(/\[[^\][]*\]/g, ''))) {
            ids.add(Number(id))
        }
    }
    return ids
}

export function readDateStyles(stylesXml: string | undefined): Set<number> {
    const styles = new Set<number>()
    if (!stylesXml) return styles
    refuseDoctype(stylesXml, 'styles.xml')

    const dateFormats = customDateFormats(stylesXml)

    let index = 0
    for (const { attributes } of elementsOf(firstBody(stylesXml, 'cellXfs') ?? '', 'xf')) {
        if (dateFormats.has(Number(attributeOf(attributes, 'numFmtId') ?? '0'))) styles.add(index)
        index += 1
    }
    return styles
}

const MAX_COLUMNS = 16_384

function placeOf(reference: string | undefined, next: number): number {
    const letters = /^[A-Z]+(?=\d)/.exec(reference ?? '')?.[0]
    if (letters === undefined) return next

    const at = columnIndexOf(letters)
    if (at >= MAX_COLUMNS) {
        throw new RangeError(
            `The worksheet places a cell at ${letters.slice(0, 12)}, past the last column a ` +
                'spreadsheet has.'
        )
    }
    return at
}

interface SheetRow {
    cells: SheetCell['value'][]
    width: number
}

function readRow(body: string, strings: string[], dateStyles: Set<number>): SheetRow {
    const cells: SheetCell['value'][] = []
    let width = 0

    for (const cell of elementsOf(body, 'c')) {
        const at = placeOf(attributeOf(cell.attributes, 'r'), width)
        const style = attributeOf(cell.attributes, 's')
        const value = cellValue(cell.body ?? '', {
            type: attributeOf(cell.attributes, 't'),
            style: style === undefined ? undefined : Number(style),
            strings,
            dateStyles
        })

        width = Math.max(width, at + 1)
        if (value === null && at >= cells.length) continue

        while (cells.length < at) cells.push(null)
        cells[at] = value
    }

    return { cells, width }
}

interface SheetLimits {
    dateStyles?: Set<number>
    maxRows?: number
    maxCells?: number
}

const DEFAULT_SHEET_MAX_ROWS = 200_000
const DEFAULT_SHEET_MAX_CELLS = 4_000_000

function refuseTooMany(counted: {
    rows: number
    cells: number
    maxRows: number
    maxCells: number
}): void {
    const { rows, cells, maxRows, maxCells } = counted
    if (rows > maxRows) {
        throw new RangeError(
            `The worksheet holds more than ${maxRows.toLocaleString('en-US')} rows, which is ` +
                'more than this reads in one go. Split it, or raise maxRows.'
        )
    }
    if (cells > maxCells) {
        throw new RangeError(
            `The worksheet holds more than ${maxCells.toLocaleString('en-US')} cells, which ` +
                'is more than this reads in one go. Split it into smaller files.'
        )
    }
}

export function readSheet(
    xml: string,
    strings: string[],
    limits: SheetLimits = {}
): SheetCell['value'][][] {
    refuseDoctype(xml, 'The worksheet')

    const dateStyles = limits.dateStyles ?? new Set<number>()
    const maxRows = limits.maxRows ?? DEFAULT_SHEET_MAX_ROWS

    const maxCells = limits.maxCells ?? DEFAULT_SHEET_MAX_CELLS

    const rows: SheetRow[] = []
    let cells = 0
    let widest = 0

    const count = (more: number) => {
        cells += more
        refuseTooMany({ rows: rows.length, cells, maxRows, maxCells })
    }

    for (const { body } of elementsOf(xml, 'row')) {
        const row = readRow(body ?? '', strings, dateStyles)
        rows.push(row)
        widest = Math.max(widest, row.cells.length)
        count(row.cells.length)
    }

    while (rows.length > 0 && rows[rows.length - 1]!.cells.every((cell) => cell === null)) {
        rows.pop()
    }

    for (const row of rows) {
        const length = Math.min(row.width, widest)
        count(Math.max(0, length - row.cells.length))
        while (row.cells.length < length) row.cells.push(null)
    }
    return rows.map((row) => row.cells)
}

export function sheetNames(workbookXml: string | undefined): string[] {
    if (!workbookXml) return []
    refuseDoctype(workbookXml, 'workbook.xml')

    const names: string[] = []
    for (const { attributes } of elementsOf(workbookXml, 'sheet')) {
        names.push(unescapeXml(attributeOf(attributes, 'name') ?? ''))
    }
    return names
}

function tagsOf(xml: string, name: string): string[] {
    return xml
        .split(`<${name} `)
        .slice(1)
        .map((rest) => ` ${rest.slice(0, rest.indexOf('>'))}`)
}

function sheetFile(index: number, workbookXml = '', relationshipsXml = ''): string {
    refuseDoctype(relationshipsXml, 'workbook.xml.rels')

    const id = /\s\w+:id="([^"]*)"/.exec(tagsOf(workbookXml, 'sheet')[index] ?? '')?.[1]
    const relationship = tagsOf(relationshipsXml, 'Relationship').find(
        (tag) => id !== undefined && /\sId="([^"]*)"/.exec(tag)?.[1] === id
    )
    const target = /\sTarget="([^"]*)"/.exec(relationship ?? '')?.[1]
    if (target === undefined) return `xl/worksheets/sheet${index + 1}.xml`

    return target.startsWith('/') ? target.slice(1) : `xl/${target}`
}

export async function readXlsx(
    bytes: Uint8Array,
    options: { sheet?: string; maxRows?: number } = {}
): Promise<{ rows: SheetCell['value'][][]; sheets: string[] }> {
    const wanted = (name: string) =>
        name === 'xl/workbook.xml' ||
        name === 'xl/_rels/workbook.xml.rels' ||
        name === 'xl/sharedStrings.xml' ||
        name === 'xl/styles.xml' ||
        /^xl\/worksheets\/[^/]+\.xml$/.test(name)

    const files = await readArchive(bytes, wanted)
    const sheets = sheetNames(files.get('xl/workbook.xml'))
    const strings = readSharedStrings(files.get('xl/sharedStrings.xml'))
    const dateStyles = readDateStyles(files.get('xl/styles.xml'))

    const index = options.sheet ? sheets.indexOf(options.sheet) : 0
    if (index < 0) {
        throw new Error(
            `This workbook has no sheet called "${options.sheet}". It has: ${sheets.join(', ')}.`
        )
    }

    const xml = files.get(
        sheetFile(index, files.get('xl/workbook.xml'), files.get('xl/_rels/workbook.xml.rels'))
    )
    if (!xml) throw new Error('This workbook has no readable worksheet.')

    return {
        rows: readSheet(xml, strings, { dateStyles, maxRows: options.maxRows }),
        sheets
    }
}
