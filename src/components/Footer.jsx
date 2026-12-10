// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// S4 — live colophon footer (DESIGN.md "Signature layer"), site-wide.
// Lucknow time (ticks per minute, no rAF), availability and "currently building"
// from siteStatus, GitHub activity (the last-known-good value shared with the
// hero, D-094), copy-email with a toast, a big wordmark and
// back-to-top. It is also where signed-out visitors find "Sign in" (D-002).

import { useRef } from 'react'
import RowArrow, { sendArrow } from './ui/RowArrow'
import LiveDot from './ui/LiveDot'
import PropTypes from 'prop-types'
import toast from 'react-hot-toast'
import useAuth from '../hooks/useAuth'
import { useMagnetic } from '../hooks/useMagnetic'
import TextLink from './ui/TextLink'
import { siteStatus, isAvailable } from '../data/siteStatus'
import { timeFormat, formatGitHubStat, useLucknowTime, useGitHubActivity } from '../lib/liveStatus'
import { prefersReducedMotion } from '../lib/motion'
import './Footer.css'

// Main sections first, labelled with each page's own name (keep in step with
// NAV in scripts/route-heads.js).
const PAGE_LINKS = [
    { name: 'Home', path: '/' },
    { name: 'Projects', path: '/projects' },
    { name: 'About', path: '/about' },
    { name: 'Skills', path: '/skills' },
    { name: 'Journey', path: '/journey' },
    { name: 'Engineering Notes', path: '/blog' },
    { name: 'Contact', path: '/contact' },
    { name: 'Services', path: '/services' },
    { name: 'Updates', path: '/updates' },
]

const LEGAL_LINKS = [
    { name: 'Privacy Policy', path: '/privacy' },
    { name: 'Terms of Service', path: '/terms' },
    { name: 'Refund Policy', path: '/refund' },
]

function LinkList({ links }) {
    return (
        <ul>
            {links.map((link) => (
                <li key={link.path}>
                    <TextLink to={link.path} tone="muted" className="footer-link">{link.name}</TextLink>
                </li>
            ))}
        </ul>
    )
}

LinkList.propTypes = {
    links: PropTypes.arrayOf(PropTypes.shape({ name: PropTypes.string, path: PropTypes.string })).isRequired,
}

// The address may break only before the "@" (a <wbr>), never mid-domain.
const emailAt = siteStatus.email.indexOf('@')
const emailLocal = emailAt > 0 ? siteStatus.email.slice(0, emailAt) : siteStatus.email
const emailDomain = emailAt > 0 ? siteStatus.email.slice(emailAt) : ''

const copyEmail = async () => {
    try {
        await navigator.clipboard.writeText(siteStatus.email)
        toast.success('Email copied')
    } catch {
        toast.error(`Couldn't copy. The address is ${siteStatus.email}`)
    }
}

const backToTop = (event) => {
    // D-148: the arrow leaves upward with the page and comes back in.
    sendArrow(event.currentTarget.querySelector('.row-arrow'), 'n')
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    document.getElementById('main-content')?.focus({ preventScroll: true })
}

// Last-known-good value (D-094): the stored copy or the seed. With no real value
// at all the stat is omitted and the row is just the profile link.
function GitHubLine({ text }) {
    return (
        <>
            {text ? <span className="colophon__gh-stat">{text}</span> : null}
            <TextLink href={siteStatus.links.github} external tone="muted">github.com/ggauravky</TextLink>
        </>
    )
}

GitHubLine.propTypes = {
    text: PropTypes.string,
}

function Footer() {
    const { isAuthenticated, openAuthDialog } = useAuth()
    const now = useLucknowTime()
    const github = formatGitHubStat(useGitHubActivity())
    const available = isAvailable()
    const building = siteStatus.currentlyBuilding
    // Back to top leans toward the pointer; the button's hit box stays put (D-168).
    const topRef = useRef(null)
    const topLabelRef = useRef(null)
    useMagnetic(topRef, { max: 3, strength: 0.15, target: topLabelRef })

    return (
        <footer className="colophon" aria-labelledby="colophon-title">
            <div className="colophon__wrap">
                <h2 id="colophon-title" className="sr-only">Colophon</h2>

                <div className="colophon__grid">
                    <dl className="colophon__facts">
                        <div>
                            <dt>Local time</dt>
                            <dd>
                                <time dateTime={now.toISOString()}>{timeFormat.format(now)}</time> in Lucknow (IST)
                            </dd>
                        </div>
                        {siteStatus.availability ? (
                            <div>
                                <dt>Status</dt>
                                <dd className="colophon__status">
                                    {available
                                        ? <LiveDot className="colophon__dot is-live" />
                                        : <span className="colophon__dot" aria-hidden="true" />}
                                    {siteStatus.availability.label}
                                </dd>
                            </div>
                        ) : null}
                        {building ? (
                            <div>
                                <dt>Building</dt>
                                <dd>
                                    {building.href
                                        ? <TextLink to={building.href}>{building.title}</TextLink>
                                        : building.title}
                                </dd>
                            </div>
                        ) : null}
                        <div>
                            <dt>GitHub</dt>
                            <dd aria-live="polite"><GitHubLine text={github} /></dd>
                        </div>
                        <div>
                            <dt>Email</dt>
                            <dd className="colophon__email">
                                <TextLink href={`mailto:${siteStatus.email}`} translate="no">{emailLocal}<wbr />{emailDomain}</TextLink>
                                <button type="button" className="colophon__copy" onClick={copyEmail} data-cursor="Copy" aria-label="Copy email address">
                                    Copy
                                </button>
                            </dd>
                        </div>
                    </dl>

                    <nav aria-labelledby="footer-pages" className="colophon__col colophon__col--pages">
                        <h3 id="footer-pages" className="footer-heading">Pages</h3>
                        <div className="footer-pages">
                            <LinkList links={PAGE_LINKS} />
                        </div>
                    </nav>

                    <div className="colophon__col">
                        <section aria-labelledby="footer-legal">
                            <h3 id="footer-legal" className="footer-heading">Legal</h3>
                            <LinkList links={LEGAL_LINKS} />
                        </section>
                        <section aria-labelledby="footer-account" className="colophon__account">
                            <h3 id="footer-account" className="footer-heading">Account</h3>
                            <ul>
                                <li>
                                    {isAuthenticated ? (
                                        <TextLink to="/my-activity" tone="muted" className="footer-link">My activity</TextLink>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => openAuthDialog({ reason: 'navbar' })}
                                            className="footer-link text-link text-link--muted"
                                        >
                                            <span className="text-link__label">Sign in</span>
                                        </button>
                                    )}
                                </li>
                            </ul>
                        </section>
                        {/* Professional links (D-158): the Recruiter view and the resume. */}
                        <section aria-labelledby="footer-hiring" className="colophon__account">
                            <h3 id="footer-hiring" className="footer-heading">Hiring</h3>
                            <ul>
                                <li>
                                    <TextLink to="/recruiter" tone="muted" className="footer-link">Recruiter view</TextLink>
                                </li>
                                <li>
                                    <TextLink href={siteStatus.resumeUrl} external tone="muted" className="footer-link" aria-label="Resume (PDF, opens in a new tab)">
                                        Resume
                                    </TextLink>
                                </li>
                            </ul>
                        </section>
                    </div>
                </div>

                <p className="colophon__mark" aria-hidden="true" translate="no">Gaurav Kumar Yadav</p>

                <div className="colophon__base">
                    <div>
                        <p>© 2026 Gaurav Kumar Yadav. All rights reserved.</p>
                        <p>
                            Designed &amp; developed by{' '}
                            <TextLink to="/admin" tone="muted">Gaurav Kumar Yadav</TextLink>
                            . Set in Fraunces, Geist and Geist Mono.
                        </p>
                    </div>
                    <button ref={topRef} type="button" onClick={backToTop} className="footer-link text-link text-link--muted">
                        <span ref={topLabelRef} className="text-link__label">Back to top <RowArrow dir="n" glyph="↑" /></span>
                    </button>
                </div>
            </div>
        </footer>
    )
}

export default Footer
