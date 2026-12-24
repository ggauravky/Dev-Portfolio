// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// One post: contents beside the text, then support, sharing and the posts
// before and after it. The header is also painted before JavaScript by
// scripts/route-shells.js (`articleHeader`): keep the two in step.

import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowUp, MessageCircle } from 'lucide-react'
import useSEO from '../hooks/useSEO'
import { AUTHOR_BIO, NAME, NOT_FOUND_SEO, blogSeo } from '../lib/seo'
import { getBlogBySlug, getPublishedBlogArchive, getRelatedBlogs } from '../data/blogsData'
import { siteStatus } from '../data/siteStatus'
import { CHAT_ENABLED, openChat } from '../components/chat/chatEvents'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import Button from '../components/controls/Button'
import CopyButton from '../components/controls/CopyButton'
import TextLink from '../components/controls/TextLink'
import Contents from '../components/post/Contents'
import OldPostBody from '../components/post/OldPostBody'
import PostBody, { postHeadings } from '../components/post/PostBody'
import type { StructuredPost } from '../components/post/PostBody'
import ReadingProgress from '../components/post/ReadingProgress'
import type { Heading } from '../components/post/ReadingProgress'
import { NOTE_PROJECTS } from '../lib/related'
import SupportButton from '../components/support/SupportButton'
import './BlogPost.css'

type Post = {
    id: string; slug: string; title: string; subtitle?: string; excerpt: string; category: string; author: string
    status: string; contentType?: string; content: string; date?: string | null; publishedDate?: string | null; readTime?: string
}

const BACK = { href: '/blog', label: 'All notes' }

function NotFound() {
    return (
        <Page>
            <BackRow href="/" label="Home" />
            <header className="ds-page-head ds-inset">
                <h1>Note not found</h1>
                <p className="ds-page-head__lead">There is no note at this address.</p>
                <p className="po-missing"><Button href={BACK.href}>Back to all notes</Button></p>
            </header>
        </Page>
    )
}

/** The posts published just before and after this one. */
function neighbours(post: Post): { label: string; post: Post }[] {
    const all: Post[] = getPublishedBlogArchive()
    const at = all.findIndex(({ slug }) => slug === post.slug)
    if (at < 0) return []
    return [{ label: 'Previous', post: all[at + 1] }, { label: 'Next', post: all[at - 1] }].filter((entry) => entry.post)
}

function Share({ post }: { post: Post }) {
    const url = `${globalThis.location?.origin ?? ''}/blog/${post.slug}`
    const link = encodeURIComponent(url)
    const text = encodeURIComponent(`${post.title} by ${NAME}`)
    return (
        <div className="po-share" role="group" aria-label="Share this note">
            <CopyButton value={url} label="Copy link" name="Copy link to this note" />
            <a className="ds-quiet-link" href={`https://twitter.com/intent/tweet?text=${text}&url=${link}`} target="_blank" rel="noopener noreferrer">Share on X</a>
            <a className="ds-quiet-link" href={`https://www.linkedin.com/sharing/share-offsite/?url=${link}`} target="_blank" rel="noopener noreferrer">Share on LinkedIn</a>
            <button type="button" className="ds-quiet-link" onClick={() => window.scrollTo({ top: 0 })}><ArrowUp aria-hidden="true" />Back to top</button>
        </div>
    )
}

export default function BlogPost() {
    const { slug } = useParams()
    const post: Post | undefined = useMemo(() => getBlogBySlug(slug), [slug])
    useSEO(useMemo(() => (post ? blogSeo(post) : NOT_FOUND_SEO), [post]))
    // Another post is another page: its place and its headings start fresh.
    return post ? <PostPage key={post.slug} post={post} /> : <NotFound />
}

function PostPage({ post }: { post: Post }) {
    const body = useRef<HTMLDivElement>(null)
    const structured = post.contentType === 'structured' ? (post as unknown as StructuredPost) : null
    const [headings, setHeadings] = useState<Heading[]>(() => (structured ? postHeadings(structured) : []))
    const onHeadings = useCallback((found: Heading[]) => setHeadings(found), [])

    const beside = neighbours(post)
    const projects: { slug: string; title: string }[] = (NOTE_PROJECTS as Record<string, { slug: string; title: string }[]>)[post.slug] ?? []
    const related: Post[] = getRelatedBlogs(post).filter((other: Post) => !beside.some((entry) => entry.post.slug === other.slug))
    // The assistant's index holds the published structured posts (D-156).
    const askable = CHAT_ENABLED && structured && post.status === 'published'

    return (
        <Page variant="post">
            <ReadingProgress body={body} />
            <div className="po-grid">
                <div className="po-side">
                    <BackRow {...BACK} />
                    <Contents body={body} headings={headings} minutes={parseInt(post.readTime ?? '', 10) || 1} />
                </div>
                <article>
                    <header className="po-head">
                        <p className="ds-page-head__count">{post.category}{post.status === 'preview' ? ', preview' : ''}</p>
                        <h1>{post.title}</h1>
                        <p className="ds-page-head__lead">{post.subtitle || post.excerpt}</p>
                        <div className="po-byline">
                            <img src="/images/profile-168.webp" alt="" width="36" height="36" />
                            <p>
                                <span>{post.author}</span>
                                {post.publishedDate ? <span className="po-byline__facts">{[post.date, post.readTime].filter(Boolean).join(', ')}</span> : null}
                            </p>
                            {askable ? (
                                <Button icon={MessageCircle} onClick={() => openChat(undefined, { context: { path: `/blog/${post.slug}`, label: post.title, kind: 'article' } })}>
                                    Ask about this note
                                </Button>
                            ) : null}
                        </div>
                    </header>

                    <div ref={body}>
                        {structured ? <PostBody post={structured} /> : <OldPostBody html={post.content} onHeadings={onHeadings} />}
                    </div>

                    <footer className="po-end">
                        {post.status === 'published' || post.status === 'archived'
                            ? <SupportButton slug={post.slug} title={post.title} content={post.content} /> : null}
                        <div className="po-author">
                            <img src="/images/profile-168.webp" alt="" width="48" height="48" loading="lazy" />
                            <div>
                                <h2>{NAME}</h2>
                                <p>{AUTHOR_BIO}</p>
                                <p className="po-author__links">
                                    <TextLink href={siteStatus.links.github} external>GitHub</TextLink>
                                    <TextLink href="/about">About</TextLink>
                                    <TextLink href="/blog">All notes</TextLink>
                                </p>
                            </div>
                        </div>
                        {beside.length ? (
                            <nav className="po-beside" aria-label="More notes">
                                {beside.map(({ label, post: other }) => (
                                    <Link key={label} to={`/blog/${other.slug}`} data-side={label}>
                                        <span>{label}</span><strong>{other.title}</strong><span>{other.date}</span>
                                    </Link>
                                ))}
                            </nav>
                        ) : null}
                        {related.length ? (
                            <section className="po-related" aria-labelledby="related">
                                <h2 id="related">Related</h2>
                                <ul>{related.map((other) => <li key={other.id}><TextLink href={`/blog/${other.slug}`}>{other.title}</TextLink></li>)}</ul>
                            </section>
                        ) : null}
                        {projects.length ? (
                            <section className="po-related" aria-labelledby="related-projects">
                                <h2 id="related-projects">Projects on this subject</h2>
                                <ul>{projects.map(({ slug: id, title }) => <li key={id}><TextLink href={`/projects/${id}`}>{title}</TextLink></li>)}</ul>
                            </section>
                        ) : null}
                        <Share post={post} />
                    </footer>
                </article>
            </div>
        </Page>
    )
}
