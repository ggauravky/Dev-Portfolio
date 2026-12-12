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
// Keep in step with the headers in src/pages/Projects.jsx and ProjectDetail.jsx.
// Text comes from projectsData.js through src/lib/projects.js, the same helpers
// the pages use.

import { ARCH_ID, ARCH_PATH } from '../src/lib/arch.js'
import {
    CASE_STUDY_COUNT,
    FRONTIS_SIZES,
    FRONTIS_WIDTHS,
    PROJECTS_LEDE,
    RANKED_PROJECTS,
    caseKicker,
    frontisFocus,
    hasRealImage,
    hasUrl,
    projectSummary,
} from '../src/lib/projects.js'
import { BLOG_CONTROLS_FROM, STATIC_HEADS, journeyHead, serviceHead, servicesHead, skillsHead } from '../src/lib/pageHeads.js'
import { journeyData } from '../src/data/journeyData.js'
import { servicesData } from '../src/data/servicesData.js'
import { skillGroups } from '../src/data/skillsData.js'
import { getPublicBlogs, getPublishedBlogArchive } from '../src/data/blogsData.js'
import { siteStatus } from '../src/data/siteStatus.js'
import { RECRUITER_SECTIONS } from '../src/data/recruiterData.js'
import { RECRUITER_CONTACT, RECRUITER_INTRO } from '../src/lib/recruiter.js'
import { variantSrcSet } from '../src/lib/imageVariants.js'
import { rvIconHtml } from '../src/lib/recruiterIcons.js'

const esc = (s) => String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

// src/components/ui/Button.jsx, as rendered for an external link with arrow="external".
const button = (href, label, variant) => (
    `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="btn btn--${variant}">`
    + '<span class="btn__label"><span class="btn__roll">'
    + `<span class="btn__text">${esc(label)}</span>`
    + `<span class="btn__text btn__text--clone" aria-hidden="true">${esc(label)}</span>`
    + '</span><span class="btn__arrow btn__arrow--external" aria-hidden="true">↗</span></span></a>'
)

// src/components/Arch.jsx; `inner` goes in the mask.
const arch = (inner = '') => (
    '<div class="arch">'
    + '<svg class="arch__defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>'
    + `<clipPath id="${ARCH_ID}" clipPathUnits="objectBoundingBox"><path d="${ARCH_PATH}"></path></clipPath></defs></svg>`
    + '<svg class="arch__outline" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
    + `<path d="${ARCH_PATH}" vector-effect="non-scaling-stroke"></path></svg>`
    + `<div class="arch__mask">${inner}</div></div>`
)

// The frontispiece image exactly as LazyImage renders it eagerly in
// ProjectDetail.jsx (same sources, sizes and classes), so it paints before any
// JS (it is the mobile LCP) and React's first commit swaps in identical,
// already-cached markup.
const variantSet = (src, format) => variantSrcSet(src, format, FRONTIS_WIDTHS)
function frontisPicture(project) {
    const src = project.image
    const ext = src.match(/\.(png|jpe?g)$/i)?.[1]?.toLowerCase()
    if (!ext || !src.startsWith('/')) return ''
    return '<picture class="lazy-image-picture-wrapper">'
        + `<source type="image/avif" srcset="${esc(variantSet(src, 'avif'))}" sizes="${FRONTIS_SIZES}">`
        + `<source type="image/webp" srcset="${esc(variantSet(src, 'webp'))}" sizes="${FRONTIS_SIZES}">`
        + `<img src="${esc(src)}" sizes="${FRONTIS_SIZES}" alt=""`
        + ' class="case-frontis__img lazy-image-loaded" loading="eager" fetchpriority="high" decoding="async"'
        + ` width="480" height="600" style="--focus-x: ${esc(frontisFocus(project))}">`
        + '</picture>'
}

function projectsHeader() {
    return '<main class="pj"><header class="pj-head page-wrap page-grid">'
        + '<p class="page-rail pj-head__rail">'
        + `<span>${RANKED_PROJECTS.length} projects</span><span>${CASE_STUDY_COUNT} case studies</span></p>`
        + '<div class="page-main"><h1 class="pj-h1">Projects</h1>'
        + `<p class="pj-lede">${esc(PROJECTS_LEDE)}</p></div></header></main>`
}

function caseHeader(project) {
    const demo = hasUrl(project.demo) ? project.demo : null
    const source = hasUrl(project.github) ? project.github : null
    const actions = demo || source
        ? '<div class="case-actions">'
            + (demo ? button(demo, 'Live demo', 'primary') : '')
            + (source ? button(source, 'Source on GitHub', demo ? 'secondary' : 'primary') : '')
            + '</div>'
        : ''
    const frontis = hasRealImage(project.image)
        ? `<figure class="case-frontis" aria-hidden="true">${arch(frontisPicture(project))}</figure>`
        : ''
    return '<main class="case"><header class="case-head page-wrap page-grid">'
        + '<p class="page-rail case-head__rail">'
        + '<a class="text-link text-link--muted case-back" href="/projects"><span class="text-link__label">← All projects</span></a></p>'
        + '<div class="case-head__main">'
        + `<p class="case-kicker">${esc(caseKicker(project))}</p>`
        + `<h1 class="case-title">${esc(project.title)}</h1>`
        + `<p class="case-lede">${esc(projectSummary(project))}</p>`
        // AskAbout (D-156), drawn before JS so nothing moves when it mounts.
        + '<p class="case-ask"><button type="button" class="ask-about ask-about--inline"><svg class="ask-about__icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg><span class="ask-about__label">Ask about this project</span></button></p>'
        + actions
        + `</div>${frontis}</header></main>`
}

// src/components/page/PageHead.jsx inside the page's <main class="pg">.
function pageHeader(head) {
    return '<main class="pg"><header class="pg-head page-wrap page-grid">'
        + `<p class="page-rail pg-head__rail">${head.rail.map((r) => `<span>${esc(r)}</span>`).join('')}</p>`
        + `<div class="page-main"><h1 class="pg-h1">${esc(head.title)}</h1>`
        + `<p class="pg-lede">${esc(head.lede)}</p></div></header></main>`
}

// src/pages/Blog.jsx: the header and, while there are no filter controls
// (fewer than BLOG_CONTROLS_FROM notes), the archive rows, so the first title
// (the mobile LCP once the controls are gone) paints before any JS.
function blogIndex() {
    const notes = getPublishedBlogArchive()
    const header = pageHeader(STATIC_HEADS['/blog']).replace('<main class="pg">', '<main class="pg blog">')
    if (notes.length >= BLOG_CONTROLS_FROM) return header
    const rows = notes.map((blog) => '<li class="pg-row bl-row"><p class="pg-row__label">'
        + `<time datetime="${esc(blog.publishedDate)}">${esc(blog.date)}</time></p>`
        + '<div class="pg-row__body"><h3 class="pg-row__title">'
        + `<a class="bl-row__link" href="/blog/${esc(blog.slug)}">${esc(blog.title)}</a></h3>`
        + (blog.excerpt ? `<p class="bl-row__excerpt">${esc(blog.excerpt)}</p>` : '')
        + `<p class="pg-row__meta">${esc(blog.category)} · ${esc(blog.readTime)}</p></div></li>`).join('')
    const archive = '<section id="archive" class="pg-section" aria-labelledby="archive-title">'
        + '<div class="page-wrap page-grid"><p class="page-rail" aria-hidden="true">01</p>'
        + '<div class="page-main"><h2 id="archive-title" class="pg-h2">Archive</h2>'
        + `<ol class="pg-rows">${rows}</ol></div></div></section>`
    return header.replace('</main>', `${archive}</main>`)
}

// src/pages/BlogPost.jsx header + cover, for published/preview posts.
function articleHeader(blog) {
    const cover = blog.images?.find((image) => image.id === blog.coverImageId)
    const rail = '<a class="text-link text-link--muted" href="/blog"><span class="text-link__label">← Notes</span></a>'
        + `<span>${esc(blog.category)}</span>`
        + (blog.publishedDate ? `<span>${esc(blog.date)}</span>` : '')
        + (blog.publishedDate && blog.readTime ? `<span>${esc(blog.readTime)}</span>` : '')
        + (blog.status === 'preview' ? '<span>Preview</span>' : '')
    const figure = cover
        ? '<figure class="ar-cover page-wrap">'
            + `<img src="${esc(cover.src)}" alt="${esc(cover.alt)}" class="ar-cover__img" loading="eager" fetchpriority="high" decoding="async">`
            + `<figcaption class="ar-caption"><span>${esc(cover.caption)}</span><span>Source: ${esc(cover.credit)}${cover.usageRights === 'unverified' ? ' · Usage rights unverified' : ''}</span></figcaption>`
            + '</figure>'
        : ''
    return '<main class="pg ar"><article><header class="ar-head page-wrap page-grid">'
        + `<p class="page-rail ar-head__rail">${rail}</p>`
        + `<div class="page-main"><h1 class="ar-title">${esc(blog.title)}</h1>`
        + `<p class="pg-lede">${esc(blog.subtitle || blog.excerpt)}</p>`
        + `<p class="ar-byline">${esc(blog.author)}</p>`
        + (blog.contentType === 'structured' && blog.status === 'published' ? '<p class="ar-ask"><button type="button" class="ask-about ask-about--inline"><svg class="ask-about__icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg><span class="ask-about__label">Ask about this article</span></button></p>' : '')
        + '</div></header>'
        + `${figure}</article></main>`
}

// src/pages/Recruiter.jsx (D-158, V2 D-161): the bar, the section index and
// the introduction, i.e. the whole first viewport, so React swaps in place.
// Mirrors RvLink / .rv-btn markup exactly.
const rvLink = (href, label) => `<a href="${esc(href)}" class="rv-link rv-link--external" target="_blank" rel="noopener noreferrer">`
    + `<span class="rv-link__label">${esc(label)}</span>${rvIconHtml('external', 14, 'rv-icon rv-link__arrow')}`
    + '<span class="sr-only"> (opens in a new tab)</span></a>'

function recruiterShell() {
    const i = RECRUITER_INTRO
    const pad = (n) => String(n).padStart(2, '0')
    const bar = '<div class="rv-bar page-wrap">'
        + `<a class="rv-back" href="/">${rvIconHtml('back', 16, 'rv-icon rv-back__icon')}<span>Back<span class="rv-back__more"> to portfolio</span></span></a>`
        + '<p class="rv-bar__label">Recruiter view</p><div class="rv-bar__tools">'
        + '<button type="button" class="rv-btn rv-btn--secondary rv-btn--tool rv-share" data-state="idle" aria-label="Share profile link">'
        + `<span class="rv-swapicon" aria-hidden="true">${rvIconHtml('share', 16, 'rv-icon rv-swapicon__a')}${rvIconHtml('check', 16, 'rv-icon rv-swapicon__b')}</span>`
        + '<span class="rv-btn__text rv-share__swap"><span class="rv-share__face rv-share__face--idle">Share profile</span>'
        + '<span class="rv-share__face rv-share__face--done" aria-hidden="true">Link copied</span></span></button>'
        + `<button type="button" class="rv-btn rv-btn--secondary rv-btn--tool" aria-label="Print or save as PDF">${rvIconHtml('print')}<span class="rv-btn__text">Print / Save as PDF</span></button>`
        + `<a class="rv-btn rv-btn--primary" href="${esc(siteStatus.resumeUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Resume (PDF, opens in a new tab)">${rvIconHtml('file')}<span>Resume</span></a>`
        + '<span class="sr-only" role="status" aria-live="polite"></span></div></div>'
    const nav = '<nav class="rv-nav" aria-label="Recruiter view sections"><div class="rv-nav__scroll"><div class="rv-nav__track">'
        + '<span class="rv-nav__ind" aria-hidden="true"></span><ol class="rv-nav__list">'
        + RECRUITER_SECTIONS.map((s, n) => `<li><a href="#${s.id}" class="rv-nav__link" data-section="${s.id}"${n === 0 ? ' aria-current="true"' : ''}>`
            + `<span class="rv-nav__no">${pad(n + 1)}</span><span class="rv-nav__label">${esc(s.label)}</span></a></li>`).join('')
        + '</ol></div></div></nav>'
    const fact = (dt, dd, wide) => `<div class="rv-fact${wide ? ' rv-fact--wide' : ''}"><dt>${esc(dt)}</dt>${dd}</div>`
    const status = i.availability
        ? `<p class="rv-status">${i.availability.available ? '<span class="live-dot rv-dot" aria-hidden="true"></span>' : ''}<span>${esc(i.availability.label)}</span></p>`
        : ''
    const intro = '<section id="rv-intro" class="rv-sec rv-intro" aria-labelledby="rv-intro-title"><div class="rv-intro__head">'
        + '<p class="rv-kicker"><span aria-hidden="true">01</span> Introduction</p>'
        + `<h1 id="rv-intro-title" class="rv-name" tabindex="-1">${esc(i.name)}</h1>`
        + `<p class="rv-role">${esc(i.designation)}</p>`
        + status
        + '</div><figure class="rv-portrait">'
        + arch('<picture>'
            + `<source type="image/webp" srcset="${esc(i.portrait.webp)}" sizes="(min-width: 1024px) 232px, (min-width: 768px) 200px, 96px">`
            + `<img src="${esc(i.portrait.src)}" alt="${esc(i.portrait.alt)}" width="640" height="800" decoding="async" fetchpriority="high">`
            + '</picture>')
        + '</figure><div class="rv-intro__body"><dl class="rv-facts">'
        + fact('Current role', `<dd>${esc(i.currentRole)}<span class="rv-fact__sub">${esc(i.currentSince)}</span></dd>`)
        + fact('Education', `<dd>${esc(i.education)}<span class="rv-fact__sub">${esc(i.graduation)}</span></dd>`)
        + fact('Location', `<dd>${esc(i.location)}</dd>`)
        + fact('Looking for', `<dd>${esc(i.roles)}</dd>`)
        + fact('Core stack', `<dd class="rv-fact__stack">${esc(i.coreStack)}</dd>`, true)
        + '</dl><div class="rv-intro__links">'
        + `<a class="rv-btn rv-btn--primary" href="${esc(RECRUITER_CONTACT.resumeUrl)}" target="_blank" rel="noopener noreferrer">${rvIconHtml('file')}<span>View resume</span><span class="sr-only"> (PDF, opens in a new tab)</span></a>`
        + `<a class="rv-btn rv-btn--secondary" href="mailto:${esc(RECRUITER_CONTACT.email)}">${rvIconHtml('mail')}<span>Email</span></a>`
        + rvLink(siteStatus.links.github, 'GitHub')
        + rvLink(siteStatus.links.linkedin, 'LinkedIn')
        + '</div></div></section>'
    return `<main class="rv">${bar}<div class="rv-layout page-wrap">${nav}<div class="rv-body">${intro}</div></div></main>`
}

let SHELLS = null
function allShells() {
    if (SHELLS) return SHELLS
    SHELLS = {
        index: projectsHeader(),
        // /blog?category=… or ?q=…: the page shows its controls and a filtered
        // list, so the shell paints only the header (no unfiltered rows to swap).
        blogHead: pageHeader(STATIC_HEADS['/blog']).replace('<main class="pg">', '<main class="pg blog">'),
        cases: Object.fromEntries(RANKED_PROJECTS.map((p) => [p.slug, caseHeader(p)])),
        pages: Object.fromEntries([
            ...Object.entries(STATIC_HEADS).map(([path, head]) => [path, pageHeader(head)]),
            ['/skills', pageHeader(skillsHead(skillGroups))],
            ['/journey', pageHeader(journeyHead(journeyData))],
            ['/services', pageHeader(servicesHead(servicesData))],
            ...servicesData.map((service) => [service.path, pageHeader(serviceHead(service))]),
            ['/blog', blogIndex()],
            ['/recruiter', recruiterShell()],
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
