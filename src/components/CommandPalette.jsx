// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Site search (Cmd/Ctrl+K) - v2 Monograph, compact layout (D-143).
// Idle: four destinations and two quick actions. Everything else is reached
// by typing or by a category filter. Dark-only, so no theme action (D-028).
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import PropTypes from 'prop-types'
import { Command } from 'cmdk'
// cssCodeSplit is off (D-046): a plain import would put this CSS in the one
// render-blocking stylesheet. It ships with this on-intent chunk instead (D-126).
import paletteCss from './CommandPalette.css?inline'
import injectStyle from '../lib/injectStyle'

injectStyle('command-palette-css', paletteCss)
import {
    Search, X, CircleX, Check, Clock, SearchX, CornerDownLeft, ArrowUpRight,
    House, UserRound, FolderKanban, Route, Layers, BriefcaseBusiness, NotebookPen,
    Mail, Phone, CalendarCheck, LifeBuoy, History, Scale, ShieldCheck, ReceiptText,
    FileText, MessagesSquare, Copy, Link2, AtSign, Code2, Briefcase,
} from 'lucide-react'
import { getAllCommands, CATEGORIES } from '../data/commandRegistry'
import { searchCommands } from '../utils/searchEngine'
import { useRecentSearches } from '../hooks/useRecentSearches'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { siteStatus } from '../data/siteStatus'
import { COPY, DURATION } from '../lib/motion'
import { copyText } from '../lib/clipboard'
import { CHAT_ENABLED, openChat } from './chat/chatEvents'
import AnimatedNumber from './ui/AnimatedNumber'

// ---------------------------------------------------------------------------
// CONSTANTS
// ---------------------------------------------------------------------------

const FILTER_TABS = [
    { id: 'all', label: 'All' },
    { id: CATEGORIES.PAGES, label: 'Pages' },
    { id: CATEGORIES.PROJECTS, label: 'Projects' },
    { id: CATEGORIES.SKILLS, label: 'Skills' },
    { id: CATEGORIES.SERVICES, label: 'Services' },
    { id: CATEGORIES.BLOG, label: 'Blog' },
    { id: CATEGORIES.SOCIAL, label: 'Social' },
]

// Display order for grouped search results
const CATEGORY_ORDER = [
    CATEGORIES.QUICK_ACTIONS,
    CATEGORIES.PAGES,
    CATEGORIES.PROJECTS,
    CATEGORIES.SKILLS,
    CATEGORIES.SERVICES,
    CATEGORIES.BLOG,
    CATEGORIES.SOCIAL,
    CATEGORIES.ACTIONS,
]

// Close animation length; matches --dur-palette-out in the CSS.
const EXIT_MS = DURATION.fast // = --dur-palette-out in CommandPalette.css

// Idle state: real, runnable items (arrow keys + Enter work on these).
const IDLE_PAGES = [
    { id: 'idle-home', title: 'Home', desc: 'Highlights from the portfolio', url: '/' },
    { id: 'idle-about', title: 'About', desc: 'Background and engineering approach', url: '/about' },
    { id: 'idle-projects', title: 'Projects', desc: 'Case studies and live demos', url: '/projects' },
    { id: 'idle-notes', title: 'Engineering Notes', desc: 'In-depth engineering write-ups', url: '/blog' },
].map((item) => ({ ...item, category: CATEGORIES.PAGES, type: 'internal' }))

const IDLE_ACTIONS = [
    ...(CHAT_ENABLED
        ? [{ id: 'idle-ask', title: 'Ask AI Assistant', desc: 'Questions about Gaurav’s work, answered from this site', category: CATEGORIES.ACTIONS, type: 'action', actionId: 'ask' }]
        : []),
    { id: 'idle-resume', title: 'View Resume', desc: 'PDF, opens in a new tab', category: CATEGORIES.QUICK_ACTIONS, type: 'external', url: siteStatus.resumeUrl },
]

// Empty-state suggestions by query topic
function getEmptyHint(q) {
    if (q.includes('git')) return ['GitHub', 'Projects', 'Source Code']
    if (q.includes('mail') || q.includes('contact')) return ['Contact', 'Send Email', 'Copy Email']
    if (q.includes('res') || q.includes('cv')) return ['Download Resume', 'Services']
    if (q.includes('ai') || q.includes('ml')) return ['Python', 'AI Guidance', 'Skills']
    if (q.includes('link')) return ['LinkedIn', 'Social']
    if (q.includes('proj')) return ['Projects', 'SmartMess', 'AIReel Studio']
    return ['Projects', 'Skills', 'React', 'Contact', 'Resume']
}

// ---------------------------------------------------------------------------
// ICONS - one muted Lucide icon per item; colour is not used for meaning.
// Page icons match the mobile drawer (D-142).
// ---------------------------------------------------------------------------
const PAGE_ICON = {
    '/': House,
    '/about': UserRound,
    '/projects': FolderKanban,
    '/journey': Route,
    '/skills': Layers,
    '/services': BriefcaseBusiness,
    '/blog': NotebookPen,
    '/contact': Mail,
    '/booknow': CalendarCheck,
    '/support': LifeBuoy,
    '/my-activity': History,
    '/terms': Scale,
    '/privacy': ShieldCheck,
    '/refund': ReceiptText,
    '/recruiter': Briefcase, // the drawer's recruiter row uses the same mark
}

const CATEGORY_ICON = {
    [CATEGORIES.PROJECTS]: FolderKanban,
    [CATEGORIES.SKILLS]: Code2,
    [CATEGORIES.SERVICES]: BriefcaseBusiness,
    [CATEGORIES.BLOG]: NotebookPen,
    [CATEGORIES.SOCIAL]: AtSign,
}

const ACTION_ICON = { ask: MessagesSquare, 'copy-email': Copy, 'copy-url': Link2 }

function iconFor(cmd) {
    if (cmd.type === 'action') return ACTION_ICON[cmd.actionId] || Copy
    const url = cmd.url || ''
    if (url.startsWith('mailto:')) return Mail
    if (url.startsWith('tel:')) return Phone
    if (url.endsWith('.pdf')) return FileText
    if (cmd.type === 'internal' && PAGE_ICON[url]) return PAGE_ICON[url]
    return CATEGORY_ICON[cmd.category] || (cmd.type === 'external' ? ArrowUpRight : Code2)
}

// Registry categories are upper-case keys; show them in sentence case.
const sentenceCase = (value = '') => value.charAt(0) + value.slice(1).toLowerCase()

// ---------------------------------------------------------------------------
// HIGHLIGHT TITLE
// ---------------------------------------------------------------------------
function HighlightedTitle({ segments }) {
    if (!segments || segments.length === 0) return null
    return (
        <>
            {segments.map((seg, i) =>
                seg.highlight
                    ? <mark key={i} className="palette-mark">{seg.text}</mark>
                    : <span key={i}>{seg.text}</span>
            )}
        </>
    )
}
HighlightedTitle.propTypes = {
    segments: PropTypes.arrayOf(PropTypes.shape({ text: PropTypes.string, highlight: PropTypes.bool }))
}

// ---------------------------------------------------------------------------
// RESULT ITEM
// ---------------------------------------------------------------------------
function CommandItem({ cmd, onSelect, titleSegments }) {
    const Icon = iconFor(cmd)
    const detail = cmd._techStack && cmd._techStack.length > 0
        ? cmd._techStack.slice(0, 4).join(', ')
        : cmd.desc
    const external = cmd.type === 'external'

    return (
        <Command.Item value={cmd.id} onSelect={() => onSelect(cmd)} className="palette-item">
            <Icon className="palette-item__icon" size={16} strokeWidth={1.5} aria-hidden="true" />
            <span className="palette-item__body">
                <span className="palette-item__title">
                    {titleSegments ? <HighlightedTitle segments={titleSegments} /> : cmd.title}
                </span>
                {detail && <span className="palette-item__desc" title={typeof detail === 'string' ? detail : undefined}>{detail}</span>}
            </span>
            {cmd.badge && <span className="palette-item__badge">{cmd.badge}</span>}
            {/* Shown on the selected row only: what Enter will do. */}
            <span className="palette-item__enter" aria-hidden="true">
                {external
                    ? <ArrowUpRight size={14} strokeWidth={1.5} />
                    : <CornerDownLeft size={14} strokeWidth={1.5} />}
            </span>
        </Command.Item>
    )
}
CommandItem.propTypes = {
    cmd: PropTypes.object.isRequired,
    onSelect: PropTypes.func.isRequired,
    titleSegments: PropTypes.array,
}

function Group({ heading, items, onSelect, withSegments = false }) {
    return (
        <Command.Group heading={heading} className="palette-group">
            {items.map((cmd) => (
                <CommandItem
                    key={cmd.id}
                    cmd={cmd}
                    onSelect={onSelect}
                    titleSegments={withSegments ? cmd._segments : undefined}
                />
            ))}
        </Command.Group>
    )
}
Group.propTypes = {
    heading: PropTypes.string.isRequired,
    items: PropTypes.array.isRequired,
    onSelect: PropTypes.func.isRequired,
    withSegments: PropTypes.bool,
}

// ---------------------------------------------------------------------------
// FILTER TABS - scroll sideways on narrow screens
// ---------------------------------------------------------------------------
// One plate slides to the selected filter (D-168): transform only, sized by
// scaleX from a 64px base, placed without motion the first time and after a
// resize, gliding on the spring when the selection changes.
const FILTER_PLATE_BASE = 64

function FilterTabs({ activeFilter, onFilterChange }) {
    const rowRef = useRef(null)
    const plateRef = useRef(null)
    const glide = useRef(false)

    const place = useCallback((animate) => {
        const row = rowRef.current
        const plate = plateRef.current
        const on = row?.querySelector('[aria-pressed="true"]')
        if (!plate || !on) return
        if (animate) plate.setAttribute('data-glide', '')
        else plate.removeAttribute('data-glide')
        plate.style.transform = `translate3d(${on.offsetLeft}px, 0, 0) scaleX(${on.offsetWidth / FILTER_PLATE_BASE})`
        plate.setAttribute('data-on', '')
    }, [])

    useLayoutEffect(() => {
        place(glide.current)
        glide.current = true
    }, [activeFilter, place])

    // Fonts arriving or the panel resizing re-place it without motion. The
    // observer's first, immediate callback is skipped.
    useEffect(() => {
        if (typeof ResizeObserver === 'undefined' || !rowRef.current) return undefined
        let first = true
        const observer = new ResizeObserver(() => {
            if (first) { first = false; return }
            place(false)
        })
        observer.observe(rowRef.current)
        return () => observer.disconnect()
    }, [place])

    return (
        <div ref={rowRef} className="palette-filters" role="group" aria-label="Filter results">
            <span ref={plateRef} className="palette-filters__plate" aria-hidden="true" />
            {FILTER_TABS.map((tab) => (
                <button
                    key={tab.id}
                    type="button"
                    onClick={() => onFilterChange(tab.id)}
                    className="palette-filter"
                    aria-pressed={activeFilter === tab.id}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    )
}
FilterTabs.propTypes = {
    activeFilter: PropTypes.string.isRequired,
    onFilterChange: PropTypes.func.isRequired,
}

// ---------------------------------------------------------------------------
// IDLE STATE - destinations, quick actions, recent searches
// ---------------------------------------------------------------------------
function IdleState({ recents, onQuerySelect, onClearRecents, onRemoveRecent, onSelect }) {
    const hasRecents = recents && recents.length > 0

    return (
        <>
            <Group heading="Go to" items={IDLE_PAGES} onSelect={onSelect} />
            <Group heading="Quick actions" items={IDLE_ACTIONS} onSelect={onSelect} />

            {hasRecents && (
                <div className="palette-recents">
                    <div className="palette-recents__head">
                        <span>Recent searches</span>
                        <button type="button" onClick={onClearRecents} className="palette-text-button">
                            Clear
                        </button>
                    </div>
                    <ul>
                        {recents.map((item) => (
                            <li key={item.ts || item.query} className="palette-recent">
                                <button type="button" className="palette-row" onClick={() => onQuerySelect(item.query)}>
                                    <Clock size={16} strokeWidth={1.5} aria-hidden="true" />
                                    <span className="palette-row__text" title={item.query}>{item.query}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onRemoveRecent(item.query)}
                                    className="palette-icon-button"
                                    aria-label={`Remove ${item.query} from recent searches`}
                                >
                                    <X size={14} strokeWidth={1.5} aria-hidden="true" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </>
    )
}
IdleState.propTypes = {
    recents: PropTypes.array.isRequired,
    onQuerySelect: PropTypes.func.isRequired,
    onClearRecents: PropTypes.func.isRequired,
    onRemoveRecent: PropTypes.func.isRequired,
    onSelect: PropTypes.func.isRequired,
}

// ---------------------------------------------------------------------------
// EMPTY STATE
// ---------------------------------------------------------------------------
function EmptyState({ query, onClear, onQuerySelect }) {
    const hints = getEmptyHint(query.toLowerCase())
    return (
        <div className="palette-empty">
            <SearchX className="palette-empty__icon" size={20} strokeWidth={1.5} aria-hidden="true" />
            <p className="palette-empty__title">No results for &ldquo;{query}&rdquo;</p>
            <p className="palette-empty__hint">Check the spelling, or try one of these</p>
            <ul className="palette-empty__list">
                {hints.map((hint) => (
                    <li key={hint}>
                        <button type="button" onClick={() => onQuerySelect(hint.toLowerCase())} className="palette-suggestion">
                            {hint}
                        </button>
                    </li>
                ))}
            </ul>
            <button type="button" onClick={onClear} className="palette-text-button palette-empty__clear">
                Clear search
            </button>
        </div>
    )
}
EmptyState.propTypes = {
    query: PropTypes.string.isRequired,
    onClear: PropTypes.func.isRequired,
    onQuerySelect: PropTypes.func.isRequired,
}

// ---------------------------------------------------------------------------
// TOAST NOTIFICATION
// ---------------------------------------------------------------------------
function ToastBadge({ toast }) {
    if (!toast) return null
    const Icon = toast.failed ? X : Check
    return (
        <span className="palette-toast" role="status">
            <Icon size={14} strokeWidth={1.5} aria-hidden="true" />
            {toast.message}
        </span>
    )
}
ToastBadge.propTypes = { toast: PropTypes.shape({ message: PropTypes.string.isRequired, failed: PropTypes.bool }) }

// ---------------------------------------------------------------------------
// MAIN COMPONENT
// ---------------------------------------------------------------------------
export default function CommandPalette({ isOpen, onClose }) {
    const [search, setSearch] = useState('')
    const [activeFilter, setActiveFilter] = useState('all')
    const [toast, setToast] = useState(null)
    const toastTimer = useRef(0)
    // Stays true through the close animation, then the dialog unmounts.
    const [rendered, setRendered] = useState(isOpen)
    const navigate = useNavigate()
    const listRef = useRef(null)
    const plateRef = useRef(null)
    const inputRef = useRef(null)
    const surfaceRef = useRef(null)
    const rootRef = useRef(null)
    const { recents, addRecent, removeRecent, clearRecents } = useRecentSearches()

    // Tab stays inside the palette, Esc closes it, focus returns to the opener.
    useFocusTrap(surfaceRef, isOpen, { onEscape: onClose, initialFocusRef: inputRef })

    // All commands memoized (built once)
    const allCommands = useMemo(() => {
        try { return getAllCommands() } catch (_) { return [] }
    }, [])

    // Filter by active tab, then search
    const filteredCommands = useMemo(() => {
        if (activeFilter === 'all') return allCommands
        return allCommands.filter((cmd) => cmd.category === activeFilter)
    }, [allCommands, activeFilter])

    const isSearching = search.trim().length > 0
    // A filter with no query lists that whole category, so every page,
    // project, skill, service, article and profile stays one click away.
    const isBrowsing = !isSearching && activeFilter !== 'all'

    // Search results (flat, scored list)
    const searchResults = useMemo(() => {
        if (!isSearching) return []
        return searchCommands(search, filteredCommands, 25)
    }, [search, filteredCommands, isSearching])

    const browseResults = useMemo(() => {
        if (!isBrowsing) return []
        return [...filteredCommands].sort((a, b) => (b.priority || 0) - (a.priority || 0))
    }, [filteredCommands, isBrowsing])

    // Group search results by category for display
    const groupedResults = useMemo(() => {
        const groups = {}
        for (const cmd of searchResults) {
            if (!groups[cmd.category]) groups[cmd.category] = []
            groups[cmd.category].push(cmd)
        }
        return groups
    }, [searchResults])

    // Mount on open; on close keep it for the exit animation, then unmount and reset.
    useEffect(() => {
        if (isOpen) {
            setRendered(true)
            return undefined
        }
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        const timer = setTimeout(() => {
            setRendered(false)
            setSearch('')
            window.clearTimeout(toastTimer.current)
            setToast(null)
            setActiveFilter('all')
        }, reduce ? 0 : EXIT_MS)
        return () => clearTimeout(timer)
    }, [isOpen])

    // D-148: one selection plate travels to the selected result (transform
    // only) instead of each item flashing its own tint. cmdk moves the
    // selection by flipping aria-selected; a MutationObserver hears that and
    // one rAF measures the item (layout offsets inside the list's sizer).
    // The first placement after opening snaps; later ones glide.
    useEffect(() => {
        const list = listRef.current
        const plate = plateRef.current
        if (!isOpen || !list || !plate) return undefined
        let frame = 0
        plate.removeAttribute('data-glide')
        plate.removeAttribute('data-on')
        const place = () => {
            frame = 0
            const item = list.querySelector('[cmdk-item][aria-selected="true"]')
            if (!item) {
                plate.removeAttribute('data-on')
                return
            }
            let top = 0
            for (let el = item; el && el !== plate.offsetParent; el = el.offsetParent) top += el.offsetTop
            const h = item.offsetHeight
            plate.style.transform = `translate3d(0, ${top}px, 0) scaleY(${h / 48})`
            if (!plate.hasAttribute('data-on')) {
                plate.setAttribute('data-on', '')
                requestAnimationFrame(() => plate.setAttribute('data-glide', ''))
            }
        }
        const schedule = () => { if (!frame) frame = requestAnimationFrame(place) }
        const mo = new MutationObserver(schedule)
        mo.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected'] })
        schedule()
        return () => {
            mo.disconnect()
            cancelAnimationFrame(frame)
        }
    }, [isOpen, rendered])

    // Auto-scroll selected item into view
    useEffect(() => {
        if (!isOpen) return undefined
        const frame = requestAnimationFrame(() => {
            const selected = listRef.current?.querySelector('[cmdk-item][aria-selected="true"]')
            if (selected) selected.scrollIntoView({ block: 'nearest' })
        })
        return () => cancelAnimationFrame(frame)
    }, [search, searchResults, activeFilter, isOpen])

    // A new filter starts the list from the top.
    useEffect(() => {
        if (listRef.current) listRef.current.scrollTop = 0
    }, [activeFilter])

    // Body scroll lock - restores the previous value (the drawer may hold its own lock)
    useEffect(() => {
        if (!isOpen) return undefined
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => { document.body.style.overflow = previousOverflow }
    }, [isOpen])

    // On-screen keyboards shrink the visual viewport, not the layout one: track
    // it so the dialog's max-height always leaves the input and results visible.
    useEffect(() => {
        const vv = window.visualViewport
        const root = rootRef.current
        if (!isOpen || !vv || !root) return undefined
        const sync = () => root.style.setProperty('--palette-vh', `${Math.round(vv.height)}px`)
        sync()
        vv.addEventListener('resize', sync)
        return () => vv.removeEventListener('resize', sync)
    }, [isOpen, rendered])

    // ⌘/Ctrl+K is handled in App.jsx, so it works before this lazy chunk loads.

    // The legend's keys go down while their key is held (D-168): ↑ ↓ ↵ in the
    // footer press like real keys. Event-driven; nothing runs between presses.
    useEffect(() => {
        const root = rootRef.current
        if (!isOpen || !root) return undefined
        const keyOf = (event) => ({ ArrowUp: 'up', ArrowDown: 'down', Enter: 'enter' })[event.key]
        const press = (event, down) => {
            const key = keyOf(event)
            if (!key) return
            root.querySelectorAll(`.palette-footer [data-key="${key}"]`).forEach((kbd) => kbd.classList.toggle('is-down', down))
        }
        const onDown = (event) => press(event, true)
        const onUp = (event) => press(event, false)
        const release = () => root.querySelectorAll('.palette-kbd.is-down').forEach((kbd) => kbd.classList.remove('is-down'))
        document.addEventListener('keydown', onDown)
        document.addEventListener('keyup', onUp)
        window.addEventListener('blur', release)
        return () => {
            document.removeEventListener('keydown', onDown)
            document.removeEventListener('keyup', onUp)
            window.removeEventListener('blur', release)
        }
    }, [isOpen])

    // Handle selection
    const handleSelectCommand = useCallback((cmd) => {
        // Confirm only what really reached the clipboard, then close; a failure
        // is said and leaves the palette open.
        const copy = async (text, message) => {
            const ok = await copyText(text)
            setToast({ message: ok ? message : 'Not copied', failed: !ok })
            window.clearTimeout(toastTimer.current)
            toastTimer.current = window.setTimeout(() => (ok ? onClose() : setToast(null)), ok ? 1000 : COPY.failHold)
        }

        try {
            if (cmd.type === 'internal' || cmd.type === 'external') {
                if (search.trim()) addRecent(search.trim())
                onClose()
            }

            if (cmd.type === 'internal') {
                navigate(cmd.url)
            } else if (cmd.type === 'external') {
                if (cmd.url.startsWith('mailto:') || cmd.url.startsWith('tel:')) {
                    window.location.href = cmd.url
                } else {
                    window.open(cmd.url, '_blank', 'noopener,noreferrer')
                }
            } else if (cmd.type === 'action') {
                if (cmd.actionId === 'copy-email') copy(siteStatus.email, 'Email copied')
                else if (cmd.actionId === 'copy-url') copy(window.location.href, 'Link copied')
                else if (cmd.actionId === 'ask') {
                    // Close first, so the palette's focus trap is gone before the chat's starts.
                    onClose()
                    openChat()
                }
            }
        } catch (_) {
            // Any error during command execution - close gracefully
            onClose()
        }
    }, [navigate, onClose, search, addRecent])

    // Set search from explore/recent click
    const handleQuerySelect = useCallback((query) => {
        setSearch(query)
        setTimeout(() => inputRef.current?.focus(), 10)
    }, [])

    // Back to the input after a filter, so typing and ↑/↓ keep working.
    const handleFilterChange = (id) => {
        setActiveFilter(id)
        inputRef.current?.focus({ preventScroll: true })
    }

    if (!isOpen && !rendered) return null

    const count = isSearching ? searchResults.length : browseResults.length
    const activeLabel = FILTER_TABS.find((tab) => tab.id === activeFilter)?.label

    return (
        <div ref={rootRef} className="palette" data-state={isOpen ? 'open' : 'closed'}>
            <div className="palette__scrim" onClick={onClose} aria-hidden="true" />
            <div
                ref={surfaceRef}
                role="dialog"
                aria-modal="true"
                aria-label="Search the site"
                className="palette__panel"
            >
                <Command label="Search the site" shouldFilter={false} loop className="palette__command">
                    <div className="palette-search">
                        <Search className="palette-search__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                        <Command.Input
                            ref={inputRef}
                            value={search}
                            onValueChange={setSearch}
                            placeholder="Find anything…"
                            className="palette-input"
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="off"
                            spellCheck={false}
                            enterKeyHint="go"
                            maxLength={120}
                            aria-label="Search the site"
                        />
                        <ToastBadge toast={toast} />
                        {search && !toast && (
                            <button type="button" onClick={() => setSearch('')} className="palette-icon-button" aria-label="Clear search">
                                <CircleX size={16} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        )}
                        {/* Pointer devices see the Esc key; touch gets a close button. */}
                        <button type="button" onClick={onClose} className="palette-close" aria-label="Close search">
                            <kbd className="palette-kbd palette-close__kbd" aria-hidden="true">Esc</kbd>
                            <X className="palette-close__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                    </div>

                    <FilterTabs activeFilter={activeFilter} onFilterChange={handleFilterChange} />

                    <Command.List ref={listRef} className="palette-list" aria-label="Search results">
                        <span ref={plateRef} className="palette-plate" aria-hidden="true" />
                        {!isSearching && !isBrowsing && (
                            <IdleState
                                recents={recents}
                                onQuerySelect={handleQuerySelect}
                                onClearRecents={clearRecents}
                                onRemoveRecent={removeRecent}
                                onSelect={handleSelectCommand}
                            />
                        )}

                        {isBrowsing && browseResults.length > 0 && (
                            <Group heading={activeLabel} items={browseResults} onSelect={handleSelectCommand} />
                        )}

                        {isSearching && searchResults.length > 0 && CATEGORY_ORDER.map((cat) => {
                            const items = groupedResults[cat]
                            if (!items || items.length === 0) return null
                            return (
                                <Group key={cat} heading={sentenceCase(cat)} items={items} onSelect={handleSelectCommand} withSegments />
                            )
                        })}

                        {isSearching && searchResults.length === 0 && (
                            <Command.Empty>
                                <EmptyState
                                    query={search}
                                    onClear={() => setSearch('')}
                                    onQuerySelect={handleQuerySelect}
                                />
                            </Command.Empty>
                        )}
                    </Command.List>

                    <div className={`palette-footer${isSearching || isBrowsing ? ' palette-footer--count' : ''}`}>
                        <span className="palette-footer__keys">
                            <span><kbd className="palette-kbd" data-key="up">↑</kbd><kbd className="palette-kbd" data-key="down">↓</kbd> Navigate</span>
                            <span><kbd className="palette-kbd" data-key="enter">↵</kbd> Open</span>
                            <span><kbd className="palette-kbd">Esc</kbd> Close</span>
                        </span>
                        <span aria-live="polite">
                            {isSearching || isBrowsing ? <><AnimatedNumber value={count} /> result{count !== 1 ? 's' : ''}</> : ''}
                        </span>
                    </div>
                </Command>
            </div>
        </div>
    )
}
CommandPalette.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
}
