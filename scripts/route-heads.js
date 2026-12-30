// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Prerendered <head> per route. The SPA ships one index.html, so without this
// every URL (/about, /projects/x, /blog/y …) served Home's title, description
// and canonical to crawlers that do not run JS (most AI crawlers), and to
// Google before rendering. Values come from src/lib/seo.js, the same module
// useSEO reads on the client, so the two never disagree.
//
// - transformIndexHtml fills the <!-- seo-head --> marker with Home's head.
// - closeBundle writes dist/<route>/index.html for every route in
//   allRouteSeo(): same document, that route's head, a route-specific
//   <noscript> fallback, and no Home hero shell (so one h1 per route).
// vercel.json rewrites each route to its own file; an unknown slug has no file
// and gets the real 404.

import fs from 'node:fs'
import path from 'node:path'
import { projectDiagrams } from '../src/data/projectDiagrams.ts'
import {
    AUTHOR_BIO,
    DEFAULT_OG,
    NAME,
    SITE_NAME,
    TWITTER_HANDLE,
    absoluteUrl,
    buildJsonLd,
    isPublicRepo,
    markdownUrl,
    robotsContent,
    staticSeo,
} from '../src/lib/seo.js'
import { allRouteSeo } from '../src/lib/seoRoutes.js'
import { markdownFiles, pageTexts } from './ai-resources.js'
import { runModule } from './build-server.js'
import { STATIC_SHELL_MARK, routeShellMarkup } from './route-shells.js'
import { variantWidths } from '../src/lib/imageVariants.js'
import { FIGURE_SIZES, RANKED_PROJECTS, hasRealImage, hasUrl, projectSummary } from '../src/lib/projects.js'
import { projectsData } from '../src/data/projectsData.js'
import { getBlogBySlug, getPublishedBlogs } from '../src/data/blogsData.js'
import { servicesData } from '../src/data/servicesData.js'
import { journeyData } from '../src/data/journeyData.js'
import { BUILDS, EDUCATION, METHOD, NOW } from '../src/data/aboutData.js'
import { NOTE_PROJECTS } from '../src/lib/related.js'

const MARKER = '<!-- seo-head -->'
const START = '<!--seo:start-->'
const END = '<!--seo:end-->'

const esc = (s) => String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const meta = (attr, key, content) => (content == null || content === ''
    ? ''
    : `    <meta ${attr}="${key}" content="${esc(content)}" />\n`)

// Same origin as the dns-prefetch in index.html; keep the route list in step
// with BackendWarmup in src/App.jsx.
const API_ORIGIN = 'https://dev-portfolio-ojfs.onrender.com'
const BACKEND_ROUTE = /^\/(contact|booknow|support|payment-success|my-activity|blog(\/[^/]+)?)\/?$/ // blog posts load support-status

let PUBLIC_DIR = path.resolve('public') // set from Vite's publicDir in configResolved

// LCP: a project page's main screenshot is rendered by React, so the browser
// would only find it after the JS runs. Preload the AVIF candidates LazyImage
// will pick; the route shell paints it. A page with a diagram has no such image.

function coverPreload(routePath) {
    const slug = routePath.match(/^\/projects\/([^/]+)$/)?.[1]
    const project = slug && projectsData.find((p) => p.slug === slug)
    if (!project || projectDiagrams[slug] || !hasRealImage(project.image)) return ''
    const base = project.image.match(/^(\/.*)\.(png|jpe?g)$/i)?.[1]
    if (!base) return ''
    const widths = variantWidths(project.image)
    const files = widths.map((w) => `${base}-${w}.avif`)
    if (!files.length || !files.every((f) => fs.existsSync(path.join(PUBLIC_DIR, f)))) return ''
    const srcset = files.map((f, i) => `${f} ${widths[i]}w`).join(', ')
    return `    <link rel="preload" as="image" type="image/avif" imagesrcset="${esc(srcset)}" imagesizes="${FIGURE_SIZES}" fetchpriority="high" />
`
}

/** The head block for one route, wrapped in markers so the build can swap it. */
export function renderHead(seo) {
    const url = absoluteUrl(seo.path)
    const image = seo.ogImage || DEFAULT_OG
    const isArticle = seo.type === 'article'
    // Link previews read og:/twitter: only, so they may carry their own copy (D-186).
    const socialTitle = seo.socialTitle || seo.title
    const socialDescription = seo.socialDescription || seo.description
    // `<` escaped so no string can close the script element.
    const jsonLd = JSON.stringify(buildJsonLd(seo, seo.extras)).replace(/</g, '\\u003c')

    return `${START}\n`
        + `    <title>${esc(seo.title)}</title>\n`
        + meta('name', 'description', seo.description)
        + meta('name', 'robots', robotsContent(seo.noindex))
        + `    <link rel="canonical" href="${esc(url)}" />\n`
        + coverPreload(seo.path)
        // Only routes that call the Render API on load get a preconnect (D-126);
        // elsewhere it would be an unused connection. Two pools: credentialed
        // (/api/auth/me) and anonymous CORS (/health, forms).
        + (BACKEND_ROUTE.test(seo.path)
            ? `    <link rel="preconnect" href="${API_ORIGIN}" />\n    <link rel="preconnect" href="${API_ORIGIN}" crossorigin />\n`
            : '')
        + (seo.markdown
            ? `    <link rel="alternate" type="text/markdown" href="${markdownUrl(seo.path)}" title="This page as Markdown" />\n`
            : '')
        + meta('property', 'og:type', isArticle ? 'article' : 'website')
        + meta('property', 'og:url', url)
        + meta('property', 'og:title', socialTitle)
        + meta('property', 'og:description', socialDescription)
        + meta('property', 'og:site_name', SITE_NAME)
        + meta('property', 'og:locale', 'en_US')
        + meta('property', 'og:image', image.url)
        + meta('property', 'og:image:secure_url', image.url)
        + meta('property', 'og:image:type', image.type)
        + meta('property', 'og:image:alt', image.alt || seo.title)
        + meta('property', 'og:image:width', image.width)
        + meta('property', 'og:image:height', image.height)
        + (isArticle
            ? meta('property', 'article:author', NAME)
                + meta('property', 'article:published_time', seo.publishedTime)
                + meta('property', 'article:modified_time', seo.modifiedTime)
                + (seo.tags || []).map((tag) => meta('property', 'article:tag', tag)).join('')
            : '')
        + meta('name', 'twitter:card', 'summary_large_image')
        + meta('name', 'twitter:site', TWITTER_HANDLE)
        + meta('name', 'twitter:creator', TWITTER_HANDLE)
        + meta('name', 'twitter:title', socialTitle)
        + meta('name', 'twitter:description', socialDescription)
        + meta('name', 'twitter:image', image.url)
        + meta('name', 'twitter:image:alt', image.alt || seo.title)
        + `    <script type="application/ld+json" id="seo-json-ld">${jsonLd}</script>\n`
        + `    ${END}`
}

// The main sections, most important first (same order as the footer's Pages
// list and the home <noscript> in index.html). Labels are each page's name.
const NAV = [
    ['/', 'Home'], ['/projects', 'Projects'], ['/about', 'About'], ['/#skills', 'Skills'],
    ['/journey', 'Journey'], ['/blog', 'Engineering Notes'], ['/services', 'Services'],
]

// The footer's secondary links (src/components/Footer.jsx) plus /support. All
// are in the sitemap; without them the no-JS document left these URLs orphaned.
const SECONDARY_NAV = [
    ['/updates', 'Updates'], ['/support', 'Support'], ['/privacy', 'Privacy Policy'],
    ['/terms', 'Terms of Service'], ['/refund', 'Refund Policy'],
]

// Up to three other case studies that share a category with this one, by rank.
function relatedProjects(project) {
    const cats = new Set(project.categories || [])
    return RANKED_PROJECTS
        .filter((p) => p.slug !== project.slug && (p.categories || []).some((c) => cats.has(c)))
        .slice(0, 3)
}

const link = (href, label) => `<a href="${esc(href.startsWith('/') ? absoluteUrl(href) : href)}">${esc(label)}</a>`
const list = (items) => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>` : '')
const section = (title, items) => (items.length ? `<h2>${esc(title)}</h2>${list(items)}` : '')

/** One structured article block (src/data/blogs/*.json) as plain HTML. */
function blockHtml(block, images) {
    switch (block.type) {
        case 'paragraph': return `<p>${esc(block.text)}</p>`
        case 'subheading': return `<h3>${esc(block.text)}</h3>`
        case 'note': return `<aside>${block.title ? `<strong>${esc(block.title)}</strong> ` : ''}${esc(block.text)}</aside>`
        case 'list': {
            const tag = block.ordered ? 'ol' : 'ul'
            return `<${tag}>${(block.items || []).map((item) => `<li>${esc(item)}</li>`).join('')}</${tag}>`
        }
        case 'metric': return `<p>${esc(block.label)}: ${esc(block.value)}${block.context ? ` (${esc(block.context)})` : ''}</p>`
        case 'image': {
            const image = images.find((i) => i.id === block.imageId)
            return image
                ? `<figure><img src="${esc(image.src)}" alt="${esc(image.alt)}" loading="lazy" decoding="async">`
                    + (image.caption ? `<figcaption>${esc(image.caption)}</figcaption>` : '') + '</figure>'
                : ''
        }
        default: {
            // Unknown block type: keep whatever text it carries.
            const text = [block.title, block.text, ...(block.items || [])].filter(Boolean).join(' ')
            return text ? `<p>${esc(text)}</p>` : ''
        }
    }
}

/**
 * The full article text for clients without JS: structured posts from their
 * sections and blocks; archived posts from their stored HTML `content` (repo
 * content, checked to hold no script, style, iframe or noscript tags).
 */
function articleText(blog) {
    if (blog.sections?.length) {
        const images = blog.images || []
        return blog.sections.map((s) => (s.title ? `<h2>${esc(s.title)}</h2>` : '')
            + s.blocks.map((b) => blockHtml(b, images)).join('')).join('')
    }
    const html = String(blog.content || '')
    if (/<\/?(script|style|iframe|noscript)\b/i.test(html)) {
        throw new Error(`route-heads: archived post ${blog.slug} has markup that cannot go in <noscript>`)
    }
    return html
}

/**
 * The route's own content for clients without JS (most AI crawlers, link
 * unfurlers): the facts and child links the page renders, from the same data.
 * It lives in <noscript>, so it adds no script (CSP hashes are unaffected) and
 * is never shown when JS runs.
 */
function routeContent(seo, textShown) {
    const p = seo.path
    if (p === '/projects') {
        return section('All projects', RANKED_PROJECTS.map((project) => `${link(`/projects/${project.slug}`, project.title)}: ${esc(projectSummary(project))}`))
    }
    const projectSlug = p.match(/^\/projects\/([^/]+)$/)?.[1]
    if (projectSlug) {
        const project = projectsData.find((x) => x.slug === projectSlug)
        if (!project) return ''
        const links = [
            isPublicRepo(project.github) ? link(project.github, 'Source code on GitHub') : null,
            hasUrl(project.demo) ? link(project.demo, 'Live demo') : null,
            link('/projects', 'All projects'),
        ].filter(Boolean)
        // The same case-study sections ProjectDetail.jsx renders, in its order.
        const study = project.caseStudy
        const prose = (title, text) => (text ? `<h2>${esc(title)}</h2><p>${esc(text)}</p>` : '')
        const team = project.isCollaborative && project.team?.length
            ? section('Team', project.team.map((m) => `${esc(m.name)}, ${esc(m.role)}`))
            : ''
        return (project.description && project.description !== seo.description ? `<p>${esc(project.description)}</p>` : '')
            + prose('Problem', project.problem)
            + team
            + prose('What I built', project.solution)
            + (study ? `<p>${esc(study.role)}</p>` : '')
            + prose('The hard part', study?.challenge)
            + prose('The result', study?.result)
            + prose('What I’d do differently', study?.differently)
            + section('Main features', (project.features || []).map(esc))
            + section('How it works', (project.howItWorks || []).map(esc))
            + section('Key decisions', (project.keyDecisions || []).map(esc))
            + section('What I learned', (project.lessonsLearned || []).map(esc))
            + section('Limitations', (project.limitations || []).map(esc))
            + section('Tech stack', (project.techStack || []).map(esc))
            + section('Links', links)
            + section('Related projects', relatedProjects(project).map((p) => `${link(`/projects/${p.slug}`, p.title)}: ${esc(projectSummary(p))}`))
    }
    if (p === '/blog') {
        return section('Articles', getPublishedBlogs().map((blog) => `${link(`/blog/${blog.slug}`, blog.title)}: ${esc(blog.excerpt || '')}`))
    }
    const blogSlug = p.match(/^\/blog\/([^/]+)$/)?.[1]
    if (blogSlug) {
        const blog = getBlogBySlug(blogSlug)
        if (!blog) return ''
        const byline = `<p>By ${esc(NAME)}${blog.publishedDate ? `, ${esc(blog.publishedDate)}` : ''}.</p>`
        return byline
            // Already on the page when the shell holds the article.
            + (textShown ? '' : `<article>${articleText(blog)}</article>`)
            + `<h2>About the author</h2><p>${link('/about', NAME)}, ${esc(AUTHOR_BIO)}</p>`
            + section('More Engineering Notes', getPublishedBlogs()
                .filter((b) => b.slug !== blog.slug)
                .map((b) => `${link(`/blog/${b.slug}`, b.title)}: ${esc(b.excerpt || '')}`))
            + section('Projects on this subject', (NOTE_PROJECTS[blog.slug] ?? []).map((project) => link(`/projects/${project.slug}`, project.title)))
            + list([link('/blog', 'All Engineering Notes'), link('/projects', 'Projects')])
    }
    if (p === '/services') {
        return section('Services', servicesData.map((service) => `${link(service.path, service.title)} (${esc(service.priceLabel)}): ${esc(service.summary)}`))
    }
    const service = servicesData.find((x) => x.path === p)
    if (service) {
        return `<p>${esc(service.priceLabel)}. ${esc(service.summary)}</p>`
            + section('Deliverables', (service.deliverables || []).filter((d) => typeof d === 'string').map(esc))
            + list([link('/booknow', 'Book this service'), link('/services', 'All services')])
    }
    if (p === '/about') {
        return section('Now', NOW.map((row) => `${esc(row.label)}: ${esc(row.text)}`))
            + section('What I build', BUILDS.map((build) => `${link(`/projects/${build.slug}`, build.title)}: ${esc(build.text)}`))
            + section('How I work', METHOD.map(([title, text]) => `${esc(title)}. ${esc(text)}`))
            + section('Education', EDUCATION.map((study) => `${esc(study.title)}, ${esc(study.org)}. ${esc(study.status)}, ${esc(study.note)}.`))
            + list([link('/journey', 'The full journey'), link('/projects', 'Projects'), link('/#skills', 'Skills')])
    }
    if (p === '/journey') {
        return section('Milestones', journeyData.map((entry) => `${esc(entry.title)}${entry.organization ? `, ${esc(entry.organization)}` : ''}${entry.dateLabel ? ` (${esc(entry.dateLabel)})` : ''}${entry.status ? ` · ${esc(entry.status)}` : ''}`))
    }
    return ''
}

/** Fallback for clients without JS: the route's heading, summary, own content and the main links. */
function renderNoscript(seo, shellHasHeading = false, textShown = false) {
    const heading = seo.crumbs?.length ? seo.crumbs[seo.crumbs.length - 1].name : seo.title
    // A baked route shell (D-182) already shows the page's h1 without JS.
    const tag = shellHasHeading ? 'p' : 'h1'
    return '<noscript>'
        // No script to open them with: show closed entries.
        + (seo.path === '/journey' ? '<style>#route-shell [hidden]{display:block;content-visibility:visible}</style>' : '')
        + `<${tag}>${esc(heading)}</${tag}>`
        + `<p>${esc(seo.description)}</p>`
        + (seo.noindex ? '' : routeContent(seo, textShown))
        + `<ul>${NAV.map(([href, label]) => `<li><a href="${absoluteUrl(href)}">${label}</a></li>`).join('')}</ul>`
        + `<ul>${SECONDARY_NAV.map(([href, label]) => `<li><a href="${absoluteUrl(href)}">${label}</a></li>`).join('')}</ul>`
        + '</noscript>'
}

/** Removes the element that starts at `open` (a <div …> tag), balancing nested divs. */
function removeDiv(html, open) {
    const start = html.indexOf(open)
    if (start < 0) return html
    const re = /<\/?div\b[^>]*>/g
    re.lastIndex = start
    let depth = 0
    for (let m = re.exec(html); m; m = re.exec(html)) {
        depth += m[0][1] === '/' ? -1 : 1
        if (depth === 0) return html.slice(0, start) + html.slice(m.index + m[0].length)
    }
    throw new Error(`route-heads: unbalanced ${open}`)
}

const HEADER_END = '</header></article>'

/**
 * `article`: the text of a post, added under its header (postShell.tsx, D-224).
 * `page`: the whole rendered page (src/prerender.tsx, D-234), which takes the
 * place of the header-only shell that dev uses.
 */
function routeDocument(baseHtml, seo, route, article, page) {
    const head = baseHtml.replace(new RegExp(`${START}[\\s\\S]*?${END}`), () => renderHead(seo))
    let shell = routeShellMarkup(route)
    if (page) {
        if (!/<h1[\s>]/.test(page)) throw new Error(`route-heads: ${route} was rendered without its heading`)
        // Journey closes its entries in an effect, which never ran here. Without
        // this the page would be five times taller until React mounts.
        const closed = page.replace(/<div id="journey-panel-[^"]+"/g, (tag) => `${tag} hidden="until-found"`)
        shell = shell.replace(/<main\b[\s\S]*<\/main>/, () => closed)
    }
    if (article) {
        if (!shell.includes(HEADER_END)) throw new Error(`route-heads: no post header for ${route}`)
        shell = shell.replace(HEADER_END, () => `</header><div>${article}</div></article>`)
    }
    const body = head.replace(/<noscript>[\s\S]*?<\/noscript>/, () => renderNoscript(seo, /<h1[\s>]/.test(shell), Boolean(article || page)))
        // Inside #root, as the dev script puts it, so React's mount replaces it.
        .replace(STATIC_SHELL_MARK, '')
        .replace('<div id="root">', () => `<div id="root">${shell}`)
    return removeDiv(body, '<div id="home-shell">')
}

export default function routeHeads() {
    let outDir = 'dist'
    return {
        name: 'route-heads',
        configResolved(config) {
            outDir = path.resolve(config.root, config.build.outDir)
            if (config.publicDir) PUBLIC_DIR = config.publicDir
        },
        transformIndexHtml: {
            order: 'pre',
            handler(html) {
                if (!html.includes(MARKER)) {
                    throw new Error(`route-heads: index.html is missing the ${MARKER} marker in <head>`)
                }
                return html.replace(MARKER, renderHead(staticSeo('/')))
            },
        },
        async closeBundle() {
            const indexPath = path.join(outDir, 'index.html')
            if (!fs.existsSync(indexPath)) return
            const base = fs.readFileSync(indexPath, 'utf8')
            if (!base.includes(START)) throw new Error('route-heads: dist/index.html lost its seo markers')
            const routes = allRouteSeo()
            const articles = await runModule(null, '/src/components/post/postShell.tsx', (module) => module.renderPostBodies())
            const { pages, all } = await runModule(null, '/src/prerender.tsx', (module) => ({ pages: module.renderPages(), all: module.renderPublicPages() }))
            let count = 0
            for (const [route, seo] of routes) {
                if (route === '/') continue
                const file = path.join(outDir, route, 'index.html')
                fs.mkdirSync(path.dirname(file), { recursive: true })
                fs.writeFileSync(file, routeDocument(base, seo, route, articles[route], pages[route]))
                count += 1
            }
            // Each public page as Markdown, beside its HTML (D-234).
            for (const [name, text] of Object.entries(markdownFiles(pageTexts(all)))) {
                fs.mkdirSync(path.dirname(path.join(outDir, name)), { recursive: true })
                fs.writeFileSync(path.join(outDir, name), text)
            }
            // Home needs no route shell: it has #home-shell (D-182).
            fs.writeFileSync(indexPath, base.replace(STATIC_SHELL_MARK, ''))
            this.info?.(`route-heads: wrote ${count} route documents`)
        },
        // `vite preview` mirrors vercel.json: /about serves dist/about/index.html
        // (its own head) instead of the SPA fallback.
        configurePreviewServer(server) {
            server.middlewares.use((req, _res, next) => {
                const [pathname, query = ''] = (req.url || '/').split('?')
                const clean = decodeURIComponent(pathname).replace(/\/+$/, '')
                if (clean && !path.extname(clean) && fs.existsSync(path.join(outDir, clean, 'index.html'))) {
                    req.url = `${clean}/index.html${query ? `?${query}` : ''}`
                }
                next()
            })
        },
    }
}
