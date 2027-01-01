// Where everything goes on the map. No graphics here: 1 unit is about the width of a pillar.

export const PILLAR = { w: 1.46, d: 1.85 }, PLATE = { w: 7.1, d: 8.1 };
const GAP = { x: 1.66, z: 2.04 };
const PITCH = { x: 7.9, z: 10.2 }, BETWEEN = 1.6; // BETWEEN parts AS (left) from A Level (right)

// The more often a topic has been asked, the taller its pillar. A square root keeps the tallest in reach.
export const height = (asked, most) => 0.22 + 1.3 * Math.sqrt(asked / most);

// AS sections fill three columns on the left and A Level sections two on the right, in syllabus order.
function place(n) {
  const as = n <= 12, i = as ? n - 1 : n - 13, across = as ? 3 : 2;
  const column = (i % across) + (as ? 0 : 3), row = Math.floor(i / across);
  return { x: (column - 2) * PITCH.x + (as ? -BETWEEN / 2 : BETWEEN / 2), z: (row - 1.5) * PITCH.z };
}

// asked(id) says how many times a topic has been asked.
export function layout(sections, asked) {
  const most = Math.max(...sections.flatMap((s) => s.parts.flatMap((p) => p.topics)).map(asked));
  return sections.map(({ n, name, parts }) => {
    const at = place(n), topics = parts.flatMap((p) => p.topics);
    const tall = [...topics].sort((a, b) => asked(b) - asked(a)); // tallest at the back, so none is hidden
    // Sections with fewer topics have bigger pillars, so that they fill their plate.
    const across = topics.length <= 2 ? topics.length : topics.length <= 6 ? 3 : 4, deep = Math.ceil(topics.length / across);
    const size = Math.min(1.3, (PLATE.w - 0.3) / (across * GAP.x), (PLATE.d - 1.95) / (deep * GAP.z));
    return {
      n, name, ...at,
      pillars: tall.map((id, i) => {
        const row = Math.floor(i / across), inRow = Math.min(across, tall.length - row * across);
        return { id, size, h: height(asked(id), most), x: at.x + ((i % across) - (inRow - 1) / 2) * GAP.x * size, z: at.z - 0.86 + (row - (deep - 1) / 2) * GAP.z * size };
      }),
    };
  });
}

// The box the camera should show: [left, right, back, front].
export const around = (things, edge) => [
  Math.min(...things.map((t) => t.x)) - edge.w / 2, Math.max(...things.map((t) => t.x)) + edge.w / 2,
  Math.min(...things.map((t) => t.z)) - edge.d / 2, Math.max(...things.map((t) => t.z)) + edge.d / 2,
];
