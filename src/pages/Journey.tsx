// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// The journey, newest first and grouped by year. An entry with two photos or
// more shows them large; the rest are short. The longer text opens in place; a
// closed one is `hidden="until-found"`, so the browser's own search still
// reaches it. The group lives in the address (?category=), and /journey#<id>
// opens and scrolls to that entry. The rules are in lib/journey.js (D-251).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, SyntheticEvent, MutableRefObject } from 'react'
import { useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { journeyHead } from '../lib/pageHeads'
import { variantSrcSet } from '../lib/imageVariants'
import { GROUPS, briefOf, documentsOf, groupOf, isBig, photosOf, rowsOf, stripCopy, stripPhotoOf } from '../lib/journey'
import { documentOf } from '../data/documents'
import { PICTURE_SIZES } from '../data/journeyPhotos'
import { unfold } from '../lib/unfold'
import { journeyData } from '../data/journeyData'
import POSTS from 'virtual:post-index'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import FilterBar from '../components/controls/FilterBar'
import TextLink from '../components/controls/TextLink'
import DocumentLink from '../components/documents/DocumentLink'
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
type Picture = { src: string; title: string; size: number[]; label?: string }

const SEO = staticSeo('/journey')
const HEAD = journeyHead(journeyData)
const ENTRIES = [...(journeyData as JourneyEntry[])].sort((a, b) => (a.date < b.date ? 1 : -1))
const FILTERS = ['All', ...Object.keys(GROUPS)].map((id) => ({
    id, label: id, count: id === 'All' ? ENTRIES.length : ENTRIES.filter((entry) => groupOf(entry.category) === id).length,
}))
// Browsers without `hidden="until-found"` get plain `hidden`.
const UNTIL_FOUND = typeof document !== 'undefined' && 'onbeforematch' in document.documentElement

const sizeOf = (src: string): number[] => (PICTURE_SIZES as Record<string, number[]>)[src] ?? [4, 3]
const picturesOf = (entry: JourneyEntry): Picture[] => photosOf(entry).map((src, i, all) => ({
    src, size: sizeOf(src), title: all.length > 1 ? `${entry.title}, photo ${i + 1} of ${all.length}` : entry.title,
}))
const papersOf = (entry: JourneyEntry): Picture[] => documentsOf(entry).map((src) => {
    const { label, title } = documentOf(src)
    return { src, size: sizeOf(src), label, title: title ?? `${label}, ${entry.title}` }
})
/** A certificate on another site. A bare domain is a placeholder in the data, not a real link. */
const certificateOf = (entry: JourneyEntry) => (/^https?:\/\/[^/]+\/.+/.test(entry.certificateUrl ?? '') ? entry.certificateUrl : undefined)

// A missing small version falls back to the original once.
const onPhotoError = (event: SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget
    const original = img.closest('a')?.getAttribute('href')
    if (!original || img.getAttribute('src') === original) return
    img.removeAttribute('srcset')
    img.src = original
}

// The text's width on a laptop, in px, and how tall a single row may get there.
const WIDTH = 688
const PHOTOS_TALLEST = 400
const PAPERS_TALLEST = 260

/** Rows of photos, each at one height and in its own shape: up to four on a laptop, two on a phone. */
function Pictures({ pictures, label }: { pictures: Picture[]; label: string }) {
    const ratios = pictures.map(({ size: [width, height] }) => width / height)
    const wide = rowsOf(ratios, 4)
    const narrow = rowsOf(ratios, 2)
    const papers = Boolean(pictures[0].label)
    // Few and tall: held to a height, so the row ends before the edge.
    const height = (WIDTH - wide[0].gaps * 8) / ratios.reduce((a, b) => a + b, 0)
    const held = ratios.length > 4 ? 1 : Math.min(1, (papers ? PAPERS_TALLEST : PHOTOS_TALLEST) / height)
    return (
        <ul className="jn-photos" aria-label={label}>
            {pictures.map(({ src, title, size, label: name }, i) => {
                const share = wide[i].share * held
                const file = documentOf(src)
                return (
                    <li key={src} style={{ '--w': share.toFixed(3), '--g': wide[i].gaps, '--pw': narrow[i].share.toFixed(3), '--pg': narrow[i].gaps } as CSSProperties}>
                        <DocumentLink src={src} title={title} size={size} among={pictures}>
                            <img
                                src={name ? file.view : file.thumb}
                                srcSet={name ? undefined : variantSrcSet(src, 'webp', [480, 768])}
                                sizes={name ? undefined : `(min-width: 640px) ${Math.ceil(share * WIDTH / 100) * 100}px, ${narrow[i].share > 0.6 ? 90 : 50}vw`}
                                onError={onPhotoError}
                                alt={name ? '' : title}
                                loading="lazy"
                                decoding="async"
                                width={size[0]}
                                height={size[1]}
                            />
                            {name ? <span className="jn-photos__label">{name}</span> : null}
                        </DocumentLink>
                    </li>
                )
            })}
        </ul>
    )
}

type EntryProps = {
    entry: JourneyEntry
    open: boolean
    /** Entries a link or the browser's search opened: shown at once. */
    atOnce: MutableRefObject<Set<string>>
    onToggle: (id: string, force?: boolean) => void
}

function Entry({ entry, open, atOnce, onToggle }: EntryProps) {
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

    const big = isBig(entry)
    const photos = picturesOf(entry)
    const papers = papersOf(entry)
    const certificate = certificateOf(entry)
    // The text is on the page once: what the entry shows is not repeated below it.
    const [brief, rest] = big || entry.category === 'Internships' ? briefOf(entry.description) : ['', entry.description]
    // Without event photos, two papers stand side by side; otherwise one small picture.
    const showPapers = !big && papers.length > 1
    const small = big || showPapers ? undefined : photos[0] ?? papers[0]
    // Two entries name posts that are not written yet: link only what exists.
    const post = entry.relatedBlogSlug ? POSTS.posts.find(({ slug }) => slug === entry.relatedBlogSlug) : null
    const facts = [['Length', entry.duration], ['Mode', entry.mode]].filter(([, value]) => value)

    return (
        <li id={entry.id} className={`jn-entry ds-inset${big ? ' jn-entry--big' : ''}`}>
            <div className="jn-top">
                <div>
                    <p className="jn-when"><span>{entry.dateLabel}</span>{entry.location ? <span>{entry.location}</span> : null}</p>
                    <h3 id={`journey-${entry.id}`} className="jn-title">{entry.title}</h3>
                    <p className="jn-org">
                        {entry.organization}
                        {entry.status === 'In Progress' ? <span className="jn-now"><span className="rd-now">Now</span></span> : null}
                    </p>
                </div>
                {small ? (
                    <DocumentLink src={small.src} title={small.title} size={small.size} className="jn-small">
                        <img src={documentOf(small.src).thumb} onError={onPhotoError} alt={small.title} loading="lazy" decoding="async" width={small.size[0]} height={small.size[1]} style={{ width: Math.round(Math.min(104, 72 * small.size[0] / small.size[1])) }} />
                    </DocumentLink>
                ) : null}
            </div>
            {brief ? <p className="jn-brief">{brief}</p> : null}
            {big ? <Pictures pictures={photos} label={`Photos from ${entry.title}`} /> : null}
            {showPapers ? <Pictures pictures={papers} label={`Documents from ${entry.title}`} /> : null}
            <div className="jn-foot">
                <button type="button" className="jn-more" aria-expanded={open} aria-controls={panelId} onClick={() => onToggle(entry.id)}>
                    <span>{open ? 'Show less' : big ? 'What I did' : 'Details'}</span><span className="sr-only">: {entry.title}</span>
                </button>
                {showPapers ? null : papers.map((paper) => (
                    <DocumentLink key={paper.src} id={`${paper.src}#button`} src={paper.src} title={paper.title} size={paper.size} among={papers} className="jn-more">
                        <span>{paper.label}</span><span className="sr-only">: {entry.title}</span>
                    </DocumentLink>
                ))}
                {certificate && !papers.length ? (
                    <a className="jn-more" href={certificate} target="_blank" rel="noopener noreferrer">
                        <span>{entry.certificateLabel ?? 'Certificate'}</span><span className="sr-only">: {entry.title} (opens in a new tab)</span>
                    </a>
                ) : null}
            </div>
            <div ref={panel} id={panelId} className="ds-unfold">
                <div>
                    <div className="jn-details">
                        {rest ? <p>{rest}</p> : null}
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
                        {facts.length ? (
                            <dl className="jn-facts">
                                {facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
                            </dl>
                        ) : null}
                        {entry.projectUrl || entry.githubUrl || post || (certificate && papers.length) ? (
                            <p className="jn-links">
                                {entry.projectUrl ? <TextLink href={entry.projectUrl} external>Live demo<span className="sr-only">: {entry.title}</span></TextLink> : null}
                                {entry.githubUrl ? <TextLink href={entry.githubUrl} external>Source<span className="sr-only">: {entry.title}</span></TextLink> : null}
                                {certificate && papers.length ? <TextLink href={certificate} external>{entry.certificateLabel ?? 'Certificate'}<span className="sr-only">: {entry.title}</span></TextLink> : null}
                                {post ? <TextLink href={`/blog/${post.slug}`}>Read the post<span className="sr-only">: {entry.title}</span></TextLink> : null}
                            </p>
                        ) : null}
                    </div>
                </div>
            </div>
        </li>
    )
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** Where an entry becomes the current one: just under where a jump leaves its top. */
const LINE = 140

/** Every entry in order: a small photo, or a tick. The browser reports which entry crosses the line. */
function Strip({ entries }: { entries: JourneyEntry[] }) {
    const nav = useRef<HTMLElement>(null)
    const [now, setNow] = useState(entries[0]?.id)
    // A jump keeps its own mark until the next scroll: the last entries cannot reach the line.
    const jumped = useRef(false)

    useEffect(() => {
        let observer: IntersectionObserver
        const read = () => {
            if (jumped.current) return
            // The last one above the line, wherever the page has jumped to.
            const above = entries.filter(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= LINE)
            setNow((above.pop() ?? entries[0])?.id)
        }
        const watch = () => {
            observer?.disconnect()
            observer = new IntersectionObserver(read, { rootMargin: `-${LINE}px 0px -${Math.max(0, window.innerHeight - LINE - 1)}px 0px` })
            for (const { id } of entries) {
                const el = document.getElementById(id)
                if (el) observer.observe(el)
            }
        }
        const release = () => { jumped.current = false }
        // Between two years no entry is on the line, so a scroll's end is read too.
        const settled = () => { if (jumped.current) release(); else read() }
        const freeing = ['wheel', 'touchmove', 'keydown', 'pointerdown']
        release()
        watch()
        window.addEventListener('resize', watch)
        window.addEventListener('scrollend', settled)
        freeing.forEach((type) => window.addEventListener(type, release, { passive: true }))
        return () => {
            freeing.forEach((type) => window.removeEventListener(type, release))
            observer.disconnect()
            window.removeEventListener('resize', watch)
            window.removeEventListener('scrollend', settled)
        }
    }, [entries])

    // The current entry's dot, and its mark kept in sight.
    useEffect(() => {
        const el = document.getElementById(now ?? '')
        el?.setAttribute('data-now', '')
        const row = nav.current
        const mark = row?.querySelector<HTMLElement>('[aria-current]')
        if (row && mark && row.scrollWidth > row.clientWidth) row.scrollTo({ left: mark.offsetLeft - row.clientWidth / 2 + 18, behavior: calm() ? 'instant' : 'smooth' })
        return () => el?.removeAttribute('data-now')
    }, [now, entries])

    const jump = (event: MouseEvent, id: string) => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        const el = document.getElementById(id)
        if (!el) return
        event.preventDefault()
        jumped.current = true
        el.scrollIntoView({ behavior: calm() ? 'instant' : 'smooth' })
        el.querySelector('button')?.focus({ preventScroll: true })
        setNow(id)
    }

    return (
        <nav ref={nav} className="jn-strip" aria-label="Entries">
            {entries.map((entry) => {
                const photo = isBig(entry) ? stripPhotoOf(entry) : undefined
                return (
                    <a key={entry.id} href={`#${entry.id}`} aria-label={entry.title} aria-current={entry.id === now ? 'true' : undefined} onClick={(event) => jump(event, entry.id)}>
                        {photo ? <img src={stripCopy(photo)} alt="" width="36" height="36" decoding="async" /> : null}
                    </a>
                )
            })}
        </nav>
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
    const category = groupOf(params.get('category')) ?? 'All'
    const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => new Set(linked ? [linked] : []))
    const atOnce = useRef(new Set<string>())

    const shown = useMemo(() => (category === 'All' ? ENTRIES : ENTRIES.filter((entry) => groupOf(entry.category) === category)), [category])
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
                <FilterBar label="Filter by kind" options={FILTERS} value={category} onChange={setCategory} />
                <p role="status" className={category === 'All' ? 'sr-only' : 'rd-label'}>{shown.length} of {ENTRIES.length} entries</p>
            </div>
            <div className="jn-body">
                <Strip entries={shown} />
                {years.map(([year, entries]) => (
                    <Section key={year} id={`year-${year}`} label={year}>
                        <ol className="jn-list">
                            {entries.map((entry) => (
                                <Entry key={entry.id} entry={entry} open={openIds.has(entry.id)} atOnce={atOnce} onToggle={onToggle} />
                            ))}
                        </ol>
                    </Section>
                ))}
            </div>
        </ReadingPage>
    )
}
