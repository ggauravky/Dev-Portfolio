// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { siteStatus } from '../../data/siteStatus'
import AccountLink from '../controls/AccountLink'
import Anchor from '../controls/Anchor'
import SearchButton from '../controls/SearchButton'
import ThemeToggle from '../controls/ThemeToggle'
import '../controls/controls.css'
import './layout.css'

type NavItem = {
    label: string
    href: string
    /** Also shown below 640px. The others are in search and the footer. */
    phone?: boolean
    /** Other addresses that belong to this item. */
    also?: RegExp
}

const ITEMS: NavItem[] = [
    { label: 'Projects', href: '/projects', phone: true },
    {
        label: 'Services',
        href: '/services',
        phone: true,
        also: /^\/(booknow|frontend-development|backend-development|full-stack-development|ai-data-science-guidance)\/?$/,
    },
    { label: 'Journey', href: '/journey' },
    { label: 'Blog', href: '/blog', phone: true },
    { label: 'About', href: '/about' },
]

/** 'page' on the page itself, 'true' on a page under it. */
function currentState({ href, also }: NavItem, pathname: string): 'page' | 'true' | undefined {
    if (pathname.replace(/\/$/, '') === href) return 'page'
    return pathname.startsWith(`${href}/`) || also?.test(pathname) ? 'true' : undefined
}

/** On every page. Fixed, so pages keep their own scrolling and --chrome-h room. */
export default function Navbar() {
    const { pathname } = useLocation()
    const topRef = useRef<HTMLSpanElement>(null)
    const [scrolled, setScrolled] = useState(false)

    // The marker is the page's first 8px: once it leaves, the bar gets its line.
    useEffect(() => {
        if (!topRef.current || !('IntersectionObserver' in window)) return
        const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting))
        observer.observe(topRef.current)
        return () => observer.disconnect()
    }, [])

    return (
        <>
            <span ref={topRef} className="ds-scroll-mark" aria-hidden="true" />
            <header id="site-header" className="ds-bar" data-scrolled={scrolled || undefined}>
                <div className="ds-bar__row">
                    <nav aria-label="Main">
                        <ul>
                            <li className="ds-bar__wide">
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
                                <li key={item.href} className={item.phone ? undefined : 'ds-bar__wide'}>
                                    <Anchor href={item.href} className="ds-nav-link" aria-current={currentState(item, pathname)}>
                                        {item.label}
                                    </Anchor>
                                </li>
                            ))}
                        </ul>
                    </nav>
                    <div className="ds-bar__controls">
                        <SearchButton />
                        <ThemeToggle />
                        <Anchor href={siteStatus.resumeUrl} external className="ds-nav-link ds-bar__resume">
                            Resume
                            <ArrowUpRight aria-hidden="true" className="ds-arrow-out" />
                        </Anchor>
                        <AccountLink />
                    </div>
                </div>
            </header>
        </>
    )
}
