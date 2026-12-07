// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// S1, wide screens (D-141): the eight sections in one centred pill, sized to its
// content. The lime mark under the current section is a single element that
// slides between links when the route changes (transform only, DOCK_MOTION.slide).
// Geometry is read from offsetLeft/offsetWidth in a layout effect and on resize
// (a ResizeObserver also catches the web-font swap), and written to CSS custom
// properties, so the slide never re-renders React.

import { useLayoutEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { NAV_PAGES, currentNavIndex } from './navPages'

function NavPill() {
    const { pathname } = useLocation()
    const current = currentNavIndex(pathname)
    const listRef = useRef(null)

    useLayoutEffect(() => {
        const list = listRef.current
        if (!list) return undefined

        const place = () => {
            const link = current >= 0 ? list.querySelectorAll('.nav-pill__link')[current] : null
            if (!link) {
                list.style.setProperty('--mark-o', '0')
                return
            }
            list.style.setProperty('--mark-x', `${link.offsetLeft + link.offsetWidth / 2}px`)
            list.style.setProperty('--mark-o', '1')
        }

        place()
        // Only animate once the first position is set, so the mark doesn't fly in
        // from the left edge on load.
        const frame = requestAnimationFrame(() => list.classList.add('is-ready'))
        const observer = new ResizeObserver(place)
        observer.observe(list)
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
        }
    }, [current])

    return (
        <nav className="nav-pill" aria-label="Main">
            <ul ref={listRef} className="nav-pill__list">
                {NAV_PAGES.map((page, index) => (
                    <li key={page.path}>
                        <Link
                            to={page.path}
                            className="nav-pill__link"
                            aria-current={index === current ? 'page' : undefined}
                        >
                            {page.name}
                        </Link>
                    </li>
                ))}
                <li className="nav-pill__mark" aria-hidden="true" />
            </ul>
        </nav>
    )
}

export default NavPill
