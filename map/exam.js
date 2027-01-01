// What the exam questions add up to: how many, for how many marks, and on which papers.

import { questions, marks } from "./questions.js";
import { read, watch, practise, answerOnline } from "./links.js";

export const COVERS = { papers: 130, from: "June 2021", to: "June 2026", sessions: "June and November" };
export const PAPERS = [1, 2, 3, 4];

// Questions on a topic, from every paper or from one of them.
export const asked = (id, paper = null) => (questions[id] ?? []).filter((q) => !paper || q.includes(`(${paper}`));
// Marks for some questions. We don't have marks for a few papers, so known says how many we could add up.
export function total(list) {
  const known = list.filter((q) => marks[q]);
  return { marks: known.reduce((sum, q) => sum + marks[q], 0), known: known.length };
}
export const online = (list) => list.filter(answerOnline);
export const marksFor = (q) => marks[q] ?? null;

// Is there anything to open for this topic?
export const ready = (id) => Boolean(read[id] || watch[id] || practise[id] || online(asked(id)).length);
// A section belongs on a paper if the paper examines it, or has asked about one of its topics.
export const on = (section, paper) => !paper || section.papers.includes(paper) || section.parts.some((p) => p.topics.some((id) => asked(id, paper).length));
