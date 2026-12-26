// The colours and small pieces that the layouts share. See things.js for what each kind can do.

export const WHITE = "#ffffff", YELLOW = "#F3C969", CORAL = "#F0806A", PALE = "#82C9BE", TEAL = "#119C83";
export const IDLE = "#2F3D78", QUIET = "#7F8FC4", GLASS = "#53669F", SOFT = "#A9B8E6", NAVY = "#1A2241";
export const COLOURS = ["#8A5BE6", "#3D7DF0", "#12A67C", "#D9558F", "#C77A1E", "#2A93B8"];

export const label = (id, x, y, text, extra) => ({ id, kind: "label", x, y, z: 0.7, text, ...extra });
export const box = (id, x, y, w, h, text, colour, extra) => ({ id, kind: "box", x, y, z: 0, w, h, d: Math.min(w, h, 1.2), style: "big", text: [text], colour, ink: WHITE, ...extra });
export const plate = (id, x, y, w, colour = IDLE, extra) => ({ id, kind: "box", x, y, z: 0, w, h: 0.3, d: 1.7, text: [], colour, glow: colour === IDLE ? 0.06 : 0.45, ...extra });
export const glass = (id, x, y, w, h, extra) => ({ id, kind: "box", x, y, z: 0, w, h, d: Math.min(w, h, 1.2), style: "none", text: [], colour: GLASS, opacity: 0.26, ...extra });

// "1 value", "2 values".
export const many = (n, thing) => `${n} ${thing}${n === 1 ? "" : "s"}`;
export const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : String(names[0]));
