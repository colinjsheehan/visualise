// Find sections and topics by name or by what they ask for. Names come first.

const plain = (text) => text.toLowerCase().replaceAll("’", "'").replace(/[^a-z0-9*'/ -]/g, " ");

export function find(text, sections, topics) {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const score = (name, more) => {
    const a = plain(name), b = `${a} ${plain(more)}`;
    if (!words.every((w) => b.includes(w))) return 0;
    return a.startsWith(words.join(" ")) ? 3 : words.every((w) => a.includes(w)) ? 2 : 1;
  };
  return [
    ...[...topics.values()].map((t) => [score(t.name, `${t.need} ${t.id}`), t]),
    ...sections.map((s) => [score(`${s.n} ${s.name}`, ""), s]),
  ].filter(([points]) => points).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, item]) => item);
}
