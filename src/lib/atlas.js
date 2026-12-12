// Home atlas (hero, "Curiosity, compiled."). A curated map of three
// collections built only from existing data: projects from projectsData.js via
// lib/projects.js, notes from the published blog selector. This file holds
// slugs and labels, never copy: titles, summaries, stacks and images are read
// from their sources, so nothing here can drift from the case studies.
//
// Honest by construction: the only relationships drawn are "bridges", projects
// whose own `categories` list both AI/ML and Full Stack. No embeddings, no
// invented similarity (plan §8).

import { projectsData } from '../data/projectsData.js'
import { getPublishedBlogs } from '../data/blogsData.js'
import { RANKED_PROJECTS, projectSummary, projectPreview, hasRealImage } from './projects.js'

/** Curated picks, in display order. Edit these slugs to change the atlas. */
export const ATLAS_PICKS = Object.freeze({
    ai: ['insightaudio', 'rag-ai-teaching-assistant', 'fire-detection-alert-system'],
    // InstaX restored as the lead full-stack pick (owner, 2026-12-12).
    full: ['instax', 'smartmess', 'real-time-chat-app'],
})

/** At most this many items per collection and bridges on the map. */
export const ATLAS_LIMIT = 3
export const BRIDGE_LIMIT = 2

const COLLECTIONS = [
    { id: 'ai', no: '01', label: 'AI & machine learning', short: 'AI & ML', kicker: 'Intelligence', category: 'AI/ML', kind: 'project' },
    { id: 'full', no: '02', label: 'Full stack development', short: 'Full stack', kicker: 'Software', category: 'Full Stack', kind: 'project' },
    { id: 'notes', no: '03', label: 'Engineering notes', short: 'Notes', kicker: 'Writing', kind: 'note' },
]

const BY_SLUG = new Map(projectsData.map((p) => [p.slug, p]))

const warn = (msg) => {
    if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') return
    if (typeof console !== 'undefined') console.warn(`[atlas] ${msg}`)
}

/** A project → an atlas item. Every field comes from the project or projects.js. */
export function projectItem(project) {
    const preview = projectPreview(project)
    return {
        key: `p:${project.slug}`,
        kind: 'project',
        slug: project.slug,
        title: project.title,
        summary: projectSummary(project) || '',
        stack: (project.techStack || []).slice(0, 3),
        categories: project.categories || [],
        image: preview && hasRealImage(project.image) ? preview.src : null,
        thumb: preview && hasRealImage(project.image) ? thumbPath(`p:${project.slug}`) : null,
        href: `/projects/${project.slug}`,
        action: 'Open case study',
    }
}

/**
 * A note's cover, small: JPEG/PNG sources with generated variants have a
 * 480px WebP (scripts/generate-image-variants.js); WebP and the unversioned
 * PNG covers are already small and are used as they are.
 */
const VARIANT_SOURCES = /^\/images\/blogs\/.+\/cover\.jpe?g$/i
export const noteImage = (src) => {
    if (typeof src !== 'string' || !src.startsWith('/images/')) return null
    return VARIANT_SOURCES.test(src) ? src.replace(/\.jpe?g$/i, '-480.webp') : src
}

/** A published article → an atlas item. */
export function noteItem(blog) {
    return {
        key: `n:${blog.slug}`,
        kind: 'note',
        slug: blog.slug,
        title: blog.title,
        summary: blog.excerpt || blog.description || '',
        stack: [blog.category, blog.readTime].filter(Boolean),
        categories: [blog.category].filter(Boolean),
        image: noteImage(blog.image),
        thumb: noteImage(blog.image) ? thumbPath(`n:${blog.slug}`) : null,
        href: `/blog/${blog.slug}`,
        action: 'Read the note',
    }
}

const isBridge = (p) => p.categories?.includes('AI/ML') && p.categories?.includes('Full Stack')

/**
 * The atlas: `{ collections, bridges }`. Unknown slugs are dropped (with a dev
 * warning); empty collections are left out entirely, so the map and the index
 * never show a door with nothing behind it.
 */
export function getAtlas() {
    const collections = COLLECTIONS.map((c) => {
        let items
        if (c.kind === 'note') {
            items = getPublishedBlogs().slice(0, ATLAS_LIMIT).map(noteItem)
        } else {
            items = (ATLAS_PICKS[c.id] || [])
                .map((slug) => {
                    const p = BY_SLUG.get(slug)
                    if (!p) warn(`unknown project slug "${slug}" in ATLAS_PICKS.${c.id}`)
                    else if (!p.categories?.includes(c.category)) warn(`"${slug}" is not listed as ${c.category}`)
                    return p && p.categories?.includes(c.category) ? p : null
                })
                .filter(Boolean)
                .slice(0, ATLAS_LIMIT)
                .map(projectItem)
        }
        return { ...c, items }
    }).filter((c) => c.items.length > 0)

    const present = new Set(collections.map((c) => c.id))
    const bridges = present.has('ai') && present.has('full')
        ? RANKED_PROJECTS.filter(isBridge).slice(0, BRIDGE_LIMIT).map((p) => ({ ...projectItem(p), between: ['ai', 'full'] }))
        : []

    return { collections, bridges }
}

/** The world shown first: Full stack when it has items (D-179). */
export const defaultCat = (atlas) => (atlas.collections.some((c) => c.id === 'full') ? 'full' : atlas.collections[0]?.id)

/**
 * Small face for doorway marks and list rows (D-181): a 192x136 WebP cut by
 * scripts/atlas-thumbs.mjs from the item's own image, so a 42-56px tile never
 * downloads a 480px screenshot. Null when the item has no image.
 */
export const thumbPath = (key) => `/images/atlas/${key.replace(/[^a-z0-9-]+/gi, '-')}.webp`
