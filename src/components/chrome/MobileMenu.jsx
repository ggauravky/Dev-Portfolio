// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// S1, narrow screens (D-141): the menu drops under the bar as a panel over a
// dimmed backdrop (a tap on the backdrop closes it). The eight sections are set
// in Fraunces with their mono index, hairlines between them, the current one
// marked in lime; below them site search and the account.
// Always mounted and hidden with visibility, so opening and closing are
// opacity/transform transitions only: the backdrop fades, the panel settles
// 8px, the rows follow 24 ms apart. Focus handling (trap, Esc, return to the
// button) lives in TopChrome, which owns the open state.

import { forwardRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PropTypes from 'prop-types'
import { Search } from 'lucide-react'
import { AccountRows } from './Account'
import { NAV_PAGES, currentNavIndex, openSearch, prefetchSearch } from './navPages'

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
                    <ol className="mnav__list">
                        {NAV_PAGES.map((page, index) => (
                            <li key={page.path} className="mnav__row" style={{ '--i': index }}>
                                <Link
                                    ref={index === 0 ? firstLinkRef : undefined}
                                    to={page.path}
                                    className="mnav__link"
                                    aria-current={index === current ? 'page' : undefined}
                                    onClick={onClose}
                                >
                                    <span className="mnav__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                                    <span className="mnav__name">{page.name}</span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                </nav>
                <div className="mnav__tools mnav__row" style={{ '--i': NAV_PAGES.length }}>
                    <button
                        type="button"
                        className="mnav-tool"
                        onClick={searchFromMenu}
                        onTouchStart={prefetchSearch}
                        onFocus={prefetchSearch}
                        aria-haspopup="dialog"
                    >
                        <Search size={18} strokeWidth={1.5} aria-hidden="true" />
                        <span>Search the site</span>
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
