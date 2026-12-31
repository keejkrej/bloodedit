// Calculate the total for the visible notes.
function total(notes, factor) {
  const values = notes.map(note => note.value);
  const sum = values.reduce((a, b) => a + b, 0);
  const result = sum * factor;
  return result;
}

const notes = [
  { title: "Shortcuts", value: 12 },
  { title: "New tabs", value: 9 },
];

console.log("Total:", total(notes, 2));
