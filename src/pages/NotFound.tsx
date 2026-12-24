// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// The 404 inside the app. A wrong address opened directly gets public/404.html,
// with a real 404 status: keep the two in step.

import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import useSEO from '../hooks/useSEO'
import { NOT_FOUND_SEO } from '../lib/seo'
import { closestPage, readablePath } from '../lib/closestPage'
import type { PageEntry } from '../lib/closestPage'
import { pageList } from '../lib/pageList'
import { openSearch, prefetchSearch } from '../lib/siteSearch'
import EmailAction from '../components/controls/EmailAction'
import Anchor from '../components/controls/Anchor'
import TextLink from '../components/controls/TextLink'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import './NotFound.css'

const PAGES: PageEntry[] = pageList()
const MORE = [['/services', 'Services'], ['/journey', 'Journey'], ['/about', 'About'], ['/#skills', 'Skills']]

/** A running stitch that stops halfway, its thread left loose. */
const Thread = () => (
    <div className="nf-thread" aria-hidden="true">
        <span />
        <svg viewBox="0 0 64 40" width="64" height="40"><path d="M0 8h8c18 0 34 4 34 15s-16 11-16 2 14-11 24-2 8 14 12 15" /></svg>
    </div>
)

export default function NotFound() {
    const { pathname } = useLocation()
    const rail = useRef<HTMLParagraphElement>(null)
    const closest = closestPage(pathname, PAGES)
    useSEO(NOT_FOUND_SEO)

    // D-164: listens while this page is mounted; loads nothing more until used.
    useEffect(() => {
        let alive = true
        let destroy: (() => void) | null = null
        import('../eggs/found/index.js')
            .then(({ mountFound }) => {
                if (alive) destroy = mountFound({ rail: rail.current })
            })
            .catch(() => {})
        return () => {
            alive = false
            destroy?.()
        }
    }, [])

    return (
        <Page>
            <BackRow href="/" label="Home" />
            <Thread />
            <header className="ds-page-head ds-inset">
                <p ref={rail} className="ds-page-head__count nf-rail">404</p>
                <h1>No page at this address.</h1>
                <p className="nf-path" translate="no">{readablePath(pathname)}</p>
                <p className="nf-closest">
                    {closest ? <>Did you mean <TextLink href={closest.path}>{closest.title}</TextLink>?</> : 'It may have moved, or the link has a typo.'}
                </p>
            </header>
            <nav className="nf-links ds-inset" aria-label="Other pages">
                <ul>
                    <li><Link to="/" className="ds-quiet-link">Home</Link></li>
                    <li><Link to="/projects" className="ds-quiet-link">Projects</Link></li>
                    <li><Link to="/blog" className="ds-quiet-link">Blog</Link></li>
                    <li><button type="button" className="ds-quiet-link" onClick={openSearch} onPointerEnter={prefetchSearch} onFocus={prefetchSearch}>Find</button></li>
                </ul>
                <ul>{MORE.map(([href, label]) => <li key={label}><Anchor href={href} className="ds-quiet-link">{label}</Anchor></li>)}<li><EmailAction variant="compact" label="Email me" /></li></ul>
            </nav>
        </Page>
    )
}
