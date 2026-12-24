// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { Suspense, lazy } from 'react'
import type { ReactNode } from 'react'
import toast from 'react-hot-toast'
import { siteStatus } from '../../data/siteStatus'
import useAuth from '../../hooks/useAuth'
import { hasSessionHint } from '../../utils/sessionHint'
import { CHAT_ENABLED, openChat, prefetchChat } from '../chat/chatEvents'
import Optional from '../Optional'
import Anchor from '../controls/Anchor'
import EmailAction from '../controls/EmailAction'
import SearchButton from '../controls/SearchButton'
import FooterClock from '../footer/FooterClock'
import BackToTop from './BackToTop'
import useIdle from './useIdle'
import '../controls/controls.css'
import './layout.css'
import './stitched.css'

const FooterHem = lazy(() => import('./stitches').then((module) => ({ default: module.FooterHem })))

type FooterLink = [label: string, href: string]

const SITE: FooterLink[] = [
    ['Home', '/'],
    ['Projects', '/projects'],
    ['Services', '/services'],
    ['Journey', '/journey'],
    ['Blog', '/blog'],
    ['About', '/about'],
    ['Skills', '/#skills'],
    ['Updates', '/updates'],
]

const PROFILES: FooterLink[] = [
    ['GitHub', siteStatus.links.github],
    ['LinkedIn', siteStatus.links.linkedin],
    ['X', siteStatus.links.x],
    ['LeetCode', siteStatus.links.leetcode],
    ['CodeChef', siteStatus.links.codechef],
    ['Resume', siteStatus.resumeUrl],
]

const LEGAL: FooterLink[] = [
    ['Privacy', '/privacy'],
    ['Terms', '/terms'],
    ['Refunds', '/refund'],
]

function LinkGroup({ title, links = [], external, children }: {
    title: string
    links?: FooterLink[]
    external?: boolean
    children?: ReactNode
}) {
    return (
        <div className="ds-footer__group">
            <h2>{title}</h2>
            <ul>
                {links.map(([label, href]) => (
                    <li key={href}><Anchor href={href} external={external}><span>{label}</span></Anchor></li>
                ))}
                {children}
            </ul>
        </div>
    )
}

function AccountItems() {
    const { isAuthenticated, sessionResolved, signOut, openAuthDialog } = useAuth()
    const leave = async () => {
        try {
            // signOut explains its own failures.
            if (await signOut()) toast.success('Signed out')
        } catch (error) {
            toast.error(error instanceof Error && error.message ? error.message : 'Unable to sign out right now')
        }
    }
    if (isAuthenticated) {
        return (
            <>
                <li><Anchor href="/my-activity"><span>My activity</span></Anchor></li>
                <li><button type="button" onClick={leave}><span>Sign out</span></button></li>
            </>
        )
    }
    // A returning visitor's session is still being checked: don't offer sign-in yet.
    if (!sessionResolved && hasSessionHint()) return <li><Anchor href="/my-activity"><span>My activity</span></Anchor></li>
    return <li><button type="button" onClick={() => openAuthDialog({ reason: 'navbar' })}><span>Sign in</span></button></li>
}

/** The page ends in a stitched hem, and this lies beneath it, across the whole screen (D-246). */
export default function Footer() {
    const idle = useIdle()
    return (
        <footer className="ds-footer">
            {idle ? <Optional><Suspense fallback={null}><FooterHem /></Suspense></Optional> : null}
            <div className="ds-footer__inner">
                <div className="ds-footer__top">
                    <div className="ds-footer__say">
                        <p>Internships, freelance projects and collaborations, by email.</p>
                        <EmailAction variant="button" solid label="Email me" />
                    </div>
                    <nav aria-label="Footer" className="ds-footer__links">
                        <LinkGroup title="Site" links={SITE} />
                        <LinkGroup title="Profiles" links={PROFILES} external />
                        <LinkGroup title="Help">
                            {CHAT_ENABLED ? (
                                <li>
                                    <button type="button" aria-haspopup="dialog" onClick={() => openChat()} onPointerEnter={prefetchChat} onFocus={prefetchChat}>
                                        <span>Ask the assistant</span>
                                    </button>
                                </li>
                            ) : null}
                            <li><Anchor href="/support"><span>Support my work</span></Anchor></li>
                            <AccountItems />
                        </LinkGroup>
                    </nav>
                </div>
                <div className="ds-footer__row">
                    <FooterClock />
                    <SearchButton />
                </div>
                <div className="ds-footer__end">
                    <nav aria-label="Legal">
                        {LEGAL.map(([label, href]) => <Anchor key={href} href={href}>{label}</Anchor>)}
                    </nav>
                    <BackToTop />
                    <p className="ds-footer__rights">© {new Date().getFullYear()} Gaurav Kumar Yadav. <span>All rights reserved.</span></p>
                </div>
            </div>
        </footer>
    )
}
