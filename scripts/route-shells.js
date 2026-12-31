// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Static route shells (D-057), the D-044 idea for /projects, /projects/:slug
// and, from P5, the page headers in src/lib/pageHeads.js.
// At build (and in dev) this writes the exact first-viewport header markup of
// both pages into index.html, plus a tiny inline script that paints the one for
// the current URL into #root before any JS loads. React's first commit renders
// the same header (boot.jsx waits for the route chunk), so the swap is in place
// with no layout shift, and the LCP no longer waits on the JS bundle.
//
// Keep in step with the headers in src/pages/Projects.tsx and ProjectDetail.jsx.
// Text comes from projectsData.js through src/lib/projects.js, the same helpers
// the pages use.

import {
    CASE_STUDY_COUNT,
    FIGURE_SIZES,
    PROJECTS_LEDE,
    PROJECTS_TITLE,
    RANKED_PROJECTS,
    projectFacts,
    projectKicker,
    hasRealImage,
    hasUrl,
    projectLead,
} from '../src/lib/projects.js'
import { projectDiagrams } from '../src/data/projectDiagrams.ts'
import { STUDY_SLUG } from '../src/data/portfolioStudySlug.ts'
import { SIGN_IN_REQUIRED } from '../src/data/bookingHelp.js'
import { BLOG_CONTROLS_FROM, SERVICES_SUBJECT, STATIC_HEADS, ABOUT_PHOTO, SUPPORT_ACCENT, SUPPORT_NOTE, journeyHead, serviceHead, servicesHead, updatesHead } from '../src/lib/pageHeads.js'
import { emailHref, siteStatus } from '../src/data/siteStatus.js'
import { updates } from '../src/data/updatesData.js'
import { journeyData } from '../src/data/journeyData.js'
import { PRICE_RULE, servicesData } from '../src/data/servicesData.js'
import { getPublicBlogs, getPublishedBlogArchive } from '../src/data/blogsData.js'
import { variantSrcSet } from '../src/lib/imageVariants.js'

const esc = (s) => String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

// src/components/controls/Button.tsx, as rendered.
const icon = (name, paths) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${name ? ` class="${name}"` : ''}>${paths}</svg>`
const ARROW_OUT = '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>'
const MESSAGE = '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>'
const HEART = '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>'
const COPY = '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'
const INFO = '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'
const RSS = '<path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>'
const ARROW_BACK = '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>'
const button = (href, label, kind) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="ds-button ds-button--${kind}">${esc(label)}${icon('ds-arrow-out', ARROW_OUT)}<span class="sr-only"> (opens in a new tab)</span></a>`
const backRow = (href, label) => `<nav aria-label="Back" class="ds-back-row ds-inset"><a href="${href}" class="ds-quiet-link">${icon('ds-arrow-back', ARROW_BACK)}${label}</a></nav>`

// The main screenshot exactly as LazyImage renders it eagerly in
// ProjectDetail.tsx (same sources, sizes and classes), so it paints before any
// JS and React's first commit swaps in identical, already-cached markup.
function coverPicture(project) {
    const src = project.image
    if (projectDiagrams[project.slug] || !hasRealImage(src)) return ''
    return '<figure class="pd-figure"><picture class="lazy-image-picture-wrapper">'
        + `<source type="image/avif" srcset="${esc(variantSrcSet(src, 'avif'))}" sizes="${FIGURE_SIZES}">`
        + `<source type="image/webp" srcset="${esc(variantSrcSet(src, 'webp'))}" sizes="${FIGURE_SIZES}">`
        + `<img src="${esc(src)}" sizes="${FIGURE_SIZES}" alt="Screenshot of ${esc(project.title)}"`
        + ' class="pd-figure__image lazy-image-loaded" loading="eager" fetchpriority="high" decoding="async" width="1600" height="900">'
        + '</picture></figure>'
}

function projectsHeader() {
    return '<main id="content" class="ds-page ds-page--column">'
        + backRow('/', 'Home')
        + '<header class="ds-page-head ds-inset">'
        + `<p class="ds-page-head__count">${RANKED_PROJECTS.length} projects, ${CASE_STUDY_COUNT} case studies</p>`
        + `<h1>${esc(PROJECTS_TITLE)}</h1><p class="ds-page-head__lead">${esc(PROJECTS_LEDE)}</p></header></main>`
}

function caseHeader(project) {
    const demo = hasUrl(project.demo) ? project.demo : null
    const source = hasUrl(project.github) ? project.github : null
    return '<main id="content" class="ds-page ds-page--column">'
        + backRow('/projects', 'All projects')
        + '<header class="ds-page-head pd-head ds-inset">'
        + `<p class="ds-page-head__count">${esc(projectKicker(project))}</p>`
        + `<h1>${esc(project.title)}</h1>`
        + `<p class="ds-page-head__lead">${esc(projectLead(project))}</p>`
        + `<ul class="pd-facts">${projectFacts(project).map((fact) => `<li>${esc(fact)}</li>`).join('')}</ul>`
        + '<div class="pd-actions">'
        + (demo ? button(demo, 'Live demo', 'solid') : '')
        + (source ? button(source, 'Source on GitHub', demo ? 'outline' : 'solid') : '')
        + `<button type="button" class="ds-button ds-button--outline">${icon('', MESSAGE)}Ask about this project</button>`
        + '</div>'
        + (project.slug === STUDY_SLUG ? '' : `<ul class="pd-stack" aria-label="Stack">${project.techStack.map((tool) => `<li>${esc(tool)}</li>`).join('')}</ul>`)
        + `</header>${coverPicture(project)}</main>`
}

// src/components/page/PageHead.jsx inside the page's <main class="pg">.
// src/components/layout/ReadingPage.tsx: the header of a reading page.
const readingHeader = (head, actions = '', back = ['/', 'Home'], photo = null) => '<main id="content" class="ds-page ds-page--column">'
    + backRow(...back)
    + '<header class="ds-page-head ds-inset">'
    + (photo ? `<img class="rd-photo" src="${photo.src}" alt="${esc(photo.alt)}" width="${photo.size}" height="${photo.size}">` : '')
    + `<p class="ds-page-head__count">${esc(head.rail.join(', '))}</p>`
    + `<h1>${esc(head.title)}</h1><p class="ds-page-head__lead">${esc(head.lede)}</p>`
    + (actions ? `<div class="rd-actions">${actions}</div>` : '') + '</header></main>'
const linkButton = (href, label) => `<a href="${esc(href)}" class="ds-button ds-button--solid">${esc(label)}</a>`
const textLink = (href, label) => `<a href="${esc(href)}" class="ds-text-link">${esc(label)}</a>`
// src/components/controls/EmailAction.tsx, with the CopyButton at rest.
const emailAction = (variant, label, subject, { solid = false } = {}) => {
    const part = variant === 'button'
    const control = `<span class="ds-email ds-email--${variant}${solid ? ' ds-email--solid' : ''}"><a href="${esc(emailHref(subject))}" class="${part ? 'ds-email__link' : 'ds-text-link'}">${esc(label)}</a>`
        + `<span class="ds-copy ds-copy--${part ? 'part' : 'quiet'} ds-copy--${part ? 'md' : 'inline'} ds-copy--icon" data-state="idle"><button type="button" class="ds-copy__button" aria-label="Copy email address">`
        + `${icon('ds-copy__icon', COPY)}</button></span></span>`
    return part ? `<div class="ds-email-block">${control}<p class="ds-email__address">${esc(siteStatus.email)}</p></div>` : control
}
const SERVICES_ACTIONS = linkButton('/booknow?service=fullstack-development', 'Book a service')
    + emailAction('button', 'Ask a question', SERVICES_SUBJECT)
    + `<span class="su" style="--accent-base:${SUPPORT_ACCENT}"><a href="/support" class="ds-button ds-button--outline" aria-describedby="support-note">${icon('', HEART)}Support my work</a>`
    // The info button answers only once the script runs; until then it holds its place.
    + `<span class="su__info" aria-hidden="true">${icon('', INFO)}</span><span id="support-note" role="tooltip" class="su__note"><span class="su__card">${esc(SUPPORT_NOTE)}</span></span></span>`
    + `<p class="sv-signin">${esc(SIGN_IN_REQUIRED)}</p>`
const serviceActions = (service) => linkButton(`/booknow?service=${service.slug}`, 'Book this service')
    + emailAction('text', 'Email a question first', `Question about ${service.title}`)
const ABOUT_ACTIONS = button(siteStatus.resumeUrl, 'Resume', 'solid')

// src/pages/Blog.tsx: the header and, while there are no filter controls
// (fewer than BLOG_CONTROLS_FROM notes), the rows, so the first title paints
// before any JS.
const blogHead = (rows = '') => {
    const head = STATIC_HEADS['/blog']
    return '<main id="content" class="ds-page ds-page--column">'
        + backRow('/', 'Home')
        + '<header class="ds-page-head ds-inset">'
        + `<p class="ds-page-head__count">${getPublishedBlogArchive().length} notes</p>`
        + `<h1>${esc(head.title)}</h1><p class="ds-page-head__lead">${esc(head.lede)}</p>`
        + `<p class="bl-rss"><a href="/rss.xml" class="ds-quiet-link">${icon('', RSS)}RSS feed</a></p></header>${rows}</main>`
}

function blogIndex() {
    const notes = getPublishedBlogArchive()
    if (notes.length >= BLOG_CONTROLS_FROM) return blogHead()
    const rows = notes.map((note) => `<li><a class="bl-row ds-inset" href="/blog/${esc(note.slug)}"><span class="bl-row__facts">`
        + `<time datetime="${esc(note.publishedDate)}">${esc(note.date)}</time><span>${esc(note.category)}</span><span>${esc(note.readTime)}</span></span>`
        + `<h2>${esc(note.title)}</h2><p>${esc(note.excerpt)}</p></a></li>`).join('')
    return blogHead(`<section id="archive" class="bl-list" aria-label="All notes"><ol>${rows}</ol></section>`)
}

// src/pages/BlogPost.tsx header, for published/preview posts.
function articleHeader(post) {
    const facts = post.publishedDate ? `<span class="po-byline__facts">${esc([post.date, post.readTime].filter(Boolean).join(', '))}</span>` : ''
    const ask = post.contentType === 'structured' && post.status === 'published'
        ? `<button type="button" class="ds-button ds-button--outline">${icon('', MESSAGE)}Ask about this note</button>` : ''
    return '<main id="content" class="ds-page ds-page--post"><div class="po-grid"><div class="po-side">'
        + backRow('/blog', 'All notes')
        + '</div><article><header class="po-head">'
        + `<p class="ds-page-head__count">${esc(post.category)}${post.status === 'preview' ? ', preview' : ''}</p>`
        + `<h1>${esc(post.title)}</h1><p class="ds-page-head__lead">${esc(post.subtitle || post.excerpt)}</p>`
        + '<div class="po-byline"><img src="/images/profile-168.webp" alt="" width="36" height="36">'
        + `<p><span>${esc(post.author)}</span>${facts}</p>${ask}</div></header></article></div></main>`
}

let SHELLS = null
function allShells() {
    if (SHELLS) return SHELLS
    SHELLS = {
        index: projectsHeader(),
        // /blog?category=… or ?q=…: the page shows its controls and a filtered
        // list, so the shell paints only the header (no unfiltered rows to swap).
        blogHead: blogHead(),
        cases: Object.fromEntries(RANKED_PROJECTS.map((p) => [p.slug, caseHeader(p)])),
        pages: Object.fromEntries([
            ...Object.entries(STATIC_HEADS).map(([path, head]) => [path, path === '/about' ? readingHeader(head, ABOUT_ACTIONS, undefined, ABOUT_PHOTO) : readingHeader(head)]),
            ['/updates', readingHeader(updatesHead(updates))],
            ['/journey', readingHeader(journeyHead(journeyData))],
            ['/services', readingHeader(servicesHead(servicesData, PRICE_RULE), SERVICES_ACTIONS)],
            ...servicesData.map((service) => [service.path, readingHeader(serviceHead(service), serviceActions(service), ['/services', 'Services'])]),
            ['/blog', blogIndex()],
            ...getPublicBlogs().map((blog) => [`/blog/${blog.slug}`, articleHeader(blog)]),
        ]),
    }
    return SHELLS
}

/**
 * The static shell for one route (D-182), as the build bakes it into that
 * route's own document: /projects, /projects/:slug, the static pages and the
 * blog. '' when the route has none (Home has #home-shell instead).
 * On /blog?category=… or ?q=… the pre-paint script in index.html adds
 * html.blog-q, and the inline style there hides the shell's unfiltered archive.
 */
export function routeShellMarkup(pathname) {
    const S = allShells()
    const p = pathname.replace(/\/+$/, '')
    const h = p === '/projects' ? S.index : (p.startsWith('/projects/') ? S.cases[p.slice(10)] : S.pages[p])
    return h ? `<div class="App" id="route-shell"><div style="padding-top:var(--chrome-h)">${h}</div></div>` : ''
}

/** Dev only: one index.html serves every route, so a script picks the shell. */
function shellScript() {
    const shells = allShells()
    // `<` escaped so no string can close the script element.
    const data = JSON.stringify(shells).replace(/</g, '\\u003c')
    return '<script>(function(){'
        + 'var p=location.pathname.replace(/\\/+$/,"");'
        + `var S=${data};`
        + 'var h=p==="/projects"?S.index:(p.indexOf("/projects/")===0?S.cases[p.slice(10)]:S.pages[p]);'
        + 'if(p==="/blog"&&/[?&](category|q)=/.test(location.search))h=S.blogHead;'
        + 'if(!h)return;'
        + 'document.getElementById("root").insertAdjacentHTML("beforeend",'
        + '"<div class=\\"App\\" id=\\"route-shell\\"><div style=\\"padding-top:var(--chrome-h)\\">"+h+"</div></div>")'
        + '})()</script>'
}

// Build: route-heads replaces this with each route's own shell markup.
export const STATIC_SHELL_MARK = '<!-- route-shell-static -->'

export default function routeShells() {
    let build = false
    return {
        name: 'route-shells',
        configResolved(config) { build = config.command === 'build' },
        transformIndexHtml: {
            order: 'pre',
            handler(html) {
                const marker = '<!-- route-shells -->'
                if (!html.includes(marker)) {
                    throw new Error('route-shells: index.html is missing the <!-- route-shells --> marker after #root')
                }
                // D-182: every built route has its own document, so it carries
                // only its own shell as plain HTML. The script with every
                // route's shell (~110 KB) stays a dev-server convenience.
                return html.replace(marker, build ? STATIC_SHELL_MARK : shellScript())
            },
        },
    }
}
