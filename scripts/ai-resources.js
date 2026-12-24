// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The Markdown copy of every public page, plus llms.txt and llms-full.txt
// (https://llmstxt.org). All of it comes from the pages' own rendered HTML and
// from src/lib/seo.js, so it can't say something the site doesn't.
// Only pages in the sitemap are included: never sign-in, payments or activity.

import { siteStatus } from '../src/data/siteStatus.js'
import { projectsData } from '../src/data/projectsData.js'
import { servicesData } from '../src/data/servicesData.js'
import { NAME, PERSON, SITE_URL, absoluteUrl, markdownPath } from '../src/lib/seo.js'
import { allRouteSeo, sitemapPages } from '../src/lib/seoRoutes.js'
import { projectSummary } from '../src/lib/projects.js'
import { getPublishedBlogs } from '../src/data/blogsData.js'
import { runModule } from './build-server.js'
import { toMarkdown } from './html-markdown.js'

/** Every public page's HTML, by path. */
export const renderPublicPages = (devServer = null) => runModule(devServer, '/src/prerender.tsx', (module) => module.renderPublicPages())

const titleOf = (html) => toMarkdown(html.match(/<h1\b[\s\S]*?<\/h1>/)?.[0] ?? '').replace(/^# /, '')
const withoutTitle = (html) => html.replace(/<h1\b[\s\S]*?<\/h1>/, '')

/** The text of each page in the sitemap: { path: { title, body } }. */
export function pageTexts(pages) {
    return Object.fromEntries(sitemapPages().map(({ path }) => {
        const html = pages[path]
        if (!html) throw new Error(`ai-resources: ${path} was not rendered`)
        const title = titleOf(html)
        const body = toMarkdown(withoutTitle(html), { base: absoluteUrl(path) })
        if (!title || body.length < 100) throw new Error(`ai-resources: ${path} rendered without a title or text`)
        return [path, { title: path === '/' ? NAME : title, body }]
    }))
}

const facts = (path, seo, lastmod) => [
    `- Page: ${absoluteUrl(path)}`,
    `- Author: ${NAME}`,
    seo.publishedTime ? `- Published: ${seo.publishedTime}` : null,
    lastmod ? `- Last updated: ${lastmod}` : null,
].filter(Boolean).join('\n')

/** { '/about.md': '# About …' } for every page in the sitemap. */
export function markdownFiles(texts, dates) {
    const seo = new Map(allRouteSeo())
    return Object.fromEntries(sitemapPages(dates).map(({ path, lastmod }) => [
        markdownPath(path),
        `# ${texts[path].title}\n\n> ${seo.get(path).description}\n\n${facts(path, seo.get(path), lastmod)}\n\n${texts[path].body}\n`,
    ]))
}

const link = (path, label, note) => `- [${label}](${SITE_URL}${markdownPath(path)})${note ? `: ${note.replace(/\s+/g, ' ').trim()}` : ''}`

export function llmsTxt() {
    const about = new Map(allRouteSeo())
    const describe = (path) => about.get(path).description
    return `# ${NAME}

> ${PERSON.description}

Every link below is the Markdown copy of a page; drop the \`.md\` for the page itself. Prices and refund rules are stated on the service pages. There is no public API or MCP server, only these read-only files.

- Availability: ${siteStatus.availability.label.replace(' & ', ' and ')}
- Email: ${siteStatus.email}
- Resume: ${absoluteUrl(siteStatus.resumeUrl)}
${Object.entries({ GitHub: 'github', LinkedIn: 'linkedin', X: 'x' }).map(([label, key]) => `- ${label}: ${siteStatus.links[key]}`).join('\n')}

## Main pages

${link('/', 'Home', describe('/'))}
${link('/about', 'About', describe('/about'))}
${link('/projects', 'Projects', describe('/projects'))}
${link('/journey', 'Journey', describe('/journey'))}
${link('/blog', 'Engineering notes', describe('/blog'))}
${link('/services', 'Services', describe('/services'))}

## Engineering notes

${getPublishedBlogs().map((post) => link(`/blog/${post.slug}`, post.title, post.excerpt)).join('\n')}

## Projects

${[...projectsData].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))).map((project) => link(`/projects/${project.slug}`, project.title, projectSummary(project))).join('\n')}

## Services

${servicesData.map((service) => link(service.path, service.title, `${service.priceLabel}. ${service.summary}`)).join('\n')}

## Optional

- [Everything in one file](${SITE_URL}/llms-full.txt): the text of every page above
${link('/updates', 'Updates', describe('/updates'))}
${link('/privacy', 'Privacy policy')}
${link('/terms', 'Terms of service')}
${link('/refund', 'Refund policy')}
- [Sitemap](${SITE_URL}/sitemap.xml)
- [RSS feed](${SITE_URL}/rss.xml)
`
}

/** The whole site as one document: each page's headings sit one level lower. */
export function llmsFullTxt(files) {
    const lower = (text) => {
        let code = false
        return text.split('\n').map((row) => {
            if (row.startsWith('```')) code = !code
            return !code && /^#{1,5} /.test(row) ? `#${row}` : row
        }).join('\n')
    }
    return `# ${NAME}: full site text

> ${PERSON.description}

Generated from the pages at ${SITE_URL}. The short index is ${SITE_URL}/llms.txt.

${Object.values(files).map(lower).join('\n---\n\n')}`
}
