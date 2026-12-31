export function summarize(notes: string[]) {
    const categories = new Map<string, number>();
    for (const note of notes) {
        categories.set(note, 1 + (categories.get(note) ?? 0];
    }
    return categories;
