<script lang="ts" generics="TRow">
    import { untrack } from 'svelte'
    import { type GridState, normalizeSnapshot } from '../../core/grid/index.js'
    import { readStored, writeStored } from '../../core/utils/index.js'
    import type { GridSnapshot, PersistStateOptions } from '../../core/types/index.js'

    let { grid, options }: { grid: GridState<TRow>; options: PersistStateOptions } = $props()

    const WRITE_INTERVAL_MS = 200

    const key = untrack(() => options.key)

    untrack(() => {
        try {
            const snapshot = normalizeSnapshot(readStored(key), options.migrate)
            if (snapshot) grid.setState(snapshot)
        } catch {}
    })

    let timer: ReturnType<typeof setTimeout> | null = null
    let pending: GridSnapshot | null = null

    function flush() {
        if (timer !== null) {
            clearTimeout(timer)
            timer = null
        }
        if (pending === null) return
        writeStored(key, pending)
        pending = null
    }

    let mounted = false

    $effect(() => {
        const snapshot = grid.getState()
        if (!mounted) {
            mounted = true
            return
        }
        pending = snapshot
        timer ??= setTimeout(flush, WRITE_INTERVAL_MS)
    })

    $effect(() => flush)
</script>
