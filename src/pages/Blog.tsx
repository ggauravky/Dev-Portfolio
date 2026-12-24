// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// The list of notes. The filter and search live in the URL (?category=&q=) and
// appear once there are BLOG_CONTROLS_FROM notes. The newsletter is closed
// (D-207); unsubscribe links from emails already sent still work here. The
// header and rows are also painted before JavaScript by scripts/route-shells.js:
// keep the two in step.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, MailX, Rss } from 'lucide-react'
import useSEO from '../hooks/useSEO'
import { useSlow } from '../hooks/useConnection'
import { staticSeo } from '../lib/seo'
import { request } from '../lib/request'
import { BLOG_CONTROLS_FROM, STATIC_HEADS } from '../lib/pageHeads'
import { categories, getPublishedBlogArchive } from '../data/blogsData'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import SectionHeader from '../components/layout/SectionHeader'
import Button from '../components/controls/Button'
import FilterBar from '../components/controls/FilterBar'
import SearchField from '../components/controls/SearchField'
import './Blog.css'

type Note = { id: string; slug: string; title: string; excerpt: string; category: string; date: string; publishedDate: string; readTime: string }

const SEO = staticSeo('/blog')
const HEAD = STATIC_HEADS['/blog']
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
const SLOW_NOTE = 'Still working. The server may be waking up, which can take up to a minute.'

const NOTES: Note[] = getPublishedBlogArchive()
const SEO_LIST = {
    '@type': 'ItemList',
    name: 'Engineering Notes',
    itemListElement: NOTES.map((note, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `https://ggauravky.vercel.app/blog/${note.slug}`,
        name: note.title,
    })),
}
const FILTERS = categories.map((id: string) => ({
    id, label: id, count: id === 'All' ? NOTES.length : NOTES.filter((note) => note.category === id).length,
}))

const readUnsubscribeToken = () => /^#newsletter-unsubscribe=([\w.-]{20,1000})$/.exec(globalThis.location?.hash || '')?.[1] || null

/** An emailed link waits for a click: mail scanners open links on their own. */
function Unsubscribe({ token }: { token: string }) {
    const ref = useRef<HTMLElement>(null)
    const [state, setState] = useState({ status: 'idle', message: 'Stop getting new notes by email?' })
    const loading = state.status === 'loading'
    const slow = useSlow(loading)

    useEffect(() => {
        // Keep the token out of the address bar, history and shared links.
        const { pathname, search } = window.location
        window.history.replaceState(window.history.state, '', `${pathname}${search}`)
        ref.current?.scrollIntoView({ block: 'center' })
    }, [])

    const run = async () => {
        setState((previous) => ({ ...previous, status: 'loading' }))
        try {
            const data = await request(`${API_URL}/api/newsletter/unsubscribe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
            })
            setState({ status: 'done', message: data?.message })
        } catch (error) {
            setState({ status: 'idle', message: (error as Error).message })
        }
    }

    return (
        <section ref={ref} className="bl-unsubscribe">
            <SectionHeader id="unsubscribe" label="Unsubscribe" />
            <div className="ds-inset">
                <p role="status">{slow ? SLOW_NOTE : state.message}</p>
                {state.status === 'done' ? null : <Button icon={MailX} loading={loading} onClick={run}>Unsubscribe</Button>}
            </div>
        </section>
    )
}

export default function Blog() {
    useSEO({ ...SEO, additionalJsonLd: SEO_LIST })
    const [unsubscribeToken] = useState(readUnsubscribeToken)
    const [params, setParams] = useSearchParams()
    const asked = params.get('category') ?? ''
    const category: string = categories.includes(asked) ? asked : 'All'
    const query = params.get('q') ?? ''

    // A shared filtered link still shows its controls, so it can be cleared, and
    // they stay for the visit.
    const [arrivedFiltered] = useState(() => category !== 'All' || query.trim() !== '')
    const showControls = NOTES.length >= BLOG_CONTROLS_FROM || arrivedFiltered
    const shown: Note[] = useMemo(() => getPublishedBlogArchive({ category, query }), [category, query])

    const update = (key: string, value: string) => {
        const next = new URLSearchParams(params)
        if (value) next.set(key, value)
        else next.delete(key)
        setParams(next, { replace: true })
    }

    return (
        <Page>
            <BackRow href="/" label="Home" />
            <header className="ds-page-head ds-inset">
                <p className="ds-page-head__count">{NOTES.length} notes</p>
                <h1>{HEAD.title}</h1>
                <p className="ds-page-head__lead">{HEAD.lede}</p>
                <p className="bl-rss"><a href="/rss.xml" className="ds-quiet-link"><Rss aria-hidden="true" />RSS feed</a></p>
            </header>

            {showControls ? (
                <div className="bl-controls ds-inset">
                    <FilterBar label="Category" options={FILTERS} value={category} onChange={(id) => update('category', id === 'All' ? '' : id)} />
                    <SearchField label="Search notes" hint="Search notes" value={query} onChange={(value) => update('q', value)} />
                    <p role="status" className="bl-count">{shown.length} {shown.length === 1 ? 'note' : 'notes'}</p>
                </div>
            ) : null}

            <section id="archive" className="bl-list" aria-label="All notes">
                {shown.length ? (
                    <ol>
                        {shown.map((note) => (
                            <li key={note.id}>
                                <Link to={`/blog/${note.slug}`} className="bl-row ds-inset">
                                    <span className="bl-row__facts">
                                        <time dateTime={note.publishedDate}>{note.date}</time><span>{note.category}</span><span>{note.readTime}</span>
                                    </span>
                                    <h2>{note.title}</h2>
                                    <p>{note.excerpt}</p>
                                    <ArrowRight aria-hidden="true" />
                                </Link>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <div className="bl-empty ds-inset">
                        <p>No notes match that search.</p>
                        <Button onClick={() => setParams(new URLSearchParams(), { replace: true })}>Show all notes</Button>
                    </div>
                )}
            </section>

            {unsubscribeToken ? <Unsubscribe token={unsubscribeToken} /> : null}
        </Page>
    )
}
