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
import {
    DEFAULT_OG,
    MARKDOWN_ALTERNATE_HREF,
    MARKDOWN_ALTERNATE_PATHS,
    NAME,
    SITE_NAME,
    TWITTER_HANDLE,
    absoluteUrl,
    buildJsonLd,
    isPublicRepo,
    robotsContent,
    staticSeo,
} from '../src/lib/seo.js'
import { allRouteSeo } from '../src/lib/seoRoutes.js'
import { RANKED_PROJECTS, hasUrl, projectSummary } from '../src/lib/projects.js'
import { projectsData } from '../src/data/projectsData.js'
import { getBlogBySlug, getPublishedBlogs } from '../src/data/blogsData.js'
import { servicesData } from '../src/data/servicesData.js'
import { skillGroups } from '../src/data/skillsData.js'
import { journeyData } from '../src/data/journeyData.js'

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
const BACKEND_ROUTE = /^\/(contact|booknow|support|payment-success|my-activity|my-supports|blog(\/[^/]+)?)\/?$/ // blog posts load support-status

// Share images (og:image / twitter:image). Project and post images are full
// screenshots (up to 8.7 MB, over X's 5 MB and Facebook's 8 MB limits), so the
// head points at the 1200px variant that generate-image-variants.js already
// writes, and states its size. Filled by loadShareImages() before the route
// documents are written; JSON-LD keeps the original image.
const SHARE_IMAGES = new Map()
let PUBLIC_DIR = path.resolve('public') // set from Vite's publicDir in configResolved

function localImagePath(url) {
    const prefix = `${absoluteUrl('/').replace(/\/$/, '')}/images/`
    return url.startsWith(prefix) ? path.join(PUBLIC_DIR, 'images', decodeURIComponent(url.slice(prefix.length))) : null
}

async function loadShareImages(images) {
    const { default: sharp } = await import('sharp')
    for (const image of images) {
        if (!image || SHARE_IMAGES.has(image.url) || image.url === DEFAULT_OG.url) continue
        const file = localImagePath(image.url)
        if (!file || !fs.existsSync(file)) continue
        const variant = file.replace(/\.(png|jpe?g)$/i, '-1200.$1')
        const chosen = variant !== file && fs.existsSync(variant) ? variant : file
        const { width, height } = await sharp(chosen).metadata()
        const rel = path.relative(PUBLIC_DIR, chosen).split(path.sep).join('/')
        SHARE_IMAGES.set(image.url, { url: absoluteUrl(`/${rel}`), width, height })
    }
}

const shareImage = (image) => {
    const found = SHARE_IMAGES.get(image.url)
    return found ? { ...image, ...found } : image
}

/** The head block for one route, wrapped in markers so the build can swap it. */
export function renderHead(seo) {
    const url = absoluteUrl(seo.path)
    const image = shareImage(seo.ogImage || DEFAULT_OG)
    const isDefault = image.url === DEFAULT_OG.url
    const isArticle = seo.type === 'article'
    // `<` escaped so no string can close the script element.
    const jsonLd = JSON.stringify(buildJsonLd(seo)).replace(/</g, '\\u003c')

    return `${START}\n`
        + `    <title>${esc(seo.title)}</title>\n`
        + meta('name', 'description', seo.description)
        + meta('name', 'robots', robotsContent(seo.noindex))
        + `    <link rel="canonical" href="${esc(url)}" />\n`
        // Only routes that call the Render API on load get a preconnect (D-126);
        // elsewhere it would be an unused connection. Two pools: credentialed
        // (/api/auth/me) and anonymous CORS (/health, forms).
        + (BACKEND_ROUTE.test(seo.path)
            ? `    <link rel="preconnect" href="${API_ORIGIN}" />\n    <link rel="preconnect" href="${API_ORIGIN}" crossorigin />\n`
            : '')
        + (MARKDOWN_ALTERNATE_PATHS.includes(seo.path)
            ? `    <link rel="alternate" type="text/markdown" href="${MARKDOWN_ALTERNATE_HREF}" title="Gaurav Kumar Yadav, full knowledge base" />\n`
            : '')
        + meta('property', 'og:type', isArticle ? 'article' : 'website')
        + meta('property', 'og:url', url)
        + meta('property', 'og:title', seo.title)
        + meta('property', 'og:description', seo.description)
        + meta('property', 'og:site_name', SITE_NAME)
        + meta('property', 'og:locale', 'en_US')
        + meta('property', 'og:image', image.url)
        + meta('property', 'og:image:alt', image.alt || seo.title)
        + (isDefault
            ? meta('property', 'og:image:width', DEFAULT_OG.width) + meta('property', 'og:image:height', DEFAULT_OG.height)
            : meta('property', 'og:image:width', image.width) + meta('property', 'og:image:height', image.height))
        + (isArticle
            ? meta('property', 'article:author', NAME)
                + meta('property', 'article:published_time', seo.publishedTime)
                + meta('property', 'article:modified_time', seo.modifiedTime)
                + (seo.tags || []).map((tag) => meta('property', 'article:tag', tag)).join('')
            : '')
        + meta('name', 'twitter:card', 'summary_large_image')
        + meta('name', 'twitter:site', TWITTER_HANDLE)
        + meta('name', 'twitter:creator', TWITTER_HANDLE)
        + meta('name', 'twitter:title', seo.title)
        + meta('name', 'twitter:description', seo.description)
        + meta('name', 'twitter:image', image.url)
        + meta('name', 'twitter:image:alt', image.alt || seo.title)
        + `    <script type="application/ld+json" id="seo-json-ld">${jsonLd}</script>\n`
        + `    ${END}`
}

// The main sections, most important first (same order as the footer's Pages
// list and the home <noscript> in index.html). Labels are each page's name.
const NAV = [
    ['/', 'Home'], ['/projects', 'Projects'], ['/about', 'About'], ['/skills', 'Skills'],
    ['/journey', 'Journey'], ['/blog', 'Engineering Notes'], ['/contact', 'Contact'], ['/services', 'Services'],
]

const link = (href, label) => `<a href="${esc(href.startsWith('/') ? absoluteUrl(href) : href)}">${esc(label)}</a>`
const list = (items) => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>` : '')
const section = (title, items) => (items.length ? `<h2>${esc(title)}</h2>${list(items)}` : '')

/**
 * The route's own content for clients without JS (most AI crawlers, link
 * unfurlers): the facts and child links the page renders, from the same data.
 * It lives in <noscript>, so it adds no script (CSP hashes are unaffected) and
 * is never shown when JS runs.
 */
function routeContent(seo) {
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
        return (project.description && project.description !== seo.description ? `<p>${esc(project.description)}</p>` : '')
            + section('Tech stack', (project.techStack || []).map(esc))
            + section('Links', links)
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
            + section('Contents', (blog.sections || []).map((s) => esc(s.title)).filter(Boolean))
            + list([link('/blog', 'All Engineering Notes')])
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
    if (p === '/skills') {
        return skillGroups.map((group) => `<h2>${esc(group.title)}</h2>`
            + list(group.categories.map((c) => `${esc(c.title)}: ${c.skills.map(esc).join(', ')}`))).join('')
    }
    if (p === '/journey') {
        return section('Milestones', journeyData.map((entry) => `${esc(entry.title)}${entry.organization ? `, ${esc(entry.organization)}` : ''}${entry.dateLabel ? ` (${esc(entry.dateLabel)})` : ''}`))
    }
    return ''
}

/** Fallback for clients without JS: the route's heading, summary, own content and the main links. */
function renderNoscript(seo) {
    const heading = seo.crumbs?.length ? seo.crumbs[seo.crumbs.length - 1].name : seo.title
    return '<noscript>'
        + `<h1>${esc(heading)}</h1>`
        + `<p>${esc(seo.description)}</p>`
        + (seo.noindex ? '' : routeContent(seo))
        + `<ul>${NAV.map(([href, label]) => `<li><a href="${absoluteUrl(href)}">${label}</a></li>`).join('')}</ul>`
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

function routeDocument(baseHtml, seo) {
    const head = baseHtml.replace(new RegExp(`${START}[\\s\\S]*?${END}`), renderHead(seo))
    const body = head.replace(/<noscript>[\s\S]*?<\/noscript>/, renderNoscript(seo))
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
            await loadShareImages(routes.map(([, seo]) => seo.ogImage))
            let count = 0
            for (const [route, seo] of routes) {
                if (route === '/') continue
                const file = path.join(outDir, route, 'index.html')
                fs.mkdirSync(path.dirname(file), { recursive: true })
                fs.writeFileSync(file, routeDocument(base, seo))
                count += 1
            }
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
