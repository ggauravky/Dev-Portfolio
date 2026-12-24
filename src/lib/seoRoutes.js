// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Build-only: every route that gets its own prerendered HTML
// (scripts/route-heads.js). Imports all page data, so keep it out of the client.

import { projectsData } from '../data/projectsData.js'
import { blogsData, getPublishedBlogArchive, getPublishedBlogs } from '../data/blogsData.js'
import { archivedBlogsData } from '../data/archivedBlogsData.js'
import { servicesData } from '../data/servicesData.js'
import { STATIC, blogSeo, notesListNode, projectListNode, projectSeo, serviceSeo, servicesListNode, staticSeo } from './seo.js'
import { RANKED_PROJECTS } from './projects.js'
import PAGE_DATES from './pageDates.json' with { type: 'json' }

// The lists the index pages also add on the client (Projects, Blog, Services).
const LISTS = {
    '/projects': () => projectListNode(RANKED_PROJECTS),
    '/blog': () => notesListNode(getPublishedBlogArchive()),
    '/services': () => servicesListNode(servicesData),
}

/** Every route that gets its own prerendered HTML, as [requestPath, seo]. */
export function allRouteSeo() {
    const routes = Object.keys(STATIC).map((path) => [path, LISTS[path] ? { ...staticSeo(path), extras: [LISTS[path]()] } : staticSeo(path)])
    for (const project of projectsData) routes.push([`/projects/${project.slug}`, projectSeo(project)])
    for (const service of servicesData) {
        routes.push([service.path, serviceSeo(service)])
    }
    const archived = archivedBlogsData.map((b) => ({ ...b, status: 'archived', publishedDate: b.date }))
    for (const blog of [...blogsData, ...archived]) routes.push([`/blog/${blog.slug}`, blogSeo(blog)])
    return routes
}

const newest = (...dates) => dates.filter(Boolean).sort().at(-1)

/**
 * Canonical discovery routes. A note carries its own date; every other page the
 * day its text last changed (pageDates.json, kept by scripts/generate-ai-resources.mjs).
 * Archived articles remain accessible by URL.
 */
export function sitemapPages(dates = PAGE_DATES) {
    const published = new Map(getPublishedBlogs().map((post) => [
        `/blog/${post.slug}`, post.updatedDate || post.publishedDate,
    ]))
    const latestArticleDate = [...published.values()].filter(Boolean).sort().at(-1)
    return allRouteSeo()
        .filter(([route, seo]) => route === seo.path && !seo.noindex
            && (!route.startsWith('/blog/') || published.has(route)))
        .map(([route]) => ({ path: route, lastmod: published.get(route) || newest(dates[route]?.date, route === '/blog' ? latestArticleDate : '') }))
}
