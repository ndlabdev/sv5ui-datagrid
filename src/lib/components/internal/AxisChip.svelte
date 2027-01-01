<script lang="ts">
    import { untrack } from 'svelte'
    import { Button, Icon } from 'sv5ui'
    import { datagridVariants } from '../datagrid.variants.js'
    import { getGridTheme } from './theme.js'

    const slots = datagridVariants()

    let {
        grid,
        header,
        first,
        last,
        labels,
        onmove,
        onremove
    }: {
        grid: { ui?: Record<string, unknown> }
        header: string
        first: boolean
        last: boolean
        labels: { earlier: string; later: string; remove: string }
        onmove: (offset: number) => void
        onremove: () => void
    } = $props()

    const theme = getGridTheme(untrack(() => grid))
</script>

<span class="inline-flex items-center gap-0.5">
    {#if !first}
        <Icon
            name="lucide:chevron-right"
            class={slots.groupPanelSeparator({ class: theme('groupPanelSeparator') })}
        />
    {/if}
    <span class={slots.groupPanelChip({ class: theme('groupPanelChip') })}>
        <span class={slots.groupPanelChipLabel({ class: theme('groupPanelChipLabel') })}
            >{header}</span
        >
        <Button
            variant="ghost"
            size="xs"
            icon="lucide:chevron-left"
            aria-label={labels.earlier}
            disabled={first}
            onclick={() => onmove(-1)}
        />
        <Button
            variant="ghost"
            size="xs"
            icon="lucide:chevron-right"
            aria-label={labels.later}
            disabled={last}
            onclick={() => onmove(1)}
        />
        <Button
            variant="ghost"
            size="xs"
            icon="lucide:x"
            aria-label={labels.remove}
            onclick={onremove}
        />
    </span>
</span>
