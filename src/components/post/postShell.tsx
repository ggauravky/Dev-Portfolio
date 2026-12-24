// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The text of every public structured post as static HTML. Build only
// (scripts/route-heads.js): a post can be read before any script has loaded.
import { renderToStaticMarkup } from 'react-dom/server'
import { getPublicBlogs } from '../../data/blogsData'
import PostBody from './PostBody'
import type { StructuredPost } from './PostBody'

type Listed = StructuredPost & { slug: string; contentType?: string }

export const renderPostBodies = (): Record<string, string> => Object.fromEntries(
    (getPublicBlogs() as unknown as Listed[])
        .filter((post) => post.contentType === 'structured')
        .map((post) => [`/blog/${post.slug}`, renderToStaticMarkup(<PostBody post={post} />)]),
)
