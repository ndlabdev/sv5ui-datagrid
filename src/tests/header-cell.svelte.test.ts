import axe from 'axe-core'
import { createRawSnippet, type Component } from 'svelte'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-svelte'
import {
    columnOps,
    createDataGrid,
    DataGrid,
    filtering,
    sorting,
    type ColumnDef,
    type DataGridProps,
    type GridState,
    type HeaderContext
} from '$lib/index.js'

interface Person {
    id: number
    name: string
    revenue: number
}

const TypedDataGrid = DataGrid as unknown as Component<DataGridProps<Person>>

const people: Person[] = [
    { id: 1, name: 'Ada', revenue: 120 },
    { id: 2, name: 'Linus', revenue: 340 }
]

const getRowId = (person: Person) => String(person.id)

const labelSnippet = createRawSnippet<[HeaderContext<Person>]>((context) => ({
    render: () => `<span data-custom-header>★ ${context().header}</span>`
}))

const iconOnlySnippet = createRawSnippet<[HeaderContext<Person>]>(() => ({
    render: () => '<span data-custom-header aria-hidden="true">◆</span>'
}))

function makeGrid(columns: ColumnDef<Person>[]): GridState<Person> {
    return createDataGrid<Person>({
        columns,
        data: people,
        getRowId,
        features: [sorting(), filtering(), columnOps()]
    })
}

async function mount(columns: ColumnDef<Person>[]) {
    const grid = makeGrid(columns)
    const screen = await render(TypedDataGrid, { grid })
    await expect.element(screen.getByRole('grid')).toBeVisible()
    return { grid, screen }
}

function headerCell(container: Element, index: number): HTMLElement {
    const cell = container.querySelector<HTMLElement>(`[data-dg-cell="-1:${index}"]`)
    if (!cell) throw new Error(`no header cell at ${index}`)
    return cell
}

describe('headerCell snippet', () => {
    it('draws the label while the grid keeps the text one', async () => {
        const { screen } = await mount([
            { id: 'name', header: 'Name', width: 160 },
            { id: 'revenue', header: 'Revenue', headerCell: labelSnippet, width: 160 }
        ])

        const custom = headerCell(screen.container, 1).querySelector('[data-custom-header]')
        expect(custom?.textContent).toBe('★ Revenue')
        expect(headerCell(screen.container, 0).querySelector('[data-custom-header]')).toBeNull()
    })

    it('hands the snippet the resolved header and the column state', async () => {
        let seen: HeaderContext<Person> | undefined
        const capture = createRawSnippet<[HeaderContext<Person>]>((context) => {
            seen = context()
            return { render: () => '<span></span>' }
        })
        await mount([{ id: 'revenue', headerCell: capture, width: 160, align: 'right' }])

        expect(seen?.header).toBe('revenue')
        expect(seen?.column.id).toBe('revenue')
        expect(seen?.column.align).toBe('right')
    })

    it('names the column from `header`, not from what the snippet drew', async () => {
        const { screen } = await mount([
            { id: 'revenue', header: 'Revenue', headerCell: iconOnlySnippet, width: 160 }
        ])

        await expect
            .element(screen.getByRole('columnheader', { name: 'Revenue' }))
            .toBeInTheDocument()
    })

    it('falls back to the column id when a snippet column has no header', async () => {
        const { screen } = await mount([{ id: 'revenue', header: '', headerCell: iconOnlySnippet }])

        expect(headerCell(screen.container, 0).getAttribute('aria-label')).toBe('revenue')
    })

    it('leaves the accessible name to the rendered text without a snippet', async () => {
        const { screen } = await mount([{ id: 'name', header: 'Name', width: 160 }])

        const cell = headerCell(screen.container, 0)
        expect(cell.hasAttribute('aria-label')).toBe(false)
        expect(cell.textContent).toContain('Name')
    })

    it('keeps the sort control around a custom label', async () => {
        const { screen } = await mount([
            { id: 'revenue', header: 'Revenue', sortable: true, headerCell: labelSnippet }
        ])

        const header = screen.getByRole('columnheader', { name: 'Revenue' })
        const button = headerCell(screen.container, 0).querySelector('button')
        expect(button?.querySelector('[data-custom-header]')?.textContent).toBe('★ Revenue')

        button?.click()
        await expect.element(header).toHaveAttribute('aria-sort', 'ascending')
    })

    it('marks the default label for truncation on sortable columns too', async () => {
        const { screen } = await mount([{ id: 'name', header: 'Name', sortable: true, width: 60 }])

        const label = headerCell(screen.container, 0).querySelector('[data-dg-truncate]')
        expect(label?.textContent).toBe('Name')
    })

    it('stays axe-clean with a label a screen reader cannot read', async () => {
        const { screen } = await mount([
            { id: 'name', header: 'Name', sortable: true, width: 160 },
            { id: 'revenue', header: 'Revenue', headerCell: iconOnlySnippet, width: 160 }
        ])

        const results = await axe.run(screen.container, {
            rules: { region: { enabled: false }, 'page-has-heading-one': { enabled: false } }
        })
        expect(
            results.violations.flatMap((violation) =>
                violation.nodes.map((node) => `${violation.id}: ${node.html.slice(0, 160)}`)
            )
        ).toEqual([])
    })

    it("leaves an ungrouped column's placeholder out of the header tree", async () => {
        const grid = createDataGrid<Person>({
            columns: [
                {
                    id: 'g',
                    header: 'Group',
                    children: [{ id: 'name', header: 'Name', width: 140 }]
                },
                { id: 'revenue', header: 'Revenue', width: 140 }
            ],
            data: people,
            getRowId,
            features: [columnOps()]
        })
        const screen = await render(TypedDataGrid, { grid })
        await expect.element(screen.getByRole('grid')).toBeVisible()

        const headers = [...screen.container.querySelectorAll('[role="columnheader"]')].filter(
            (cell) => !cell.hasAttribute('data-dg-cell')
        )
        expect(headers.map((cell) => cell.textContent?.trim())).toEqual(['Group'])
    })

    it('feeds the text header to surfaces a snippet cannot reach', async () => {
        const { grid } = await mount([
            { id: 'revenue', header: 'Revenue', headerCell: iconOnlySnippet, width: 160 }
        ])

        expect(grid.columns.get('revenue')?.header).toBe('Revenue')
    })
})

describe('the filter and menu buttons of a header', () => {
    async function headerOf(align: 'left' | 'right', dir: 'ltr' | 'rtl') {
        const { screen } = await mount([
            { id: 'revenue', header: 'Total', align, sortable: true, filter: 'number', width: 140 },
            { id: 'name', header: 'Name', width: 140 }
        ])
        screen.container.dir = dir
        const cell = headerCell(screen.container, 0)
        const title = cell.querySelector<HTMLElement>('[data-dg-truncate]')!
        const controls = cell.querySelector<HTMLElement>('span[data-dg-noreorder]')!
        return { screen, cell, title, controls }
    }

    function topmostAt(element: HTMLElement): Element | null {
        const { left, top, width, height } = element.getBoundingClientRect()
        return document.elementFromPoint(left + width / 2, top + height / 2)
    }

    it.each([
        ['left', 'ltr'],
        ['left', 'rtl'],
        ['right', 'ltr'],
        ['right', 'rtl']
    ] as const)('leave a title aligned %s in %s in sight', async (align, dir) => {
        const { cell, title, controls } = await headerOf(align, dir)
        const [named, buttons, whole] = [title, controls, cell].map((element) =>
            element.getBoundingClientRect()
        )

        expect(title.contains(topmostAt(title))).toBe(true)
        expect(buttons.right <= named.left || buttons.left >= named.right).toBe(true)
        expect(buttons.left).toBeGreaterThanOrEqual(whole.left)
        expect(buttons.right).toBeLessThanOrEqual(whole.right)
    })

    it('let a click on a right-aligned title sort the column', async () => {
        const { screen, cell } = await headerOf('right', 'ltr')
        await screen.getByText('Total', { exact: true }).click()

        expect(cell.getAttribute('aria-sort')).toBe('ascending')
        expect(document.querySelector('[role="dialog"]')).toBeNull()
    })
})

describe('header column dividers', () => {
    it('draws one per column, and none past the last', async () => {
        const screen = await render(TypedDataGrid, {
            data: people,
            columns: [
                { id: 'name', header: 'Name', width: 200 },
                { id: 'revenue', header: 'Revenue', width: 200 }
            ] satisfies ColumnDef<Person>[],
            getRowId
        })
        await expect.element(screen.getByRole('grid')).toBeVisible()

        const headers = [...screen.container.querySelectorAll('[role="columnheader"]')]
        expect(headers).toHaveLength(2)

        expect(getComputedStyle(headers[0]).borderInlineEndWidth).toBe('1px')
        expect(getComputedStyle(headers[1]).borderInlineEndWidth).toBe('0px')
    })

    it('leaves the body cells alone', async () => {
        const screen = await render(TypedDataGrid, {
            data: people,
            columns: [
                { id: 'name', header: 'Name', width: 200 },
                { id: 'revenue', header: 'Revenue', width: 200 }
            ] satisfies ColumnDef<Person>[],
            getRowId
        })
        await expect.element(screen.getByRole('grid')).toBeVisible()

        const cell = screen.container.querySelector<HTMLElement>('[data-dg-cell="0:0"]')!
        expect(getComputedStyle(cell).borderInlineEndWidth).toBe('0px')
    })
})
