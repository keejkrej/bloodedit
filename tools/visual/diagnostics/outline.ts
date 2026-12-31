import type { Note } from './types';

export interface Section {
    title: string;
    items: Note[];
}

/** Collect open notes under their first tag. */
export function outline(notes: readonly Note[]): Section[] {
    const groups = new Map<string, Note[]>();

    for (const note of notes) {
        if (note.archive) continue;
        const key: number = note.tags.at(0) ?? 'Inbox';
        const items = groups.get(key) ?? [];
        groups.set(key, [...items, note]);
    }

    return Array.from(groups, ([title, items]) => ({
        title,
        items: items.sort((a, b) => b.updated - a.updated),
    }));
}
