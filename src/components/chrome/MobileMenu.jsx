// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// S1, narrow screens (D-142): a drawer that slides in from the right under the
// top bar (the bar, with Resume and the close button, stays visible). About
// 68% of the width, capped for tablets. The eight sections are compact Geist
// rows with Lucide icons, led by the highlighted Recruiter view row (D-158);
// the current one carries the lime bar. Below a
// hairline: Search portfolio and the account.
// Always mounted and hidden with visibility, so opening and closing are
// transform/opacity transitions only: the backdrop fades, the drawer slides,
// the rows follow 24 ms apart. A tap on the backdrop, Esc or choosing a page
// closes it. Focus handling (trap, Esc, return to the button) lives in
// TopChrome, which owns the open state.

import { forwardRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PropTypes from 'prop-types'
import {
    ArrowRight,
    Briefcase,
    BriefcaseBusiness,
    FolderKanban,
    House,
    Layers,
    Mail,
    NotebookPen,
    Route,
    Search,
    UserRound,
} from 'lucide-react'
import { AccountRows } from './Account'
import { NAV_PAGES, currentNavIndex, openSearch, prefetchSearch } from './navPages'

const ICONS = {
    '/': House,
    '/about': UserRound,
    '/projects': FolderKanban,
    '/journey': Route,
    '/skills': Layers,
    '/services': BriefcaseBusiness,
    '/blog': NotebookPen,
    '/contact': Mail,
}

const MobileMenu = forwardRef(function MobileMenu({ id, open, onClose }, firstLinkRef) {
    const { pathname } = useLocation()
    const current = currentNavIndex(pathname)

    const searchFromMenu = () => {
        onClose()
        // After the menu's focus trap lets go, so the palette's trap takes over.
        requestAnimationFrame(openSearch)
    }

    return (
        <div id={id} className="mnav" data-open={open ? '' : undefined}>
            <div className="mnav__backdrop" onClick={onClose} aria-hidden="true" />
            <div className="mnav__panel">
                <nav aria-label="Main">
                    <ul className="mnav__list">
                        {/* Recruiter view (D-158): first and highlighted, the
                            same height as the other rows. */}
                        <li className="mnav__row" style={{ '--i': 0 }}>
                            <Link
                                ref={firstLinkRef}
                                to="/recruiter"
                                className="mnav__link mnav__link--recruiter"
                                aria-current={pathname.replace(/\/+$/, '') === '/recruiter' ? 'page' : undefined}
                                onClick={onClose}
                            >
                                <Briefcase size={18} strokeWidth={1.5} aria-hidden="true" />
                                <span>Recruiter view</span>
                                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" className="mnav__go" />
                            </Link>
                        </li>
                        {NAV_PAGES.map((page, index) => {
                            const Icon = ICONS[page.path]
                            return (
                                <li key={page.path} className="mnav__row" style={{ '--i': index + 1 }}>
                                    <Link
                                        to={page.path}
                                        className="mnav__link"
                                        aria-current={index === current ? 'page' : undefined}
                                        onClick={onClose}
                                    >
                                        <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                                        <span>{page.name}</span>
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </nav>
                <div className="mnav__tools mnav__row" style={{ '--i': NAV_PAGES.length + 1 }}>
                    <button
                        type="button"
                        className="mnav-tool"
                        onClick={searchFromMenu}
                        onTouchStart={prefetchSearch}
                        onFocus={prefetchSearch}
                        aria-haspopup="dialog"
                    >
                        <Search size={18} strokeWidth={1.5} aria-hidden="true" />
                        <span>Search portfolio</span>
                    </button>
                    <AccountRows onNavigate={onClose} />
                </div>
            </div>
        </div>
    )
})

MobileMenu.propTypes = {
    id: PropTypes.string.isRequired,
    open: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
}

export default MobileMenu
