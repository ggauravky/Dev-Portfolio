// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The search dialog. App.jsx mounts it while it is open and unmounts it to close.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Command } from 'cmdk'
import toast from 'react-hot-toast'
import {
    ArrowUpRight, AtSign, BriefcaseBusiness, CalendarCheck, Code2, Copy, FileText, FolderKanban, History,
    House, Layers, LifeBuoy, Link2, LogIn, LogOut, Mail, MessagesSquare, NotebookPen, Phone, ReceiptText, RefreshCw,
    Route, Scale, Search, ShieldCheck, SunMoon, UserRound, X, type LucideIcon,
} from 'lucide-react'
import { CATEGORIES, getAllCommands } from '../../data/commandRegistry'
import { siteStatus } from '../../data/siteStatus'
import useAuth from '../../hooks/useAuth'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { useRecentSearches } from '../../hooks/useRecentSearches'
import { copyText } from '../../lib/clipboard'
import { groupEntries, matchedPart, searchEntries, type SearchEntry, type SearchGroup } from '../../lib/searchMatch'
import { SEARCH_KEYS } from '../../lib/siteSearch'
import { toggleTheme } from '../../lib/themeWipe'
import { hasSessionHint } from '../../utils/sessionHint'
import { openChat } from '../chat/chatEvents'
import './search.css'

const ALL = 'All'
const FILTERS = [ALL, ...Object.values(CATEGORIES)]
const LEGAL = new Set(['page-privacy', 'page-terms', 'page-refund'])
const COPIED_MS = 1000

const PAGE_ICON: Record<string, LucideIcon> = {
    '/': House,
    '/projects': FolderKanban,
    '/services': BriefcaseBusiness,
    '/journey': Route,
    '/blog': NotebookPen,
    '/about': UserRound,
    '/#skills': Layers,
    '/updates': RefreshCw,
    '/booknow': CalendarCheck,
    '/support': LifeBuoy,
    '/my-activity': History,
    '/privacy': ShieldCheck,
    '/terms': Scale,
    '/refund': ReceiptText,
}

const CATEGORY_ICON: Record<string, LucideIcon> = {
    [CATEGORIES.PROJECTS]: FolderKanban,
    [CATEGORIES.SERVICES]: BriefcaseBusiness,
    [CATEGORIES.BLOG]: NotebookPen,
    [CATEGORIES.SKILLS]: Code2,
    [CATEGORIES.SOCIAL]: AtSign,
}

const ACTION_ICON: Record<string, LucideIcon> = {
    ask: MessagesSquare,
    'copy-email': Copy,
    'copy-url': Link2,
    'toggle-theme': SunMoon,
    'sign-in': LogIn,
    'sign-out': LogOut,
}

const iconFor = (entry: SearchEntry): LucideIcon => {
    if (entry.actionId) return ACTION_ICON[entry.actionId] ?? Copy
    if (entry.url?.startsWith('mailto:')) return Mail
    if (entry.url?.startsWith('tel:')) return Phone
    return PAGE_ICON[entry.url ?? ''] ?? CATEGORY_ICON[entry.category] ?? FileText
}

const loadEntries = () => getAllCommands() as SearchEntry[]

/** With nothing typed: where people go, the services, and what they can do here. */
const startGroups = (entries: SearchEntry[]): SearchGroup[] =>
    [CATEGORIES.PAGES, CATEGORIES.SERVICES, CATEGORIES.ACTIONS].map((category) => ({
        category,
        items: entries.filter((entry) => entry.category === category && !LEGAL.has(entry.id)),
    }))

function Title({ title, query }: { title: string; query: string }) {
    const parts = query ? matchedPart(title, query) : null
    if (!parts) return <>{title}</>
    return <>{parts[0]}<mark>{parts[1]}</mark>{parts[2]}</>
}

function Row({ entry, query, onSelect }: { entry: SearchEntry; query: string; onSelect: (entry: SearchEntry) => void }) {
    const Icon = iconFor(entry)
    const leaves = entry.type === 'external'
    // Skill descriptions are sentences: searchable, but too long for a hint.
    const hint = entry.category === CATEGORIES.SKILLS ? '' : entry.desc
    return (
        <Command.Item value={entry.id} onSelect={() => onSelect(entry)} className="ds-search__row">
            <Icon aria-hidden="true" />
            <span className="ds-search__title"><Title title={entry.title} query={query} /></span>
            {hint ? <span className="ds-search__hint">{hint}</span> : null}
            {leaves ? <ArrowUpRight className="ds-search__out" aria-hidden="true" /> : null}
        </Command.Item>
    )
}

export default function SearchDialog({ onClose }: { onClose: () => void }) {
    const navigate = useNavigate()
    const { isAuthenticated, sessionResolved, signOut, openAuthDialog } = useAuth()
    const { recents, addRecent, removeRecent, clearRecents } = useRecentSearches()
    const [text, setText] = useState('')
    const [filter, setFilter] = useState(ALL)
    const [active, setActive] = useState('')
    const [notice, setNotice] = useState<{ text: string; value?: string } | null>(null)
    const root = useRef<HTMLDivElement>(null)
    const panel = useRef<HTMLDivElement>(null)
    const input = useRef<HTMLInputElement>(null)
    const list = useRef<HTMLDivElement>(null)
    const timer = useRef(0)
    const query = text.trim()

    // Tab stays inside, Escape closes, focus goes back to what opened it.
    useFocusTrap(panel, true, { onEscape: onClose, initialFocusRef: input })

    const entries = useMemo(() => {
        // A returning visitor's session is still being checked: offer neither.
        const checking = !sessionResolved && hasSessionHint()
        return loadEntries().filter((entry) => {
            if (entry.actionId === 'sign-in') return !isAuthenticated && !checking
            if (entry.actionId === 'sign-out') return isAuthenticated
            return true
        })
    }, [isAuthenticated, sessionResolved])

    const groups = useMemo(() => {
        const pool = filter === ALL ? entries : entries.filter((entry) => entry.category === filter)
        if (query) return groupEntries(searchEntries(query, pool))
        return filter === ALL ? startGroups(pool) : groupEntries(pool)
    }, [entries, filter, query])

    const count = groups.reduce((sum, group) => sum + group.items.length, 0)
    const first = groups[0]?.items[0]?.id ?? ''

    // New results start at the top with the best match ready for Enter.
    useLayoutEffect(() => {
        setActive(first)
        if (list.current) list.current.scrollTop = 0
    }, [first, filter, query])

    useEffect(() => {
        const previous = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = previous
            window.clearTimeout(timer.current)
        }
    }, [])

    // A phone keyboard shrinks only the visual viewport: size the list to what is left.
    useEffect(() => {
        const view = window.visualViewport
        if (!view) return undefined
        const sync = () => root.current?.style.setProperty('--search-vh', `${Math.round(view.height)}px`)
        sync()
        view.addEventListener('resize', sync)
        return () => view.removeEventListener('resize', sync)
    }, [])

    const copy = async (value: string, done: string) => {
        const ok = await copyText(value)
        setNotice(ok ? { text: done } : { text: 'Couldn’t copy. Select it here:', value })
        window.clearTimeout(timer.current)
        if (ok) timer.current = window.setTimeout(onClose, COPIED_MS)
    }

    const leave = async () => {
        try {
            // signOut explains its own failures.
            if (await signOut()) toast.success('Signed out')
        } catch (error) {
            toast.error(error instanceof Error && error.message ? error.message : 'Unable to sign out right now')
        }
    }

    // Each of these opens something of its own, so the dialog closes first and
    // gives focus back before the next one takes it.
    const afterClose = (run: () => void) => {
        onClose()
        window.setTimeout(run, 0)
    }

    const select = (entry: SearchEntry) => {
        if (query) addRecent(query)
        switch (entry.actionId) {
            case 'copy-email': void copy(siteStatus.email, 'Email copied'); return
            case 'copy-url': void copy(window.location.href, 'Link copied'); return
            case 'ask': afterClose(() => openChat()); return
            case 'toggle-theme': afterClose(() => toggleTheme()); return
            case 'sign-in': afterClose(() => openAuthDialog({ reason: 'navbar' })); return
            case 'sign-out': afterClose(() => void leave()); return
        }
        const url = entry.url
        if (!url) return
        onClose()
        if (entry.type === 'internal') navigate(url)
        else if (/^(mailto|tel):/.test(url)) window.location.href = url
        else window.open(url, '_blank', 'noopener,noreferrer')
    }

    const refocus = () => input.current?.focus({ preventScroll: true })
    const search = (value: string) => {
        setText(value)
        refocus()
    }

    return (
        <div ref={root} className="ds-search">
            <div className="ds-search__scrim" onClick={onClose} aria-hidden="true" />
            <div ref={panel} className="ds-search__panel" role="dialog" aria-modal="true" aria-label="Search the site">
                <Command label="Search the site" shouldFilter={false} loop value={active} onValueChange={setActive}>
                    <div className="ds-search__top">
                        <Search aria-hidden="true" />
                        <Command.Input
                            ref={input}
                            value={text}
                            onValueChange={(value) => { setText(value); setNotice(null) }}
                            placeholder="Find a project, service or page"
                            aria-label="Search the site"
                            autoCorrect="off"
                            autoCapitalize="off"
                            enterKeyHint="go"
                            maxLength={120}
                        />
                        {text ? (
                            <button type="button" className="ds-search__text-button" onClick={() => search('')}>Clear</button>
                        ) : null}
                        <button type="button" className="ds-search__close" onClick={onClose} aria-label="Close search">
                            <kbd aria-hidden="true">esc</kbd>
                            <X aria-hidden="true" />
                        </button>
                    </div>

                    <div className="ds-search__filters" role="group" aria-label="Show only">
                        {FILTERS.map((name) => (
                            <button
                                key={name}
                                type="button"
                                aria-pressed={filter === name}
                                onClick={() => { setFilter(name); refocus() }}
                            >
                                {name}
                            </button>
                        ))}
                    </div>

                    {!query && filter === ALL && recents.length ? (
                        <div className="ds-search__recents">
                            <div>
                                <span id="recent-searches">Recent searches</span>
                                <button type="button" className="ds-search__text-button" onClick={() => { clearRecents(); refocus() }}>
                                    Clear all
                                </button>
                            </div>
                            <ul aria-labelledby="recent-searches">
                                {recents.map(({ query: recent }: { query: string }) => (
                                    <li key={recent}>
                                        <button type="button" onClick={() => search(recent)}>{recent}</button>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${recent} from recent searches`}
                                            onClick={() => { removeRecent(recent); refocus() }}
                                        >
                                            <X aria-hidden="true" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : null}

                    <Command.List ref={list} label="Results" className="ds-search__list">
                        {groups.map((group) => (
                            <Command.Group key={group.category} heading={group.category}>
                                {group.items.map((entry) => (
                                    <Row key={entry.id} entry={entry} query={query} onSelect={select} />
                                ))}
                            </Command.Group>
                        ))}
                        {count ? null : <p className="ds-search__empty">Nothing found for “{query}”</p>}
                    </Command.List>

                    <div className="ds-search__foot">
                        <span className="ds-search__keys" aria-hidden="true">↑↓ to move, ↵ to open</span>
                        <span role="status">{notice ? <>{notice.text}{notice.value ? <> <span className="ds-search__value">{notice.value}</span></> : null}</> : (query ? `${count} ${count === 1 ? 'result' : 'results'}` : '')}</span>
                        <kbd aria-hidden="true">{SEARCH_KEYS}</kbd>
                    </div>
                </Command>
            </div>
        </div>
    )
}
