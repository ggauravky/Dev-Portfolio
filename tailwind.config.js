/** @type {import('tailwindcss').Config} */

// The `ds-` names (and `fs-` for text sizes) read src/styles/tokens.css (docs/redesign/01).
const ds = (name) => `var(--${name})`;

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ds: Object.fromEntries(
          ["bg", "panel", "plate", "ink", "strong", "text", "muted", "meta", "faint", "on-ink", "line",
            "control", "underline", "hover-row", "hover", "selected", "accent"].map((n) => [n, ds(n)]),
        ),
      },
      fontFamily: {
        serif: ["var(--font-serif)"],
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      fontSize: {
        "fs-title": [ds("fs-title"), { lineHeight: ds("lh-title"), letterSpacing: ds("track-title") }],
        "fs-lead": [ds("fs-lead"), { lineHeight: "1.375" }],
        "fs-body": [ds("fs-body"), { lineHeight: ds("lh-body") }],
        "fs-row": [ds("fs-row"), { lineHeight: "1.5" }],
        "fs-desc": [ds("fs-desc"), { lineHeight: ds("lh-body") }],
        "fs-label": [ds("fs-label"), { lineHeight: "1.43" }],
        "fs-meta": [ds("fs-meta"), { lineHeight: "1.34" }],
        "fs-fact": [ds("fs-fact"), { lineHeight: "1.5" }],
        "fs-post": [ds("fs-post"), { lineHeight: ds("lh-post") }],
      },
      borderRadius: {
        "ds-control": ds("r-control"),
        "ds-row": ds("r-row"),
        "ds-card": ds("r-card"),
        "ds-dialog": ds("r-dialog"),
      },
      maxWidth: { "ds-column": ds("column"), "ds-post": ds("column-post"), "ds-measure": ds("measure") },
      boxShadow: {
        dialog: "var(--shadow-dialog)",
      },
    },
  },
  plugins: [],
};
