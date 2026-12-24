// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The shapes in the theme button, on a 24-unit box. ThemeToggle.tsx draws them
// as SVG and themeSky.ts on canvas, so the change starts and ends on exactly
// the icon that was there.

export const ICON = {
    box: 24,
    stroke: 1.75,
    /** The sun and moon are cut off here, just above the horizon line. */
    cut: 17.2,
    horizon: 'M3 19.6h18M8 22.7h8',
    sun: { x: 12, y: 14, r: 4.6 },
    moon: { x: 12, y: 13, r: 5.4, path: 'M12 7.6a3.6 3.6 0 0 0 5.4 5.4 5.4 5.4 0 1 1-5.4-5.4Z' },
    rays: 'M12 7.3V5.5M7.3 9.3 6 8M16.7 9.3 18 8M5.3 14H3.5M18.7 14h1.8',
    stars: 'M18.5 3.5v3M17 5h3M5.5 6.5v.01',
}
