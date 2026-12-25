// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { useLocation } from 'react-router-dom'
import { siteStatus } from '../../data/siteStatus'
import Optional from '../Optional'
import AccountLink from '../controls/AccountLink'
import Anchor from '../controls/Anchor'
import SearchButton from '../controls/SearchButton'
import ThemeToggle from '../controls/ThemeToggle'
import useIdle from './useIdle'
import '../controls/controls.css'
import './layout.css'
import './stitched.css'

// Neither is part of the first paint, so both wait for an idle page (D-246).
const ScrollThread = lazy(() => import('./stitches').then((module) => ({ default: module.ScrollThread })))
const loadMenu = () => import('./PhoneMenu')
// A lazy component remembers a failed load, so the next press gets a new one.
const phoneMenu = () => lazy(loadMenu)

type NavItem = {
    label: string
    href: string
    /** Other addresses that belong to this item. */
    also?: RegExp
}

const ITEMS: NavItem[] = [
    { label: 'Projects', href: '/projects' },
    {
        label: 'Services',
        href: '/services',
        also: /^\/(booknow|frontend-development|backend-development|full-stack-development|ai-data-science-guidance)\/?$/,
    },
    { label: 'Journey', href: '/journey' },
    { label: 'Blog', href: '/blog' },
    { label: 'About', href: '/about' },
]

/** 'page' on the page itself, 'true' on a page under it. */
function currentState({ href, also }: NavItem, pathname: string): 'page' | 'true' | undefined {
    if (pathname.replace(/\/$/, '') === href) return 'page'
    return pathname.startsWith(`${href}/`) || also?.test(pathname) ? 'true' : undefined
}

/** One stitched line for the whole list: it slides to the link under the pointer and goes home. */
function useSlidingLine(pathname: string) {
    const list = useRef<HTMLUListElement>(null)
    const line = useRef<HTMLLIElement>(null)
    useEffect(() => {
        const ul = list.current!
        const move = (link: HTMLElement | null) => {
            const el = line.current!
            // Out of sight, it takes its new place without sliding there.
            const hidden = el.style.opacity !== '1'
            el.style.opacity = link ? '1' : '0'
            if (!link) return
            if (hidden) el.style.transition = 'none'
            el.style.width = `${link.offsetWidth}px`
            el.style.transform = `translateX(${link.offsetLeft}px)`
            if (hidden) {
                void el.offsetWidth
                el.style.transition = ''
            }
        }
        const home = () => move(ul.querySelector<HTMLElement>('[aria-current]'))
        const onOver = (event: Event) => {
            const link = (event.target as HTMLElement).closest('a')
            if (link) move(link)
        }
        home()
        const sizes = new ResizeObserver(home) // also when the font arrives
        sizes.observe(ul)
        ul.addEventListener('pointerover', onOver)
        ul.addEventListener('pointerleave', home)
        ul.addEventListener('focusin', onOver)
        ul.addEventListener('focusout', home)
        return () => {
            sizes.disconnect()
            ul.removeEventListener('pointerover', onOver)
            ul.removeEventListener('pointerleave', home)
            ul.removeEventListener('focusin', onOver)
            ul.removeEventListener('focusout', home)
        }
    }, [pathname])
    return { list, line }
}

/** Narrower screens have the menu button (stitched.css). */
function useNarrow() {
    const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 719.98px)').matches)
    useEffect(() => {
        const query = window.matchMedia('(max-width: 719.98px)')
        const update = () => setNarrow(query.matches)
        query.addEventListener('change', update)
        return () => query.removeEventListener('change', update)
    }, [])
    return narrow
}

/** On every page. Fixed, so pages keep their own scrolling and --chrome-h room. */
export default function Navbar() {
    const { pathname } = useLocation()
    const [open, setOpen] = useState(false)
    const button = useRef<HTMLButtonElement>(null)
    const { list, line } = useSlidingLine(pathname)
    const idle = useIdle()
    const narrow = useNarrow()
    const [Menu, setMenu] = useState(phoneMenu)
    const [failures, setFailures] = useState(0)
    const menuFailed = () => {
        setOpen(false)
        setMenu(phoneMenu)
        setFailures((count) => count + 1)
        if (open) toast.error(navigator.onLine === false ? 'You’re offline. The menu opens when you’re back.' : 'The menu couldn’t load. Every page is also in the footer.')
    }

    return (
        <>
            <header id="site-header" className="ds-bar">
                <div className="ds-bar__row">
                    <nav aria-label="Main">
                        <ul ref={list}>
                            <li>
                                <Anchor
                                    href="/"
                                    className="ds-nav-link ds-nav-link--name"
                                    aria-label="Gaurav, home"
                                    aria-current={pathname === '/' ? 'page' : undefined}
                                >
                                    Gaurav
                                </Anchor>
                            </li>
                            {ITEMS.map((item) => (
                                <li key={item.href} className="ds-bar__wide">
                                    <Anchor href={item.href} className="ds-nav-link" aria-current={currentState(item, pathname)}>
                                        {item.label}
                                    </Anchor>
                                </li>
                            ))}
                            <li ref={line} className="st-line ds-bar__wide" aria-hidden="true" />
                        </ul>
                    </nav>
                    <div className="ds-bar__controls">
                        <SearchButton />
                        <ThemeToggle />
                        <Anchor href={siteStatus.resumeUrl} external className="ds-nav-link ds-nav-link--alone ds-bar__wide">
                            Resume
                            <ArrowUpRight aria-hidden="true" className="ds-arrow-out" />
                        </Anchor>
                        <span className="ds-bar__wide"><AccountLink /></span>
                        <button
                            ref={button}
                            type="button"
                            className="st-menu-button"
                            aria-label={open ? 'Close menu' : 'Open menu'}
                            aria-expanded={open}
                            aria-controls="site-menu"
                            onPointerDown={() => { loadMenu().catch(() => {}) }}
                            onClick={() => setOpen((was) => !was)}
                        >
                            {/* Two loose stitches that pull tight into a cross. */}
                            <svg viewBox="0 0 28 28" aria-hidden="true"><line x1="4" y1="14" x2="24" y2="14" /><line x1="4" y1="14" x2="24" y2="14" /></svg>
                        </button>
                    </div>
                </div>
                <div className="st-sew" aria-hidden="true">
                    {idle ? <Optional><Suspense fallback={null}><ScrollThread /></Suspense></Optional> : null}
                </div>
            </header>
            {open || (idle && narrow && !failures) ? (
                <Optional key={failures} onFail={menuFailed}>
                    <Suspense fallback={null}>
                        <Menu open={open} setOpen={setOpen} button={button} pages={ITEMS.map((item) => ({ label: item.label, href: item.href, state: currentState(item, pathname) }))} />
                    </Suspense>
                </Optional>
            ) : null}
        </>
    )
}
