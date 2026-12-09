// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The Recruiter view's icons (D-158): Lucide shapes (ISC licence), copied as
// data so React (src/components/recruiter/RvIcon.jsx) and the static route
// shell (scripts/route-shells.js) draw byte-identical SVG before and after JS.
// Also the home hero's Recruiter entry and the drawer row.

export const RV_ICONS = {
    back: [['path', { d: 'm12 19-7-7 7-7' }], ['path', { d: 'M19 12H5' }]],
    share: [
        ['circle', { cx: '18', cy: '5', r: '3' }],
        ['circle', { cx: '6', cy: '12', r: '3' }],
        ['circle', { cx: '18', cy: '19', r: '3' }],
        ['line', { x1: '8.59', x2: '15.42', y1: '13.51', y2: '17.49' }],
        ['line', { x1: '15.41', x2: '8.59', y1: '6.51', y2: '10.49' }],
    ],
    print: [
        ['path', { d: 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2' }],
        ['path', { d: 'M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6' }],
        ['rect', { x: '6', y: '14', width: '12', height: '8', rx: '1' }],
    ],
    file: [
        ['path', { d: 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z' }],
        ['path', { d: 'M14 2v5a1 1 0 0 0 1 1h5' }],
        ['path', { d: 'M10 9H8' }],
        ['path', { d: 'M16 13H8' }],
        ['path', { d: 'M16 17H8' }],
    ],
    briefcase: [
        ['path', { d: 'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16' }],
        ['rect', { width: '20', height: '14', x: '2', y: '6', rx: '2' }],
    ],
    // pathLength 1: the confirmation draws the tick in (Recruiter.css .rv-swapicon).
    check: [['path', { d: 'M20 6 9 17l-5-5', pathLength: '1' }]],
    copy: [
        ['rect', { width: '14', height: '14', x: '8', y: '8', rx: '2', ry: '2' }],
        ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }],
    ],
    link: [
        ['path', { d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' }],
        ['path', { d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' }],
    ],
    plus: [['path', { d: 'M5 12h14' }], ['path', { d: 'M12 5v14' }]],
    download: [
        ['path', { d: 'M12 15V3' }],
        ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
        ['path', { d: 'm7 10 5 5 5-5' }],
    ],
    mail: [
        ['path', { d: 'm22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7' }],
        ['rect', { x: '2', y: '4', width: '20', height: '16', rx: '2' }],
    ],
    external: [['path', { d: 'M7 17 17 7' }], ['path', { d: 'M8 7h9v9' }]],
    arrow: [['path', { d: 'M5 12h14' }], ['path', { d: 'm12 5 7 7-7 7' }]],
}

const ATTR = (attrs) => Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('')

/** The SVG as an HTML string, exactly as RvIcon renders it. */
export function rvIconHtml(name, size = 16, className = 'rv-icon') {
    const body = RV_ICONS[name].map(([tag, attrs]) => `<${tag}${ATTR(attrs)}></${tag}>`).join('')
    return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"`
        + ` stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`
}
