// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Blog index (P5). The writing archive as a hairline list on the margin-rail
// grid: date in the label column, serif title, excerpt, category and reading
// time. Category and search live in the URL (?category=&q=). Data only through
// the blogsData selectors. The newsletter form asks
// /api/newsletter for an emailed link; that link lands here (D-193).
// Motion moments: (1) line-masked section headings.

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import PageHead from '../components/page/PageHead'
import { BLOG_CONTROLS_FROM, STATIC_HEADS } from '../lib/pageHeads'
import PageSection from '../components/page/PageSection'
import { Button, Input } from '../components/ui'
import { categories, getPublishedBlogArchive } from '../data/blogsData'
import { validateEmail } from '../lib/validate'
import { protectedFetch } from '../lib/botCheck'
import { request } from '../lib/request'
import { API_BASE } from '../services/apiBase'
import { useSlow } from '../hooks/useConnection'
import './Blog.css'
// Page-only CSS ships with this chunk, not the global stylesheet (D-128).
import blogPageCss from './Blog.page.css?inline'
import injectStyle from '../lib/injectStyle'
import AnimatedNumber from '../components/ui/AnimatedNumber'
import { SearchX } from 'lucide-react'

injectStyle('blog-page-css', blogPageCss)

const SEO = staticSeo('/blog')

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

// Signing up is bot-checked, so it goes through the site (D-200). Confirming and
// unsubscribing carry a signed emailed link and must always work.
const postNewsletter = async (action, body) => {
    const signUp = action === 'subscribe'
    const data = await request(`${signUp ? API_BASE : API_URL}/api/newsletter/${action}`, {
        ...(signUp ? { fetchImpl: protectedFetch } : {}),
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    })
    return data?.message
}

const SLOW_NOTE = 'Still working. The server may be waking up, which can take up to a minute.'

const EMAIL_LINKS = {
    confirm: { prompt: 'Confirm that you want new notes by email.', action: 'confirm', label: 'Confirm subscription' },
    unsubscribe: { prompt: 'Stop getting new notes by email?', action: 'unsubscribe', label: 'Unsubscribe' },
}

// An emailed link waits for a click: mail scanners open links on their own.
function NewsletterLink({ link }) {
    const copy = EMAIL_LINKS[link.purpose]
    const ref = useRef(null)
    const [state, setState] = useState({ status: 'idle', message: copy.prompt })
    const slow = useSlow(state.status === 'loading')

    useEffect(() => {
        // Keep the token out of the address bar, history and shared links.
        const { pathname, search } = window.location
        window.history.replaceState(window.history.state, '', `${pathname}${search}`)
        ref.current?.scrollIntoView({ block: 'center' })
    }, [])

    const run = async () => {
        setState((previous) => ({ ...previous, status: 'loading' }))
        try {
            const message = await postNewsletter(copy.action, { token: link.token })
            setState({ status: 'done', message })
        } catch (err) {
            setState({ status: 'idle', message: err.message })
        }
    }

    return (
        <div ref={ref} className="bl-news">
            <p className="bl-news__done" role="status">{slow ? SLOW_NOTE : state.message}</p>
            {state.status !== 'done' && (
                <Button className="bl-news__go" onClick={run} loading={state.status === 'loading'}>{copy.label}</Button>
            )}
        </div>
    )
}

const readNewsletterLink = () => {
    const match = /^#newsletter-(confirm|unsubscribe)=([\w.-]{20,1000})$/.exec(globalThis.location?.hash || '')
    return match ? { purpose: match[1], token: match[2] } : null
}

function Newsletter() {
    const [link] = useState(readNewsletterLink)
    return link ? <NewsletterLink link={link} /> : <NewsletterForm />
}

function NewsletterForm() {
    const [email, setEmail] = useState('')
    const [state, setState] = useState({ status: 'idle', message: '' })
    const slow = useSlow(state.status === 'loading')

    const submit = async (event) => {
        event.preventDefault()
        const error = validateEmail(email)
        if (error) {
            setState({ status: 'error', message: error })
            return
        }
        setState({ status: 'loading', message: '' })
        try {
            const message = await postNewsletter('subscribe', { email: email.trim() })
            setState({ status: 'done', message: message || 'Check your inbox for a confirmation link.' })
            setEmail('')
        } catch (err) {
            setState({ status: 'error', message: err.message })
        }
    }

    if (state.status === 'done') {
        return <p className="bl-news__done" role="status">{state.message}</p>
    }

    return (
        <form className="field-row bl-news" onSubmit={submit} noValidate>
            <Input
                type="email"
                label="Email"
                autoComplete="email"
                spellCheck={false}
                value={email}
                onChange={(event) => {
                    setEmail(event.target.value)
                    if (state.status === 'error') setState({ status: 'idle', message: '' })
                }}
                validate={validateEmail}
                error={state.status === 'error' ? state.message : undefined}
                className="bl-news__field"
                required
            />
            <Button type="submit" loading={state.status === 'loading'}>Subscribe</Button>
            <p className="bl-news__wait" role="status">{slow ? SLOW_NOTE : ''}</p>
        </form>
    )
}

function Blog() {
    const [params, setParams] = useSearchParams()
    const rawCategory = params.get('category')
    const category = categories.includes(rawCategory) ? rawCategory : 'All'
    const query = params.get('q') || ''
    const groupName = useId()

    const publishedBlogs = useMemo(() => getPublishedBlogArchive(), [])
    const counts = useMemo(() => Object.fromEntries(categories.map((c) => [
        c, c === 'All' ? publishedBlogs.length : publishedBlogs.filter((b) => b.category === c).length,
    ])), [publishedBlogs])
    // A category with no notes is a dead control (B-1).
    const shownCategories = categories.filter((c) => c === 'All' || counts[c] > 0)
    // A shared filtered link still shows its controls, so it can be cleared, and
    // they stay for the visit: they never vanish when "All" or an empty search
    // makes the list unfiltered again.
    const [arrivedFiltered] = useState(() => category !== 'All' || query.trim() !== '')
    const showControls = publishedBlogs.length >= BLOG_CONTROLS_FROM || arrivedFiltered

    useSEO({
        ...SEO,
        additionalJsonLd: {
            '@type': 'ItemList',
            name: 'Engineering Notes',
            itemListElement: publishedBlogs.map((blog, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                url: `https://ggauravky.vercel.app/blog/${blog.slug}`,
                name: blog.title,
            })),
        },
    })

    const filtered = useMemo(() => getPublishedBlogArchive({ category, query }), [category, query])

    const update = (key, value, empty) => {
        const p = new URLSearchParams(params)
        if (!value || value === empty) p.delete(key)
        else p.set(key, value)
        setParams(p, { replace: true })
    }

    return (
        <main className="pg blog">
            <PageHead head={STATIC_HEADS['/blog']} />

            {showControls ? (
            <section className="bl-controls page-wrap page-grid" aria-label="Browse engineering notes">
                <p className="page-rail" aria-hidden="true">Filter</p>
                <div className="page-main">
                    <fieldset className="pj-seg">
                        <legend className="pj-seg__legend">Category</legend>
                        <div className="pj-seg__options">
                            {shownCategories.map((c) => (
                                <label key={c} className="pj-seg__option">
                                    <input
                                        type="radio"
                                        name={groupName}
                                        value={c}
                                        checked={category === c}
                                        onChange={() => update('category', c, 'All')}
                                    />
                                    <span>{c} <span className="pj-seg__count">{counts[c]}</span></span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <Input
                        type="search"
                        label="Search notes"
                        value={query}
                        onChange={(event) => update('q', event.target.value, '')}
                        className="bl-search"
                    />
                    <p className="jr-count" role="status">
                        <AnimatedNumber value={filtered.length} /> {filtered.length === 1 ? 'note' : 'notes'}
                    </p>
                </div>
            </section>
            ) : null}

            <PageSection id="archive" index={1} title="Archive">
                {filtered.length ? (
                    <ol className="pg-rows">
                        {filtered.map((article) => (
                            <li key={article.id} className="pg-row bl-row row-live">
                                <p className="pg-row__label">
                                    <time dateTime={article.publishedDate}>{article.date}</time>
                                </p>
                                <div className="pg-row__body">
                                    <h3 className="pg-row__title">
                                        <Link to={`/blog/${article.slug}`} className="bl-row__link">{article.title}</Link>
                                    </h3>
                                    {article.excerpt ? <p className="bl-row__excerpt">{article.excerpt}</p> : null}
                                    <p className="pg-row__meta">{article.category} · {article.readTime}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <div className="bl-empty">
                        <SearchX className="empty-mark" size={24} strokeWidth={1.5} aria-hidden="true" />
                        <p>No notes match that search.</p>
                        <Button variant="secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</Button>
                    </div>
                )}
            </PageSection>

            <PageSection id="newsletter" index={2} title="New notes by email" intro="An email when a new technical article is published. Nothing else.">
                <Newsletter />
            </PageSection>
        </main>
    )
}

export default Blog
