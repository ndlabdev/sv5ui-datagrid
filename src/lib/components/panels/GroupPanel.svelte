<script lang="ts" generics="TRow">
    import { untrack } from 'svelte'
    import { Button, DropdownMenu } from 'sv5ui'
    import { getGrouping } from '../../features/grouping/grouping.svelte.js'
    import { datagridVariants } from '../datagrid.variants.js'
    import type { GridState } from '$lib/index.js'
    import AxisChip from '../internal/AxisChip.svelte'
    import { getGridContext } from '../internal/context.js'
    import { getGridTheme } from '../internal/theme.js'

    const slots = datagridVariants()

    let {
        grid: gridProp,
        placeholder,
        class: className
    }: {
        grid?: GridState<TRow>
        placeholder?: string
        class?: string
    } = $props()

    const grid = untrack(() => gridProp) ?? getGridContext<TRow>()
    const theme = getGridTheme(grid)

    const grouping = $derived(getGrouping(grid))
    const t = $derived(grid.labels)

    const chips = $derived(
        (grouping?.by ?? []).map((columnId) => ({
            id: columnId,
            header: grid.columns.get(columnId)?.header ?? columnId
        }))
    )

    const addItems = $derived(
        (grouping?.groupableColumns() ?? []).map((column) => ({
            label: column.header,
            onSelect: () => grouping?.groupBy(column.id)
        }))
    )
</script>

{#if grouping}
    <div data-dg-group-panel class={slots.groupPanel({ class: [theme('groupPanel'), className] })}>
        <span class={slots.groupPanelLabel({ class: theme('groupPanelLabel') })}>{t.groupBy}</span>

        {#each chips as chip, index (chip.id)}
            <AxisChip
                {grid}
                header={chip.header}
                first={index === 0}
                last={index === chips.length - 1}
                labels={{
                    earlier: t.moveGroupEarlier(chip.header),
                    later: t.moveGroupLater(chip.header),
                    remove: t.removeGroup(chip.header)
                }}
                onmove={(offset) => grouping.moveGroup(chip.id, offset)}
                onremove={() => grouping.ungroup(chip.id)}
            />
        {/each}

        {#if chips.length === 0}
            <span class={slots.groupPanelEmpty({ class: theme('groupPanelEmpty') })}>
                {placeholder ?? t.groupPanelEmpty}
            </span>
        {/if}

        <div class="grow"></div>

        {#if addItems.length > 0}
            <DropdownMenu items={addItems}>
                {#snippet children({ props })}
                    <Button
                        {...props}
                        variant="outline"
                        size="xs"
                        icon="lucide:plus"
                        label={t.addGroup}
                    />
                {/snippet}
            </DropdownMenu>
        {/if}

        {#if chips.length > 0}
            <Button
                variant="ghost"
                size="xs"
                label={t.clearGroups}
                onclick={() => grouping.clearGrouping()}
            />
        {/if}
    </div>
{/if}
