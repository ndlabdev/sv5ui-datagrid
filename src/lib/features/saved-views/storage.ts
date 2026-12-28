import { readStored, writeStored } from '../../core/utils/index.js'
import type { SavedView, SavedViewStorage } from './saved-views.types.js'

export const DEFAULT_VIEWS_KEY = 'sv5ui-datagrid:views'

function isView(value: unknown): value is SavedView {
    if (typeof value !== 'object' || value === null) return false
    const view = value as Partial<SavedView>
    return (
        typeof view.id === 'string' &&
        typeof view.name === 'string' &&
        typeof view.snapshot === 'object' &&
        view.snapshot !== null
    )
}

export function viewsIn(stored: unknown): SavedView[] | null {
    if (!Array.isArray(stored)) return null
    const views = stored.filter(isView)
    return views.length > 0 ? views : null
}

export const localStorageViews: SavedViewStorage = {
    read(key) {
        return viewsIn(readStored(key))
    },
    write(key, views) {
        writeStored(key, views)
    }
}

export function mergeViews(seeded: SavedView[], stored: SavedView[] | null): SavedView[] {
    if (!stored) return seeded
    const byId = new Map(seeded.map((view) => [view.id, view]))
    for (const view of stored) byId.set(view.id, view)
    return [...byId.values()]
}
