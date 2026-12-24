// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import type { ReactNode } from 'react'
import toast from 'react-hot-toast'
import { siteStatus } from '../../data/siteStatus'
import useAuth from '../../hooks/useAuth'
import { prefersReducedMotion } from '../../lib/motion'
import { hasSessionHint } from '../../utils/sessionHint'
import { CHAT_ENABLED, openChat, prefetchChat } from '../chat/chatEvents'
import Anchor from '../controls/Anchor'
import EmailAction from '../controls/EmailAction'
import SearchButton from '../controls/SearchButton'
import FooterClock from '../footer/FooterClock'
import '../controls/controls.css'
import './layout.css'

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
                    <li key={href}><Anchor href={href} external={external}>{label}</Anchor></li>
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
                <li><Anchor href="/my-activity">My activity</Anchor></li>
                <li><button type="button" onClick={leave}>Sign out</button></li>
            </>
        )
    }
    // A returning visitor's session is still being checked: don't offer sign-in yet.
    if (!sessionResolved && hasSessionHint()) return <li><Anchor href="/my-activity">My activity</Anchor></li>
    return <li><button type="button" onClick={() => openAuthDialog({ reason: 'navbar' })}>Sign in</button></li>
}

const backToTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    // Keyboard focus follows, so the next Tab starts from the top too.
    document.getElementById('main-content')?.focus({ preventScroll: true })
}

export default function Footer() {
    return (
        <footer className="ds-footer">
            <div className="ds-footer__column">
                <nav aria-label="Footer">
                    <LinkGroup title="Site" links={SITE} />
                    <LinkGroup title="Profiles" links={PROFILES} external>
                        <li><EmailAction variant="compact" label="Email" linkClassName="" /></li>
                    </LinkGroup>
                    <LinkGroup title="Help">
                        {CHAT_ENABLED ? (
                            <li>
                                <button type="button" aria-haspopup="dialog" onClick={() => openChat()} onPointerEnter={prefetchChat} onFocus={prefetchChat}>
                                    Ask the assistant
                                </button>
                            </li>
                        ) : null}
                        <li><Anchor href="/support">Support my work</Anchor></li>
                        <AccountItems />
                        {LEGAL.map(([label, href]) => (
                            <li key={href}><Anchor href={href}>{label}</Anchor></li>
                        ))}
                    </LinkGroup>
                </nav>
                <div className="ds-footer__row">
                    <FooterClock />
                    <div className="ds-bar__controls">
                        <SearchButton />
                        <button type="button" className="ds-quiet-link" onClick={backToTop}>Back to top</button>
                    </div>
                </div>
                <div className="ds-footer__row">
                    <p className="ds-footer__rights">© {new Date().getFullYear()} Gaurav Kumar Yadav. All rights reserved.</p>
                    <EmailAction variant="compact" />
                </div>
            </div>
        </footer>
    )
}
