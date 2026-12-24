// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// The journey, newest first and grouped by year. Each entry opens in place; a
// closed one is `hidden="until-found"`, so the browser's own search still
// reaches it. The category lives in the address (?category=), and
// /journey#<id> opens and scrolls to that entry.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FocusEvent, PointerEvent, SyntheticEvent, MutableRefObject } from 'react'
import { useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { journeyHead } from '../lib/pageHeads'
import { useFinePointer, useReducedMotion } from '../lib/motion'
import { documentOf } from '../data/documents'
import { shortDateLabel } from '../lib/dates'
import { unfold } from '../lib/unfold'
import { journeyData } from '../data/journeyData'
import POSTS from 'virtual:post-index'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import FilterBar from '../components/controls/FilterBar'
import TextLink from '../components/controls/TextLink'
import DocumentLink from '../components/documents/DocumentLink'
import HoverPreview, { preloadPreviewImages } from '../components/projects/HoverPreview'
import '../styles/unfold.css'
import './Journey.css'

type JourneyEntry = {
    id: string
    title: string
    organization: string
    date: string
    dateLabel: string
    category: string
    status: string
    location?: string
    duration?: string
    mode?: string
    description?: string
    whatILearned?: string[]
    skills?: string[]
    coverImage?: string
    images?: string[]
    projectUrl?: string
    githubUrl?: string
    certificateUrl?: string
    certificateLabel?: string
    relatedBlogSlug?: string
}
type Preview = { show: (content: unknown, x: number, y: number) => void; showBeside: (content: unknown, el: Element) => void; move: (x: number, y: number) => void; hide: () => void }

const SEO = staticSeo('/journey')
const HEAD = journeyHead(journeyData)
const ENTRIES = [...(journeyData as JourneyEntry[])].sort((a, b) => (a.date < b.date ? 1 : -1))
const FILTERS = ['All', ...[...new Set(ENTRIES.map((entry) => entry.category))].sort()].map((id) => ({
    id, label: id, count: id === 'All' ? ENTRIES.length : ENTRIES.filter((entry) => entry.category === id).length,
}))
// Browsers without `hidden="until-found"` get plain `hidden`.
const UNTIL_FOUND = typeof document !== 'undefined' && 'onbeforematch' in document.documentElement

// A bare domain is a placeholder in the data, not a real link.
const isRealUrl = (url?: string): url is string => /^(https?:\/\/[^/]+\/.+|\/)/.test(url ?? '')
// A certificate kept on this site is one of the pictures; one elsewhere is a link.
const isOurs = (url?: string) => Boolean(url?.startsWith('/images/'))
const photosOf = (entry: JourneyEntry) => [...new Set([entry.coverImage, ...(entry.images ?? []), isOurs(entry.certificateUrl) ? entry.certificateUrl : null].filter((src): src is string => Boolean(src)))]
const previewOf = (entry: JourneyEntry) => {
    const [first] = photosOf(entry)
    return { key: entry.id, src: first ? documentOf(first).thumb : null, label: entry.category }
}

function linksOf(entry: JourneyEntry) {
    const links: { label: string; href: string }[] = []
    if (isRealUrl(entry.projectUrl)) links.push({ label: 'Live demo', href: entry.projectUrl })
    if (isRealUrl(entry.githubUrl)) links.push({ label: 'Source', href: entry.githubUrl })
    if (isRealUrl(entry.certificateUrl) && !isOurs(entry.certificateUrl) && entry.certificateUrl !== entry.projectUrl) links.push({ label: entry.certificateLabel ?? 'Certificate', href: entry.certificateUrl })
    return links
}

// A missing small version falls back to the original once.
const onPhotoError = (event: SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget
    const original = img.dataset.original
    if (original && img.getAttribute('src') !== original) img.src = original
}

function Details({ entry }: { entry: JourneyEntry }) {
    const photos = photosOf(entry)
    const links = linksOf(entry)
    // Two entries name posts that are not written yet: link only what exists.
    const post = entry.relatedBlogSlug ? POSTS.posts.find(({ slug }) => slug === entry.relatedBlogSlug) : null
    const facts = [['Where', entry.location], ['Length', entry.duration], ['Mode', entry.mode]].filter(([, value]) => value)

    return (
        <div className="jn-details">
            {facts.length ? (
                <dl className="jn-facts">
                    {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
            ) : null}
            {entry.description ? <p>{entry.description}</p> : null}
            {entry.whatILearned?.length ? (
                <div>
                    <h4 className="rd-label">{entry.category === 'Education' ? 'Areas of study' : 'What I learned'}</h4>
                    <ul className="rd-list">{entry.whatILearned.map((point) => <li key={point}>{point}</li>)}</ul>
                </div>
            ) : null}
            {entry.skills?.length ? (
                <div>
                    <h4 className="rd-label">Skills</h4>
                    <p>{entry.skills.join(', ')}</p>
                </div>
            ) : null}
            {photos.length ? (
                <ul className="jn-photos" aria-label={`Photos and documents from ${entry.title}`}>
                    {photos.map((src, i) => {
                        const { label, title, thumb } = documentOf(src)
                        const count = `photo ${i + 1} of ${photos.length}`
                        return (
                            <li key={src}>
                                <DocumentLink src={src} title={title ?? `${label ? `${label}, ` : ''}${entry.title}${label ? '' : `, ${count}`}`}>
                                    <img
                                        src={thumb}
                                        data-original={src}
                                        onError={onPhotoError}
                                        alt={label ? '' : `${entry.title}, ${count}`}
                                        loading="lazy"
                                        decoding="async"
                                        width="192"
                                        height="120"
                                    />
                                    {label ? <span className="jn-photos__label">{label}</span> : null}
                                </DocumentLink>
                            </li>
                        )
                    })}
                </ul>
            ) : null}
            {links.length || post ? (
                <p className="jn-links">
                    {links.map((link) => <TextLink key={link.label} href={link.href} external>{link.label}<span className="sr-only">: {entry.title}</span></TextLink>)}
                    {post ? <TextLink href={`/blog/${post.slug}`}>Read the post<span className="sr-only">: {entry.title}</span></TextLink> : null}
                </p>
            ) : null}
        </div>
    )
}

type EntryProps = {
    entry: JourneyEntry
    open: boolean
    /** Entries a link or the browser's search opened: shown at once. */
    atOnce: MutableRefObject<Set<string>>
    onToggle: (id: string, force?: boolean) => void
    onEnter: (event: PointerEvent, entry: JourneyEntry) => void
    onFocus: (event: FocusEvent, entry: JourneyEntry) => void
    onLeave: () => void
}

function Entry({ entry, open, atOnce, onToggle, onEnter, onFocus, onLeave }: EntryProps) {
    const panel = useRef<HTMLDivElement>(null)
    const panelId = `journey-panel-${entry.id}`

    const drawn = useRef(false)

    useLayoutEffect(() => {
        const el = panel.current
        if (!el) return
        const instant = atOnce.current.delete(entry.id) || !drawn.current
        drawn.current = true
        unfold(el, open, {
            instant,
            reveal: () => el.removeAttribute('hidden'),
            conceal: () => el.setAttribute('hidden', UNTIL_FOUND ? 'until-found' : ''),
        })
    }, [open, entry.id, atOnce])

    // The browser found text inside a closed entry.
    useEffect(() => {
        const el = panel.current
        const onMatch = () => {
            // The browser scrolls to the match as soon as this returns.
            if (el) unfold(el, true, { instant: true, reveal: () => {}, conceal: () => {} })
            atOnce.current.add(entry.id)
            onToggle(entry.id, true)
        }
        el?.addEventListener('beforematch', onMatch)
        return () => el?.removeEventListener('beforematch', onMatch)
    }, [entry.id, onToggle, atOnce])

    return (
        <li id={entry.id} className="jn-entry">
            <h3 id={`journey-${entry.id}`}>
                <button
                    type="button"
                    className="jn-row ds-inset"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => onToggle(entry.id)}
                    onPointerEnter={(event) => onEnter(event, entry)}
                    onPointerLeave={onLeave}
                    onFocus={(event) => onFocus(event, entry)}
                    onBlur={onLeave}
                >
                    <span className="jn-row__title">{entry.title}</span>
                    <span className="jn-row__date">{shortDateLabel(entry.dateLabel)}</span>
                    <span className="jn-row__note">
                        {entry.organization}, {entry.category.toLowerCase()}
                        {entry.status === 'In Progress' ? <span className="jn-row__now"><span className="rd-now">Now</span></span> : null}
                    </span>
                    <ChevronDown aria-hidden="true" />
                </button>
            </h3>
            <div ref={panel} id={panelId} className="ds-unfold"><div className="ds-inset"><Details entry={entry} /></div></div>
        </li>
    )
}

/** The entry a link names, if there is one. A malformed address names none. */
function linkedEntry(hash: string): string | null {
    const id = hash.slice(1).replace(/^journey-/, '')
    return ENTRIES.some((entry) => entry.id === id) ? id : null
}

export default function Journey() {
    useSEO({ ...SEO })
    const [params, setParams] = useSearchParams()
    const navigate = useNavigate()
    const navType = useNavigationType()
    const location = useLocation()
    const linked = linkedEntry(location.hash)
    const asked = params.get('category') ?? 'All'
    const category = FILTERS.some((filter) => filter.id === asked) ? asked : 'All'
    const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => new Set(linked ? [linked] : []))
    const atOnce = useRef(new Set<string>())

    const shown = useMemo(() => (category === 'All' ? ENTRIES : ENTRIES.filter((entry) => entry.category === category)), [category])
    const years = useMemo(() => {
        const groups = new Map<string, JourneyEntry[]>()
        // The year from the date string itself, so it cannot shift with the time zone.
        for (const entry of shown) groups.set(entry.date.slice(0, 4), [...(groups.get(entry.date.slice(0, 4)) ?? []), entry])
        return [...groups]
    }, [shown])

    const setCategory = (next: string) => {
        const changed = new URLSearchParams(params)
        if (next === 'All') changed.delete('category')
        else changed.set('category', next)
        setParams(changed, { replace: true, preventScrollReset: true })
    }

    const onToggle = useCallback((id: string, force?: boolean) => {
        setOpenIds((previous) => {
            const next = new Set(previous)
            if (force ?? !next.has(id)) next.add(id)
            else next.delete(id)
            return next
        })
    }, [])

    // The photo beside the pointer, or beside the title on keyboard focus.
    const preview = useRef<Preview>(null)
    const finePointer = useFinePointer()
    const withPreview = !useReducedMotion() && finePointer
    const hidePreview = useCallback(() => preview.current?.hide(), [])
    useEffect(hidePreview, [category, hidePreview])
    useEffect(() => {
        if (!withPreview) return undefined
        const id = window.setTimeout(() => preloadPreviewImages(ENTRIES.map((entry) => previewOf(entry).src)), 1200)
        return () => window.clearTimeout(id)
    }, [withPreview])
    const onEnter = useCallback((event: PointerEvent, entry: JourneyEntry) => {
        if (event.pointerType === 'mouse') preview.current?.show(previewOf(entry), event.clientX, event.clientY)
    }, [])
    const onFocus = useCallback((event: FocusEvent, entry: JourneyEntry) => {
        const title = event.currentTarget.matches(':focus-visible') ? event.currentTarget.querySelector('.jn-row__title') : null
        if (title) preview.current?.showBeside(previewOf(entry), title)
    }, [])
    const onMove = (event: PointerEvent) => {
        if (event.pointerType === 'mouse') preview.current?.move(event.clientX, event.clientY)
    }

    // In place before the first paint: this page can load after ScrollManager has started looking.
    useLayoutEffect(() => {
        if (linked && navType !== 'POP') document.getElementById(linked)?.scrollIntoView({ behavior: 'instant' })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // /journey#<id>, or #journey-<id>. The scroll itself is ScrollManager's (App.jsx),
    // so the page moves once.
    useEffect(() => {
        const { hash, pathname } = location
        if (!hash) return
        if (!linked) {
            // No such entry: a new visit starts at the top, like any other page.
            if (navType !== 'POP' && !document.getElementById(hash.slice(1))) window.scrollTo({ top: 0, behavior: 'instant' })
            return
        }
        if (!document.getElementById(linked)) {
            // Hidden by the category: show everything and keep the link's hash.
            navigate({ pathname, hash }, { replace: true })
            return
        }
        atOnce.current.add(linked)
        onToggle(linked, true)
        // Only on arriving at a link: choosing a category later must not open it again.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.key, location.hash])

    return (
        <ReadingPage head={HEAD}>
            <div className="jn-controls ds-inset">
                <FilterBar label="Filter by category" options={FILTERS} value={category} onChange={setCategory} />
                <p role="status" className={category === 'All' ? 'sr-only' : 'rd-label'}>{shown.length} of {ENTRIES.length} entries</p>
            </div>
            <div onPointerMove={onMove}>
                {years.map(([year, entries]) => (
                    <Section key={year} id={`year-${year}`} label={year}>
                        <ol className="jn-list">
                            {entries.map((entry) => (
                                <Entry key={entry.id} entry={entry} open={openIds.has(entry.id)} atOnce={atOnce} onToggle={onToggle} onEnter={onEnter} onFocus={onFocus} onLeave={hidePreview} />
                            ))}
                        </ol>
                    </Section>
                ))}
            </div>
            {withPreview ? <HoverPreview ref={preview} crossfade /> : null}
        </ReadingPage>
    )
}
