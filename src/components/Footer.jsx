// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// S4 — the closing chapter (D-175), site-wide. Read top to bottom like the last
// page of a book: an invitation (availability, email, the contact disc), the
// index (Explore / Elsewhere / Information), what is live right now (GitHub,
// Lucknow time), then the signature and the colophon line.
// - Compact by design: shorter than the D-166 footer at every width.
// - Live parts are isolated: the clock re-renders only itself, the GitHub
//   pulse only when the shared store changes (D-094). No polling of its own.
// - One entrance, once, the first time it scrolls into view (never when it is
//   already on screen at load, never under reduced motion). Content is visible
//   by default: the animation only holds its own first frame (fill backwards).
// - The floating Ask pill parks above it instead of covering it
//   (TopChrome.css, scroll-driven, no JS).
// It is also where signed-out visitors find "Sign in" (D-002) and where the
// owner's name leads to /admin.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import toast from 'react-hot-toast'
import { ArrowUpRight, Copy } from 'lucide-react'
import RowArrow, { sendArrow } from './ui/RowArrow'
import LiveDot from './ui/LiveDot'
import CheckDraw from './ui/CheckDraw'
import useAuth from '../hooks/useAuth'
import { useMagnetic } from '../hooks/useMagnetic'
import TextLink from './ui/TextLink'
import FooterClock from './footer/FooterClock'
import GitHubPulse from './footer/GitHubPulse'
import { siteStatus, isAvailable } from '../data/siteStatus'
import { EASE_ENTER_CSS, MOTION, SPRING_CSS, SPRING_DURATION, STAGGER, prefersReducedMotion, revealKeyframes } from '../lib/motion'
import './Footer.css'

// Each page labelled with its own name (keep in step with NAV in
// scripts/route-heads.js).
const EXPLORE = [
    { name: 'Home', path: '/' },
    { name: 'Projects', path: '/projects' },
    { name: 'About', path: '/about' },
    { name: 'Skills', path: '/skills' },
    { name: 'Journey', path: '/journey' },
    { name: 'Engineering Notes', path: '/blog' },
    { name: 'Services', path: '/services' },
    { name: 'Updates', path: '/updates' },
    { name: 'Contact', path: '/contact' },
]

const ELSEWHERE = [
    { name: 'GitHub', href: siteStatus.links.github },
    { name: 'LinkedIn', href: siteStatus.links.linkedin },
    { name: 'LeetCode', href: siteStatus.links.leetcode },
    { name: 'CodeChef', href: siteStatus.links.codechef },
    { name: 'Resume', href: siteStatus.resumeUrl, label: 'Resume (PDF, opens in a new tab)' },
]

const LEGAL = [
    { name: 'Privacy Policy', path: '/privacy' },
    { name: 'Terms of Service', path: '/terms' },
    { name: 'Refund Policy', path: '/refund' },
]

// The address may break only before the "@" (a <wbr>), never mid-domain.
const emailAt = siteStatus.email.indexOf('@')
const emailLocal = emailAt > 0 ? siteStatus.email.slice(0, emailAt) : siteStatus.email
const emailDomain = emailAt > 0 ? siteStatus.email.slice(emailAt) : ''

const COPIED_MS = 2200
const SIGNATURE = ['Gaurav', 'Kumar', 'Yadav']

function CopyEmail() {
    const [copied, setCopied] = useState(false)
    const timer = useRef(0)
    useEffect(() => () => window.clearTimeout(timer.current), [])
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(siteStatus.email)
            setCopied(true)
            window.clearTimeout(timer.current)
            timer.current = window.setTimeout(() => setCopied(false), COPIED_MS)
        } catch {
            toast.error(`Couldn't copy. The address is ${siteStatus.email}`)
        }
    }
    return (
        <>
            <button
                type="button"
                className="cta__copy"
                onClick={copy}
                data-cursor="Copy"
                data-copied={copied ? '' : undefined}
                aria-label={copied ? 'Email address copied' : 'Copy email address'}
            >
                <span className="cta__copy-face" aria-hidden="true">
                    <Copy size={14} strokeWidth={1.5} />
                    Copy
                </span>
                <span className="cta__copy-face cta__copy-face--done" aria-hidden="true">
                    <CheckDraw on={copied} size={14} />
                    Copied
                </span>
            </button>
            <span className="sr-only" role="status">{copied ? 'Email address copied' : ''}</span>
        </>
    )
}

function LinkList({ links }) {
    return (
        <ul>
            {links.map((link) => (
                <li key={link.path || link.href}>
                    {link.path ? (
                        <TextLink to={link.path} tone="muted" className="footer-link">{link.name}</TextLink>
                    ) : (
                        <TextLink href={link.href} external tone="muted" className="footer-link" aria-label={link.label}>
                            {link.name}
                        </TextLink>
                    )}
                </li>
            ))}
        </ul>
    )
}

LinkList.propTypes = {
    links: PropTypes.arrayOf(PropTypes.shape({
        name: PropTypes.string.isRequired,
        path: PropTypes.string,
        href: PropTypes.string,
        label: PropTypes.string,
    })).isRequired,
}

const backToTop = (event) => {
    // D-148: the arrow leaves upward with the page and comes back in.
    sendArrow(event.currentTarget.querySelector('.row-arrow'), 'n')
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    document.getElementById('main-content')?.focus({ preventScroll: true })
}

/**
 * One staggered entrance, the first time the footer scrolls into view.
 * Blocks ([data-enter]) rise 16px in reading order; the signature's words
 * rise out of their line ([data-word]); the disc settles on the spring.
 */
function useEntrance(ref) {
    useEffect(() => {
        const root = ref.current
        if (!root || prefersReducedMotion() || !('IntersectionObserver' in window) || typeof root.animate !== 'function') return undefined
        // Already on screen (short page, restored scroll): never animate.
        if (root.getBoundingClientRect().top < window.innerHeight) return undefined
        const io = new IntersectionObserver((entries) => {
            if (!entries.some((e) => e.isIntersecting)) return
            io.disconnect()
            const blocks = [...root.querySelectorAll('[data-enter]')]
            blocks.forEach((el, i) => {
                el.animate(revealKeyframes(), {
                    duration: MOTION.reveal,
                    delay: Math.min(i, 6) * STAGGER.base,
                    easing: EASE_ENTER_CSS,
                    fill: 'backwards',
                })
            })
            root.querySelector('[data-disc]')?.animate(
                [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'scale(1)' }],
                { duration: SPRING_DURATION, delay: 2 * STAGGER.base, easing: SPRING_CSS, fill: 'backwards' },
            )
            // The signature arrives when the reader gets there.
            const words = [...root.querySelectorAll('[data-word]')]
            const sig = root.querySelector('[data-signature]')
            if (!sig || !words.length) return
            const sio = new IntersectionObserver((list) => {
                if (!list.some((e) => e.isIntersecting)) return
                sio.disconnect()
                words.forEach((el, i) => {
                    el.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], {
                        duration: MOTION.enter,
                        delay: i * STAGGER.base,
                        easing: EASE_ENTER_CSS,
                        fill: 'backwards',
                    })
                })
            }, { threshold: 0.6 })
            sio.observe(sig)
            cleanups.push(() => sio.disconnect())
        }, { threshold: 0, rootMargin: '0px 0px -12% 0px' })
        const cleanups = []
        io.observe(root)
        return () => {
            io.disconnect()
            cleanups.forEach((fn) => fn())
        }
    }, [ref])
}

function Footer() {
    const { isAuthenticated, openAuthDialog } = useAuth()
    const available = isAvailable()
    const footRef = useRef(null)
    useEntrance(footRef)

    // The contact disc leans toward the pointer; its hit box stays put.
    const discRef = useRef(null)
    const discInnerRef = useRef(null)
    useMagnetic(discRef, { max: 10, strength: 0.28, target: discInnerRef })
    // Back to top leans too (D-168).
    const topRef = useRef(null)
    const topLabelRef = useRef(null)
    useMagnetic(topRef, { max: 3, strength: 0.15, target: topLabelRef })

    const year = new Date().getFullYear()

    return (
        <footer ref={footRef} className="colophon" aria-labelledby="colophon-title">
            <div className="colophon__wrap">
                {/* 1. The invitation */}
                <div className="cta">
                    <div className="cta__text">
                        <h2 id="colophon-title" className="cta__title" data-enter="">
                            Have something in mind?
                        </h2>
                        {siteStatus.availability ? (
                            <p className="cta__status" data-enter="">
                                {available
                                    ? <LiveDot className="cta__dot is-live" />
                                    : <span className="cta__dot" aria-hidden="true" />}
                                {siteStatus.availability.label}
                            </p>
                        ) : null}
                        <p className="cta__invite" data-enter="">
                            Good things start with a conversation. Write about an internship, a freelance project or a collaboration.
                        </p>
                        <p className="cta__email" data-enter="">
                            <TextLink href={`mailto:${siteStatus.email}`} translate="no">{emailLocal}<wbr />{emailDomain}</TextLink>
                            <CopyEmail />
                        </p>
                    </div>
                    <Link ref={discRef} to="/contact" className="cta__disc" data-disc="" aria-label="Contact Gaurav">
                        <span ref={discInnerRef} className="cta__disc-inner">
                            <ArrowUpRight className="cta__disc-arrow" size={28} strokeWidth={1.5} aria-hidden="true" />
                        </span>
                    </Link>
                </div>

                {/* 2. The index and what is live */}
                <div className="colophon__body">
                    <nav className="colophon__nav" aria-label="Footer">
                        <div className="fcol fcol--explore" data-enter="">
                            <h3 className="footer-heading">Explore</h3>
                            <LinkList links={EXPLORE} />
                        </div>
                        <div className="fcol" data-enter="">
                            <h3 className="footer-heading">Elsewhere</h3>
                            <LinkList links={ELSEWHERE} />
                        </div>
                        <div className="fcol" data-enter="">
                            <h3 className="footer-heading">Information</h3>
                            <ul>
                                {LEGAL.map((link) => (
                                    <li key={link.path}>
                                        <TextLink to={link.path} tone="muted" className="footer-link">{link.name}</TextLink>
                                    </li>
                                ))}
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
                                <li>
                                    <TextLink to="/recruiter" tone="muted" className="footer-link">Recruiter view</TextLink>
                                </li>
                            </ul>
                        </div>
                    </nav>

                    <section className="colophon__live" aria-label="Live from Lucknow" data-enter="">
                        <GitHubPulse />
                        <FooterClock />
                    </section>
                </div>

                {/* 3. Signature and colophon line */}
                <div className="colophon__end">
                    <p className="sig" data-signature="" aria-hidden="true" translate="no">
                        {SIGNATURE.map((word) => (
                            <span key={word} className="sig__line"><span className="sig__word" data-word="">{word}</span></span>
                        ))}
                    </p>
                    <div className="colophon__base">
                        <p className="colophon__rights">© {year} Gaurav Kumar Yadav. All rights reserved.</p>
                        <p className="colophon__credit">
                            Designed &amp; developed by{' '}
                            <TextLink to="/admin" tone="muted">Gaurav Kumar Yadav</TextLink>
                            . Set in Fraunces, Geist and Geist Mono.
                        </p>
                        <button ref={topRef} type="button" onClick={backToTop} className="footer-link text-link text-link--muted colophon__top">
                            <span ref={topLabelRef} className="text-link__label">Back to top <RowArrow dir="n" glyph="↑" /></span>
                        </button>
                    </div>
                </div>
            </div>
        </footer>
    )
}

export default Footer
