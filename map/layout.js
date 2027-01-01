// Where everything goes on the map. No graphics here: 1 unit is about the width of a pillar.

export const PILLAR = { w: 1.46, d: 1.85 }, PLATE = { w: 7.1, d: 8.8 };
const ROOM = { w: PLATE.w - 0.2, d: PLATE.d - 2 }; // for the pillars: the name has the front of the plate
// The least and most space between pillars. There is more from front to back, where one can hide another.
const GAP = { x: [0.3, 0.55], z: [0.6, 1.1] };
const PITCH = { x: 7.9, z: 10.8 }, BETWEEN = 2; // BETWEEN parts one paper from the next

// The more often a topic has been asked, the taller its pillar. A square root keeps the tallest in reach.
export const height = (asked, most) => 0.22 + 1.3 * Math.sqrt(asked / most);

// Sections stand with the others on their paper: Paper 1 at the back, then Paper 2, then Paper 3, with
// 19 and 20, which are on Papers 3 and 4, beside it.
const ROWS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 19], [16, 17, 18, 20]];
function place(n) {
  const row = ROWS.findIndex((r) => r.includes(n)), column = ROWS[row].indexOf(n);
  return { x: (column - 1.5) * PITCH.x + (n > 18 ? BETWEEN : 0), z: (row - 2) * PITCH.z + (row > 2) * BETWEEN + (row > 1) * BETWEEN };
}

// One group for each paper, or pair of papers, with the sections in it.
export const byPaper = (sections) => [...new Set(sections.map((s) => s.papers.join(" and ")))].map((papers) => ({
  name: `Paper${papers.length > 1 ? "s" : ""} ${papers}`, sections: sections.filter((s) => s.papers.join(" and ") === papers),
}));

// asked(id) says how many times a topic has been asked.
export const most = (sections, asked) => Math.max(...sections.flatMap((s) => s.parts.flatMap((p) => p.topics)).map(asked));
export function layout(sections, asked) {
  const top = most(sections, asked);
  return sections.map(({ n, name, parts }) => {
    const at = place(n), topics = parts.flatMap((p) => p.topics);
    const tall = [...topics].sort((a, b) => asked(b) - asked(a)); // tallest at the back, so none is hidden
    // Sections with fewer topics have bigger pillars, so that they fill their plate.
    const across = topics.length <= 2 ? topics.length : topics.length <= 6 ? 3 : 4, deep = Math.ceil(topics.length / across);
    const size = Math.min(1.3, (ROOM.w / across - GAP.x[0]) / PILLAR.w, (ROOM.d / deep - GAP.z[0]) / PILLAR.d);
    const step = { x: Math.min(ROOM.w / across, PILLAR.w * size + GAP.x[1]), z: Math.min(ROOM.d / deep, PILLAR.d * size + GAP.z[1]) };
    return {
      n, name, ...at,
      pillars: tall.map((id, i) => {
        const row = Math.floor(i / across), inRow = Math.min(across, tall.length - row * across);
        return { id, size, h: height(asked(id), top), x: at.x + ((i % across) - (inRow - 1) / 2) * step.x, z: at.z - 0.9 + (row - (deep - 1) / 2) * step.z };
      }),
    };
  });
}

// The box the camera should show: [left, right, back, front].
export const around = (things, edge) => [
  Math.min(...things.map((t) => t.x)) - edge.w / 2, Math.max(...things.map((t) => t.x)) + edge.w / 2,
  Math.min(...things.map((t) => t.z)) - edge.d / 2, Math.max(...things.map((t) => t.z)) + edge.d / 2,
];
