// The numbers to search and sort.

export const LESSON = [19, 3, 25, 8, 31, 12];
export const LIMIT = 14;

export function shuffle(list, random = Math.random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const spread = (random) => shuffle(Array.from({ length: 99 }, (_, i) => i + 1), random).slice(0, 12);
const ascending = (list) => list.slice().sort((a, b) => a - b);

export const CHOICES = {
  lesson: { name: "Six numbers", make: () => LESSON },
  random: { name: "Random order", make: spread },
  nearly: { name: "Nearly in order", make: (random) => { const d = ascending(spread(random)); [d[2], d[3]] = [d[3], d[2]]; [d[8], d[9]] = [d[9], d[8]]; return d; } },
  ordered: { name: "Already in order", make: (random) => ascending(spread(random)) },
  reversed: { name: "Reverse order", make: (random) => ascending(spread(random)).reverse() },
};

// Reads "19, 3, 25". Throws a message for the student if it can't.
export function parse(text) {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const wrong = parts.find((p) => !/^\d+$/.test(p) || Number(p) > 99 || Number(p) < 1);
  if (wrong) throw new Error(`"${wrong}" is not a whole number from 1 to 99.`);
  if (parts.length < 2 || parts.length > LIMIT) throw new Error(`Enter between 2 and ${LIMIT} numbers.`);
  return parts.map(Number);
}
