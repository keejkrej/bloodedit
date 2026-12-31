# Notes

Collect short notes and group them by their **first tag**. Untagged entries appear in the `Inbox`.

## Quick start

1. Open [the outline](src/outline.ts) and check the sample data.
2. Add a tag to a note, then rebuild the outline.

```ts
const tags = ["ideas", "inbox"];
const groups = outline(notes);
```

> Archived notes stay in the collection but are hidden from the outline.

## Review checklist

- [x] Group related notes together
- [ ] Check the newest entry
- [ ] Share the outline

| Field | Type | Description |
| --- | --- | --- |
| title | string | Short display name |
| tags | string[] | Ordered list of labels |
| updated | number | Last edit time |

[Back to the top](#notes)
