// Theme rules, token contrast and font files for the current redesign (D-202).
//   npm run test:theme

import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { resolveTheme } from '../src/lib/theme.ts'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const html = read('index.html')
const css = read('src/styles/tokens.css')
const inline = html.match(/<script>(\(function\(d,l\)[\s\S]*?)<\/script>/)[1]

/** Runs the real head script against a stand-in page and returns the <html> classes. */
function runHead({ stored = null, systemDark = false, pathname = '/', blocked = false }) {
    const classes = new Set()
    const bar = { content: '#0C0C0C' } // as in index.html
    const classList = {
        add: (name) => classes.add(name),
        toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)),
    }
    vm.runInNewContext(inline, {
        document: { documentElement: { classList, querySelector: () => bar } },
        location: { pathname, search: '' },
        localStorage: { getItem: () => { if (blocked) throw new Error('blocked'); return stored } },
        matchMedia: () => ({ matches: systemDark }),
    })
    return Object.assign(classes, { bar: bar.content })
}

test('the head script and theme.ts choose the same theme', () => {
    for (const stored of [null, 'light', 'dark', 'purple', '']) {
        for (const systemDark of [true, false]) {
            assert.equal(
                runHead({ stored, systemDark }).has('dark'),
                resolveTheme(stored, systemDark) === 'dark',
                `stored=${stored} systemDark=${systemDark}`,
            )
        }
    }
})

test('blocked storage follows the OS', () => {
    assert.equal(runHead({ blocked: true, systemDark: true }).has('dark'), true)
    assert.equal(runHead({ blocked: true, systemDark: false }).has('dark'), false)
})

// --- contrast ---------------------------------------------------------------

const block = (selector) => {
    const start = css.indexOf(`${selector} {`)
    assert.notEqual(start, -1, selector)
    return Object.fromEntries(
        [...css.slice(start, css.indexOf('\n}', start)).matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]),
    )
}
const light = block(':root')
const dark = { ...light, ...block(':root.dark') }

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const luminance = (color) => {
    const [r, g, b] = color.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
}
/** Lays a translucent token such as rgb(0 0 0 / 0.02) over a solid colour. */
const over = (base, value) => {
    const [r, g, b, alpha] = value.match(/[\d.]+/g).map(Number)
    return base.map((v, i) => v * (1 - alpha) + [r, g, b][i] * alpha)
}

for (const [name, theme] of [['light', light], ['dark', dark]]) {
    test(`${name}: every text colour reaches 4.5:1 where it is used`, () => {
        for (const ground of ['bg', 'panel']) {
            const base = rgb(theme[ground])
            const surfaces = { rest: base, row: over(base, theme['hover-row']), hover: over(base, theme.hover) }
            for (const token of ['ink', 'strong', 'text', 'muted', 'meta', 'faint']) {
                for (const [state, surface] of Object.entries(surfaces)) {
                    const ratio = contrast(rgb(theme[token]), surface)
                    assert.ok(ratio >= 4.5, `--${token} on --${ground} (${state}) is ${ratio.toFixed(2)}`)
                }
            }
            const selected = contrast(rgb(theme.muted), over(base, theme.selected))
            assert.ok(selected >= 4.5, `--muted on a selected row is ${selected.toFixed(2)}`)
        }
        assert.ok(contrast(rgb(theme['on-ink']), rgb(theme.ink)) >= 4.5, 'filled button')
    })
}

// --- fonts ------------------------------------------------------------------

test('fonts are present, licensed and within budget', () => {
    const size = (name) => statSync(new URL(`../public/fonts/${name}`, import.meta.url)).size
    const upright = ['newsreader-var.woff2', 'inter-var.woff2', 'jetbrains-mono-var.woff2']
    const fontCss = read('src/styles/fonts.css')
    for (const file of [...upright, 'newsreader-italic-var.woff2']) assert.ok(fontCss.includes(`/fonts/${file}`), file)
    for (const licence of ['newsreader', 'inter', 'jetbrainsmono']) {
        assert.ok(existsSync(new URL(`../public/fonts/OFL-${licence}.txt`, import.meta.url)), licence)
    }
    assert.ok(upright.reduce((sum, file) => sum + size(file), 0) < 150_000)
})

test('the ground painted before the CSS loads matches the tokens', () => {
    assert.ok(html.includes(`<style>body{background-color:${light.bg};color:${light.text}}`))
    assert.ok(html.includes(`.dark body{background-color:${dark.bg};color:${dark.text}}`))
})

// `text-x` sets a size or a colour, so one name for both silently breaks one of them.
test('no Tailwind text size shares its name with a colour', async () => {
    const { default: config } = await import('../tailwind.config.js')
    const { colors, fontSize } = config.theme.extend
    const names = Object.entries(colors).flatMap(([group, value]) =>
        typeof value === 'object' ? [group, ...Object.keys(value).map((key) => `${group}-${key}`)] : [group])
    assert.deepEqual(Object.keys(fontSize).filter((size) => names.includes(size)), [])
})

test('the browser bar has the page colour from the first moment', () => {
    assert.equal(runHead({ stored: 'light', systemDark: true }).bar, '#FBFAF9')
    assert.equal(runHead({ stored: 'dark' }).bar, '#0C0C0C')
})
