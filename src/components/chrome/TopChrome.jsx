// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// S1 chrome (D-141): one compact fixed bar, always visible.
// - Wide: the name on the left, the eight-section pill in the centre, and
//   Search, Resume and the account on the right.
// - Narrow: "Gaurav" on the left, Resume and the menu button on the right. The
//   menu (MobileMenu) is a drawer from the right, under the bar, holding the
//   sections, site search and the account.
// The site assistant is not in the bar: it is the floating Ask pill at the
// bottom centre (FloatingAsk, mounted by App).
// The switch is one content-based breakpoint, 1200px (see TopChrome.css):
// below it the name, the pill and the tools no longer fit on one row.
// Both layouts are in the DOM and CSS shows one, so nothing swaps after boot.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PropTypes from 'prop-types'
import { ArrowUpRight, Search } from 'lucide-react'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { siteStatus } from '../../data/siteStatus'
import RowArrow, { sendArrow } from '../ui/RowArrow'
import { AccountSlot } from './Account'
import MobileMenu from './MobileMenu'
import NavPill from './NavPill'
import { SHORTCUT_LABEL, openSearch, prefetchSearch } from './navPages'
import './TopChrome.css'

// Keep in step with the wide breakpoint in TopChrome.css.
const WIDE_QUERY = '(min-width: 1200px)'
const MENU_ID = 'mobile-menu'

function ResumeLink({ className }) {
    const arrowRef = useRef(null)
    return (
        <a
            href={siteStatus.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={className}
            aria-label="Resume (PDF, opens in a new tab)"
            // D-148: the arrow makes its trip as the PDF opens.
            onClick={() => sendArrow(arrowRef.current, 'ne')}
        >
            <span>Resume</span>
            <RowArrow ref={arrowRef} dir="ne" className="chrome-resume__arrow" glyph={<ArrowUpRight size={14} strokeWidth={1.5} />} />
        </a>
    )
}

ResumeLink.propTypes = { className: PropTypes.string }

function TopChrome() {
    const { pathname } = useLocation()
    const [menuOpen, setMenuOpen] = useState(false)
    const headerRef = useRef(null)
    const menuButtonRef = useRef(null)
    const firstLinkRef = useRef(null)

    const closeMenu = useCallback(() => setMenuOpen(false), [])

    // The trap spans the whole header, so the close button stays reachable.
    useFocusTrap(headerRef, menuOpen, {
        onEscape: closeMenu,
        initialFocusRef: firstLinkRef,
        returnFocusTo: menuButtonRef.current,
        deferFocus: true,
    })

    useEffect(() => setMenuOpen(false), [pathname])

    // Crossing into the wide layout closes the menu (its button is gone there).
    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined
        const mql = window.matchMedia(WIDE_QUERY)
        const onChange = () => {
            if (mql.matches) setMenuOpen(false)
        }
        mql.addEventListener('change', onChange)
        return () => mql.removeEventListener('change', onChange)
    }, [])

    // While the menu is open the page behind it doesn't scroll, and the
    // floating Ask pill knows to step aside.
    useEffect(() => {
        if (!menuOpen) return undefined
        const root = document.documentElement
        root.dataset.navOpen = ''
        root.style.overflow = 'hidden'
        return () => {
            delete root.dataset.navOpen
            root.style.overflow = ''
        }
    }, [menuOpen])

    // A hairline under the bar once the page has scrolled under it. Written to
    // the element directly: one attribute flip, no React render on scroll.
    useEffect(() => {
        const header = headerRef.current
        if (!header) return undefined
        let frame = 0
        const update = () => {
            frame = 0
            header.toggleAttribute('data-scrolled', window.scrollY > 4)
        }
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update)
        }
        update()
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('scroll', onScroll)
        }
    }, [])

    return (
        <header ref={headerRef} id="site-header" className="chrome" data-menu-open={menuOpen ? '' : undefined}>
            <div className="chrome-bar">
                <Link to="/" className="chrome-wordmark" aria-label="Gaurav Kumar Yadav, home">
                    <span className="chrome-wordmark__full">Gaurav Kumar Yadav</span>
                    <span className="chrome-wordmark__short" aria-hidden="true">Gaurav</span>
                </Link>

                <div className="chrome-center">
                    <NavPill />
                </div>

                <div className="chrome-tools chrome-tools--wide">
                    <button
                        type="button"
                        className="chrome-action"
                        onClick={openSearch}
                        onPointerEnter={prefetchSearch}
                        onFocus={prefetchSearch}
                        aria-keyshortcuts="Control+K Meta+K"
                        aria-haspopup="dialog"
                    >
                        <Search size={16} strokeWidth={1.5} aria-hidden="true" />
                        <span className="chrome-action__label">Search</span>
                        <kbd className="chrome-kbd" aria-hidden="true">{SHORTCUT_LABEL}</kbd>
                    </button>
                    <ResumeLink className="chrome-action" />
                    <AccountSlot />
                </div>

                <div className="chrome-tools chrome-tools--narrow">
                    <ResumeLink className="chrome-action" />
                    <button
                        ref={menuButtonRef}
                        type="button"
                        className="chrome-burger"
                        onClick={() => setMenuOpen((value) => !value)}
                        aria-expanded={menuOpen}
                        aria-controls={MENU_ID}
                        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    >
                        {/* Two hairlines that turn into an X (transform only). */}
                        <span className="chrome-burger__line" aria-hidden="true" />
                        <span className="chrome-burger__line" aria-hidden="true" />
                    </button>
                </div>
            </div>

            <MobileMenu ref={firstLinkRef} id={MENU_ID} open={menuOpen} onClose={closeMenu} />
        </header>
    )
}

export default TopChrome
