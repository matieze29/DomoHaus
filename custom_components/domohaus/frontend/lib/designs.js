// Named looks use the existing responsive layouts and colour engine without replacing tiles.
export const DESIGN_PRESETS = [
  { id: "nordic", theme: "light", layout: "grid", tileSize: "m", background: "slate", cardColor: "snow", accent: "teal", corners: "soft", glass: false, litStyle: null },
  { id: "cinema", theme: "dark", layout: "sidebar", tileSize: "l", background: "black", cardColor: "charcoal", accent: "violet", corners: "round", glass: true, litStyle: "glow" },
  { id: "nature", theme: "light", layout: "grid", tileSize: "m", background: "forest", cardColor: "sage", accent: "green", corners: "round", glass: false, litStyle: null },
  { id: "aurora", theme: "dark", layout: "sidebar", tileSize: "m", background: "aurora", cardColor: "petrol", accent: "cyan", corners: "soft", glass: true, litStyle: "glow" },
  { id: "industrial", theme: "dark", layout: "list", tileSize: "s", background: "graphite", cardColor: "bronze", accent: "amber", corners: "square", glass: false, litStyle: null },
  { id: "sunset", theme: "light", layout: "grid", tileSize: "l", background: "ember", cardColor: "peach", accent: "coral", corners: "round", glass: true, litStyle: null },
];
export function presetLook(current, preset) {
  const { id, theme, layout, tileSize, ...look } = preset;
  const next = { ...current, ...look };
  delete next.bgImage; // leave the uploaded image itself intact
  return next;
}
