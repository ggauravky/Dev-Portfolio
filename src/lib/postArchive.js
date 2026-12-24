// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// The published notes, newest first, narrowed by category and words. Works on
// the full posts (blogsData.js) and on the short list a page can load without
// every post's text (virtual:post-index).

const normalize = (value) => String(value || '').trim().toLowerCase()
const time = (date) => {
    const stamp = Date.parse(`${date || ''}T00:00:00Z`)
    return Number.isNaN(stamp) ? Number.NEGATIVE_INFINITY : stamp
}

export const postArchive = (posts, { category = 'All', query = '' } = {}) => {
    const words = normalize(query)
    return posts
        .filter((post) => post.status === 'published')
        .filter((post) => category === 'All' || post.category === category)
        .filter((post) => !words || [post.title, post.excerpt, post.category, ...(post.tags || [])].some((value) => normalize(value).includes(words)))
        .sort((a, b) => time(b.publishedDate) - time(a.publishedDate) || a.slug.localeCompare(b.slug))
}
