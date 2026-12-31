// Files are created in a copy of the notes project on the private test desktop.
// Use the same input in Bloodedit and VS Code to compare syntax and decorations.
import fs from 'node:fs';
import path from 'node:path';

const samples = {
  python: ['report.py', String.raw`"""Summarize notes in a folder."""
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

DEFAULT_LIMIT = 12

@dataclass(frozen=True)
class Report:
    title: str
    entries: list[str]

    def render(self, limit: int = DEFAULT_LIMIT) -> str:
        # Keep the header when the report is empty.
        body = "\n".join(self.entries[:limit])
        return f"{self.title.upper()}\n{body}"


def labels(root: Path) -> Iterable[str]:
    for file in sorted(root.glob("*.md")):
        if not file.name.startswith("_"):
            yield file.stem


if __name__ == "__main__":
    report = Report("Recent", list(labels(Path.cwd())))
    print(report.render())
`],
  json: ['preferences.jsonc',`{
    // Initial workspace settings
    "appearance": {
        "title": "Notes",
        "preview": true,
        "color": "#5c68e9",
        "zoom": 1.25
    },
    "sections": [
        {
            "id": 13,
            "name": "Inbox",
            "visible": false
        },
        {
            "id": 24,
            "name": "Drafts",
            "visible": true
        }
    ],
    "selection": null,
    "words": ["notes", "ideas", "tasks"]
}
`],
  css: ['outline.css',`/* Reading pane */
:root {
    --accent: #4077e8;
    --ink: rgb(36, 44, 58);
}

.note-list > li.active {
    display: grid;
    grid-template-columns: 2rem auto;
    padding: 8px 12px;
    color: var(--ink);
    background-color: #edf4ff;
    border-left: 2px solid var(--accent);
    transition: opacity 150ms ease-in;
}

#list a:hover::after {
    content: "Read";
    font-weight: bold;
    opacity: 0.8;
}

@media (max-width: 720px) {
    .note-list { display: block; }
}
`],
  html: ['landing.html',`<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Notes overview</title>
    <link rel="stylesheet" href="outline.css">
</head>
<body>
    <!-- Show starred notes first. -->
    <main id="list" class="note-list">
        <h1>Reading &amp; writing</h1>
        <ol>
            <li class="active">
                <a href="./index.html">Today</a>
            </li>
        </ol>
        <button type="button" disabled>Save</button>
    </main>
    <script>
        const list = document.querySelector("#list");
        list.dataset.ready = "true";
    </script>
</body>
</html>
`],
  go: ['notes.go',`// Package notes indexes Markdown documents.
package notes

import (
    "fmt"
    "strings"
)

type Note struct {
    Title string
    Tags  []string
}

const Limit = 16

func (n Note) Label() string {
    return fmt.Sprintf("%s (%d)", n.Title, len(n.Tags))
}

func Filter(items []Note, query string) []Note {
    found := make([]Note, 0, Limit)
    for _, item := range items {
        if strings.Contains(item.Title, query) {
            found = append(found, item)
        }
    }
    return found
}
`],
  rust: ['notes.rs',`use std::collections::BTreeMap;

const LIMIT: usize = 16;

#[derive(Clone, Debug)]
pub struct Note {
    pub title: String,
    tags: Vec<String>,
}

impl Note {
    pub fn new(title: &str) -> Self {
        Self { title: title.into(), tags: Vec::new() }
    }
}

/// Count uses of each tag.
pub fn counts(notes: &[Note]) -> BTreeMap<String, usize> {
    let mut result = BTreeMap::new();
    for note in notes.iter().take(LIMIT) {
        for tag in &note.tags {
            *result.entry(tag.clone()).or_default() += 1;
        }
    }
    result
}
`],
  yaml: ['project.yaml',`# Local publishing rules
name: Notes
version: 2
enabled: true
source:
  folders:
    - drafts
    - published
  include: "**/*.md"
  exclude: "private/**"

groups:
  - label: New
    visible: false
    color: '#4077e8'
  - label: Pinned
    visible: true
    rank: 1.25

description: |
  A short summary.
  Render notes as a list.
`],
  sql: ['query.sql',`-- Most frequently used labels
WITH recent AS (
    SELECT n.id, n.title, n.created_at
    FROM notes AS n
    WHERE n.archived = 0
      AND n.created_at >= '2026-01-01'
)
SELECT t.label,
       COUNT(*) AS uses,
       MAX(r.created_at) AS latest
FROM recent AS r
INNER JOIN note_tags AS nt ON nt.note_id = r.id
INNER JOIN tags AS t ON t.id = nt.tag_id
GROUP BY t.label
HAVING COUNT(*) > 2
ORDER BY uses DESC, t.label ASC
LIMIT 20;
`],
  cpp: ['index.cpp',`#include <algorithm>
#include <string>
#include <vector>

namespace notes {

struct Note {
    std::string title;
    bool pinned = false;
};

// Keep pinned items at the top.
void sort(std::vector<Note>& items) {
    std::stable_sort(items.begin(), items.end(),
        [](const Note& left, const Note& right) {
            if (left.pinned != right.pinned) {
                return left.pinned;
            }
            return left.title < right.title;
        });
}

} // namespace notes
`],
  java: ['Notebook.java',`package notes;

import java.util.ArrayList;
import java.util.List;

public final class Notebook {
    private final List<String> titles = new ArrayList<>();
    private static final int LIMIT = 32;

    public void add(String title) {
        if (!title.isBlank() && titles.size() < LIMIT) {
            titles.add(title.trim());
        }
    }

    @Override
    public String toString() {
        // Preserve the insertion order.
        return String.join(", ", titles);
    }
}
`],
  csharp: ['Notebook.cs',`using System;
using System.Collections.Generic;

namespace Notes;

public sealed class Notebook
{
    private readonly List<string> titles = new();
    public int Count => titles.Count;

    public void Add(string title)
    {
        if (!string.IsNullOrEmpty(title))
        {
            titles.Add(title.Trim());
        }
    }

    public override string ToString()
    {
        return $"Notes ({Count})";
    }
}
`],
  shell: ['export.sh',String.raw`#!/usr/bin/env bash
# Export Markdown from the requested folder.
set -euo pipefail

output="summary.txt"
limit=12

publish() {
    local folder="$1"
    if [[ ! -d "$folder" ]]; then
        printf 'Missing folder: %s\n' "$folder" >&2
        return 1
    fi

    for file in "$folder"/*.md; do
        [[ -f "$file" ]] || continue
        head -n "$limit" "$file" >> "$output"
    done
}

publish "./notes"
`],
  tsx: ['Card.tsx',`import type { Note } from '../src/types';

type Props = {
    note: Note;
    onSelect: (title: string) => void;
};

export function Card({ note, onSelect }: Props) {
    const active = !note.archived;
    return (
        <article className={active ? "current" : "archived"}>
            <h2>{note.title}</h2>
            <ul>
                {note.tags.map(tag => (
                    <li key={tag}>{tag}</li>
                ))}
            </ul>
            <button onClick={() => onSelect(note.title)}>
                Open
            </button>
        </article>
    );
}
`],
};
export function languages(folder) {
  const cases = {};
  const root = path.join(folder, 'test');
  fs.mkdirSync(root, {recursive:true});
  for (const [language, [name, text]] of Object.entries(samples)) {
    const file = path.join(root, name);
    fs.writeFileSync(file, text, {flag:'wx'});
    cases['language-'+language] = [file];
  }
  return cases;
}
