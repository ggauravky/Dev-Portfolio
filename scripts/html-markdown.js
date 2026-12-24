// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Turns the site's own prerendered HTML into Markdown for scripts/ai-resources.js.
// It knows the tags our components and posts write, and nothing more: controls,
// icons and decoration are dropped, text and links are kept.

const VOID = new Set(['img', 'br', 'hr', 'input', 'source', 'wbr', 'link', 'meta'])
const SKIP = new Set(['script', 'style', 'svg', 'button', 'form', 'nav', 'noscript', 'input', 'select', 'textarea', 'audio', 'video', 'dialog', 'template'])
const INLINE = new Set(['a', 'span', 'strong', 'b', 'em', 'i', 'code', 'time', 'small', 'abbr', 'cite', 'sup', 'sub', 'br', 'mark', 'kbd', 'wbr', 'img', 'q', 'u'])

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }
export const decode = (text) => text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, name) => {
    if (ENTITIES[name]) return ENTITIES[name]
    if (/^#x/i.test(name)) return String.fromCodePoint(parseInt(name.slice(2), 16))
    if (name[0] === '#') return String.fromCodePoint(Number(name.slice(1)))
    const named = { rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', copy: '©', middot: '·', times: '×', rarr: '→' }[name]
    return named ?? whole
})

/** A small tree: strings and { tag, attrs, children }. */
export function parse(html) {
    const root = { tag: '#root', attrs: {}, children: [] }
    const stack = [root]
    for (const [token] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<\/?[a-zA-Z][^>]*>|[^<]+|</g)) {
        const top = stack.at(-1)
        const tag = token.match(/^<(\/?)([a-zA-Z][\w-]*)/)
        if (!tag) { top.children.push(decode(token)); continue }
        const name = tag[2].toLowerCase()
        if (tag[1]) {
            const open = stack.findLastIndex((node) => node.tag === name)
            if (open > 0) stack.length = open
            continue
        }
        const attrs = Object.fromEntries([...token.matchAll(/\s([\w:-]+)(?:="([^"]*)"|='([^']*)')?/g)].map((m) => [m[1].toLowerCase(), decode(m[2] ?? m[3] ?? '')]))
        const node = { tag: name, attrs, children: [] }
        top.children.push(node)
        if (!VOID.has(name) && !token.endsWith('/>')) stack.push(node)
    }
    return root
}

const hidden = ({ tag, attrs }) => SKIP.has(tag) || attrs['aria-hidden'] === 'true' || /(^|\s)sr-only(\s|$)/.test(attrs.class || '')
// An icon inside a link must not turn the link into a block.
const isInline = (node) => typeof node === 'string' || (SKIP.has(node.tag) && node.tag === 'svg') || (INLINE.has(node.tag) && node.children.every(isInline))

export function toMarkdown(html, { base, skip = () => false } = {}) {
    const href = (target) => { try { return new URL(target, base).href } catch { return target } }
    const gone = (node) => typeof node !== 'string' && (hidden(node) || skip(node))

    const inline = (nodes) => nodes.map((node) => {
        if (typeof node === 'string') return node.replace(/\s+/g, ' ')
        if (gone(node) || (node.tag === 'a' && node.attrs.href?.startsWith('#'))) return ''
        if (node.tag === 'br') return ' '
        if (node.tag === 'img') return node.attrs.alt ? `![${node.attrs.alt}](${href(node.attrs['data-src'] || node.attrs.src)})` : ''
        const text = inline(node.children)
        const bare = text.trim()
        if (!bare) return text
        const wrap = (mark) => text.replace(bare, () => `${mark}${bare}${mark}`)
        if (node.tag === 'strong' || node.tag === 'b') return wrap('**')
        if (node.tag === 'em' || node.tag === 'i') return wrap('*')
        if (node.tag === 'code' || node.tag === 'kbd') return wrap('`')
        if (node.tag === 'a' && node.attrs.href && !node.attrs.href.startsWith('#')) return text.replace(bare, () => `[${bare}](${href(node.attrs.href)})`)
        // Facts sit in neighbouring spans that only CSS sets apart.
        return node.tag === 'span' || node.tag === 'time' ? ` ${text} ` : text
    }).join('')
    const line = (nodes) => inline(nodes).replace(/\s+/g, ' ').replace(/ ([,.;:!?)])/g, '$1').trim()
    const indent = (text, by) => text.split('\n').map((row, i) => (i && row ? by + row : row)).join('\n')

    const blocks = (nodes) => {
        const out = []
        let run = []
        const flush = () => { const text = line(run); if (text) out.push(text); run = [] }
        for (const node of nodes) {
            if (isInline(node)) { run.push(node); continue }
            flush()
            if (!gone(node)) out.push(...block(node))
        }
        flush()
        return out
    }

    const block = (node) => {
        const { tag, attrs, children } = node
        if (/^h[1-6]$/.test(tag)) { const text = line(children); return text ? [`${'#'.repeat(Number(tag[1]))} ${text}`] : [] }
        if (tag === 'p' || tag === 'figcaption' || tag === 'caption' || tag === 'summary') { const text = children.every(isInline) ? line(children) : ''; return text ? [text] : blocks(children) }
        if (tag === 'pre') { const text = (n) => (typeof n === 'string' ? n : n.children.map(text).join('')); return [`\`\`\`\n${text(node).replace(/\n$/, '')}\n\`\`\``] }
        if (tag === 'blockquote' || tag === 'aside') { const inner = blocks(children); return inner.length ? [inner.join('\n\n').split('\n').map((row) => `> ${row}`.trimEnd()).join('\n')] : [] }
        if (tag === 'ul' || tag === 'ol') {
            const items = children.filter((child) => child.tag === 'li' && !gone(child)).map((item) => blocks(item.children)).filter((item) => item.length)
            const rows = items.map((item, i) => {
                const mark = tag === 'ol' ? `${i + 1}. ` : '- '
                // A heading inside a list item reads as its bold first line.
                return mark + indent(item.map((part) => part.replace(/^#+ (.*)$/, '**$1**')).join('\n'), ' '.repeat(mark.length))
            })
            return rows.length ? [rows.join('\n')] : []
        }
        if (tag === 'dl') {
            const rows = []
            const visit = (list) => { for (const child of list) { if (typeof child === 'string' || gone(child)) continue; if (child.tag === 'dt') rows.push([line(child.children), []]); else if (child.tag === 'dd') rows.at(-1)?.[1].push(blocks(child.children).join(' ')); else visit(child.children) } }
            visit(children)
            return rows.length ? [rows.map(([term, detail]) => `- **${term}**: ${detail.join('; ')}`).join('\n')] : []
        }
        if (tag === 'table') {
            const rows = []
            let caption = ''
            const visit = (list) => { for (const child of list) { if (typeof child === 'string') continue; if (child.tag === 'caption') caption = line(child.children); else if (child.tag === 'tr') rows.push(child.children.filter((cell) => cell.tag).map((cell) => line(cell.children).replace(/\|/g, '\\|'))); else visit(child.children) } }
            visit(children)
            if (!rows.length) return []
            const [head, ...body] = rows
            const table = [head, head.map(() => '---'), ...body].map((row) => `| ${row.join(' | ')} |`).join('\n')
            return caption ? [caption, table] : [table]
        }
        if (tag === 'hr') return []
        // A whole row that is one link: its first line carries the address.
        if (tag === 'a' && attrs.href && !attrs.href.startsWith('#')) {
            const [first, ...rest] = blocks(children)
            if (!first) return []
            const [, mark, text] = first.match(/^(#* ?)([\s\S]*)$/)
            return [`${mark}[${text}](${href(attrs.href)})`, ...rest]
        }
        return blocks(children)
    }
    return blocks(parse(html).children).join('\n\n')
}
