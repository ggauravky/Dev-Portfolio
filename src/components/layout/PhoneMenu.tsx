// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The phone menu (D-246): a cloth that drops from the header with the pages sewn
// onto it. Choosing a page runs the thread back to its knot, changes the page
// behind the cloth and lifts it. menuMotion.ts moves everything.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent, RefObject } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { siteStatus } from '../../data/siteStatus'
import useAuth from '../../hooks/useAuth'
import { prefersReducedMotion } from '../../lib/motion'
import { preloadRoute } from '../../lib/routeChunks'
import { hasSessionHint } from '../../utils/sessionHint'
import { OPEN_CHAT_EVENT } from '../chat/chatEvents'
import Anchor from '../controls/Anchor'
import StitchCursor from './StitchCursor'
import { createMenuMotion } from './menuMotion'
import type { MenuMotion } from './menuMotion'

/** The menu and its button are for narrower screens (stitched.css). */
const WIDE = '(min-width: 720px)'
/** How long the cloth waits for a slow page before the page's own loading state shows. */
const PAGE_WAIT = 600

type MenuPage = { label: string; href: string; state?: 'page' | 'true' }
/** Where focus goes when the menu closes. */
type Focus = 'button' | 'page' | 'none'

type PhoneMenuProps = {
    open: boolean
    setOpen: (open: boolean) => void
    pages: MenuPage[]
    button: RefObject<HTMLButtonElement>
}

const wait = (ms: number) => new Promise((resolve) => { window.setTimeout(resolve, ms) })
const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

/** Everything Tab can reach while the menu is open: the header and the menu. */
const reachable = () => [...document.querySelectorAll<HTMLElement>('#site-header :is(a, button), #site-menu :is(a, button)')]
    .filter((el) => el.getClientRects().length > 0)

/**
 * Keeps the page out of reach behind the menu. The browser restyles the whole page
 * for this (100ms on a slow phone), so it waits until the menu is still; until
 * then the shield takes the taps and Tab stays in the menu.
 */
const lockPage = (locked: boolean) => {
    const page = document.getElementById('main-content')
    if (page && page.inert !== locked) page.inert = locked
}

export default function PhoneMenu({ open, setOpen, pages, button }: PhoneMenuProps) {
    const location = useLocation()
    const navigate = useNavigate()
    const { isAuthenticated, sessionResolved, openAuthDialog } = useAuth()
    const signedIn = isAuthenticated || (!sessionResolved && hasSessionHint())
    const [chosen, setChosen] = useState<string | null>(null)

    const menu = useRef<HTMLDivElement>(null)
    const inner = useRef<HTMLDivElement>(null)
    const hem = useRef<SVGPathElement>(null)
    const thread = useRef<SVGPathElement>(null)
    const cursor = useRef<HTMLElement>(null)
    const extra = useRef<HTMLDivElement>(null)
    const stops = useRef<(HTMLAnchorElement | null)[]>([])
    const knots = useRef<(SVGCircleElement | null)[]>([])
    const motion = useRef<MenuMotion | null>(null)
    const picks = useRef(0)
    const openNow = useRef(false)
    const focusNext = useRef<Focus>('button')
    const instant = useRef(false)

    const close = useCallback((focus: Focus, atOnce = false) => {
        focusNext.current = focus
        instant.current = atOnce
        setOpen(false)
    }, [setOpen])

    // The path is worked out while the page is idle, and again when sizes change.
    useLayoutEffect(() => {
        const engine = createMenuMotion({
            menu: menu.current!, inner: inner.current!, hem: hem.current!, thread: thread.current!, cursor: cursor.current!,
            button: button.current!, extra: extra.current!, onStill: lockPage, stops: stops.current as HTMLAnchorElement[], knots: knots.current as SVGCircleElement[],
        })
        motion.current = engine
        if (button.current?.getAttribute('aria-expanded') === 'true') engine.measure() // pressed before it had loaded
        menu.current!.inert = true
        const sizes = new ResizeObserver(() => engine.measure())
        sizes.observe(inner.current!)
        sizes.observe(menu.current!)
        document.fonts?.ready.then(() => engine.measure())
        // Showing the menu restyles everything in it (45ms on a slow phone), so that starts when
        // the finger lands. Nothing is seen: the cloth is still rolled up. No tap, no change.
        const cool = () => {
            if (openNow.current) return
            menu.current!.inert = true
            menu.current!.style.visibility = 'hidden'
        }
        let cooling = 0
        const warm = () => {
            if (openNow.current || menu.current!.style.visibility === 'visible') return
            menu.current!.inert = false
            menu.current!.style.visibility = 'visible'
            window.clearTimeout(cooling)
            cooling = window.setTimeout(cool, 700)
        }
        const tapped = () => window.clearTimeout(cooling)
        const opener = button.current!
        opener.addEventListener('pointerdown', warm)
        opener.addEventListener('click', tapped)
        const wide = window.matchMedia(WIDE)
        const onWide = () => { if (wide.matches && openNow.current) close('none', true) }
        wide.addEventListener('change', onWide)
        return () => {
            sizes.disconnect()
            window.clearTimeout(cooling)
            opener.removeEventListener('pointerdown', warm)
            opener.removeEventListener('click', tapped)
            wide.removeEventListener('change', onWide)
            engine.destroy()
        }
    }, [button, close])

    useLayoutEffect(() => {
        const was = openNow.current
        openNow.current = open
        if (was === open) return undefined
        document.documentElement.classList.toggle('menu-open', open)
        menu.current!.inert = !open
        motion.current?.set(open, instant.current)
        instant.current = false
        if (!open) {
            setChosen(null)
            if (focusNext.current === 'button') button.current?.focus({ preventScroll: true })
            if (focusNext.current === 'page') {
                lockPage(false)
                document.getElementById('main-content')?.focus({ preventScroll: true })
            }
            focusNext.current = 'button'
            picks.current += 1 // a page still on its way was called off
        }
        return undefined
    }, [open, button])

    // Never leave the page locked, however the menu goes away.
    useEffect(() => () => {
        document.documentElement.classList.remove('menu-open')
        lockPage(false)
    }, [])

    // Any page change closes it: a chosen page, the name, or the back button.
    const shown = useRef(location)
    useLayoutEffect(() => {
        if (shown.current === location) return
        shown.current = location
        if (openNow.current) close('page')
    }, [location, close])

    useEffect(() => {
        if (!open) return undefined
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault()
                close('button')
            } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                close('button')
            } else if (event.key === 'Tab') {
                const all = reachable()
                const at = all.indexOf(document.activeElement as HTMLElement)
                const leaving = event.shiftKey ? at <= 0 : at === -1 || at === all.length - 1
                if (!leaving) return
                event.preventDefault()
                all[event.shiftKey ? all.length - 1 : 0]?.focus()
            }
        }
        // Search and the assistant open over the page, not over the menu.
        const makeWay = () => close('button')
        document.addEventListener('keydown', onKeyDown)
        window.addEventListener('open-command-palette', makeWay)
        window.addEventListener(OPEN_CHAT_EVENT, makeWay)
        return () => {
            document.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('open-command-palette', makeWay)
            window.removeEventListener(OPEN_CHAT_EVENT, makeWay)
        }
    }, [open, close])

    const choose = async (event: MouseEvent, index: number) => {
        if (!plainClick(event)) return // a new tab, as anywhere else
        event.preventDefault()
        const { href } = pages[index]
        const pick = picks.current += 1
        const loaded = preloadRoute(href)
        setChosen(href)
        await motion.current?.pick(index)
        await Promise.race([loaded, wait(PAGE_WAIT)])
        if (pick !== picks.current) return // closed, or another page was chosen
        const here = window.location.pathname.replace(/\/$/, '') === href
        lockPage(false)
        if (here) window.scrollTo({ top: 0, behavior: 'instant' })
        navigate(href, { replace: here })
    }

    return (
        <>
            {/* Always here: adding it on opening would restyle the page too. */}
            <div className="st-shield" />
            <div ref={menu} id="site-menu" className="st-menu">
                <div className="st-menu__cloth">
                    <div ref={inner} className="st-menu__inner">
                        <svg className="st-menu__route" aria-hidden="true">
                            <path ref={thread} />
                            {pages.map(({ href, state }, i) => (
                                <circle key={href} ref={(el) => { knots.current[i] = el }} r="4.5" data-here={(chosen ? chosen === href : Boolean(state)) || undefined} />
                            ))}
                        </svg>
                        <StitchCursor ref={cursor} className="st-cursor--menu" />
                        <nav aria-label="Menu">
                            {pages.map(({ label, href, state }, i) => (
                                <a
                                    key={href}
                                    ref={(el) => { stops.current[i] = el }}
                                    href={href}
                                    className="st-stop"
                                    aria-current={state}
                                    data-here={(chosen ? chosen === href : Boolean(state)) || undefined}
                                    onClick={(event) => { void choose(event, i) }}
                                    onPointerDown={() => { void preloadRoute(href) }}
                                >
                                    <b>{label}</b>
                                    <span aria-hidden="true">You are here</span>
                                </a>
                            ))}
                        </nav>
                        <div ref={extra} className="st-menu__extra">
                            <Anchor href={siteStatus.resumeUrl} external className="st-pill st-pill--solid">
                                Resume <ArrowUpRight aria-hidden="true" />
                            </Anchor>
                            {signedIn
                                ? <Anchor href="/my-activity" className="st-pill">My activity</Anchor>
                                : <button type="button" className="st-pill" onClick={() => { close('button', prefersReducedMotion()); openAuthDialog({ reason: 'navbar' }) }}>Sign in</button>}
                        </div>
                    </div>
                </div>
                <svg className="st-menu__hem" aria-hidden="true"><path ref={hem} /></svg>
            </div>
        </>
    )
}
