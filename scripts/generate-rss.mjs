// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Writes public/rss.xml: the published notes, newest first. Part of the build.

import { writeFileSync } from 'node:fs'
import { getPublishedBlogArchive } from '../src/data/blogsData.js'
import { STATIC_HEADS } from '../src/lib/pageHeads.js'
import { NAME, SITE_URL } from '../src/lib/seo.js'

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const rfc822 = (day) => new Date(`${day}T00:00:00Z`).toUTCString()

export function feed(posts = getPublishedBlogArchive()) {
    const { title, lede } = STATIC_HEADS['/blog']
    const items = posts.map((post) => {
        const url = `${SITE_URL}/blog/${post.slug}`
        return `    <item>
      <title>${esc(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rfc822(post.publishedDate)}</pubDate>
      <category>${esc(post.category)}</category>
      <description>${esc(post.excerpt)}</description>
    </item>`
    })
    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`${title} by ${NAME}`)}</title>
    <link>${SITE_URL}/blog</link>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
    <description>${esc(lede)}</description>
    <language>en</language>
${posts.length ? `    <lastBuildDate>${rfc822(posts[0].publishedDate)}</lastBuildDate>\n` : ''}${items.join('\n')}
  </channel>
</rss>
`
}

writeFileSync(new URL('../public/rss.xml', import.meta.url), feed())
console.log('rss: public/rss.xml written')
