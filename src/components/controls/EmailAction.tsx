// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The one way this site offers its email (D-232): a mail link and a copy icon,
// joined. Shown wherever there is an address, "Email me" or a question by email.
import { emailHref, siteStatus } from '../../data/siteStatus'
import CopyButton from './CopyButton'
import './controls.css'
import './emailAction.css'

type EmailActionProps = {
    /** The link's words. Without them the link is the address itself. */
    label?: string
    /** Heard after the label, for a link that repeats down a page. */
    detail?: string
    subject?: string
    email?: string
    /** button: one bordered control. text: inside a sentence or a list. compact: small and quiet. */
    variant?: 'button' | 'text' | 'compact'
    /** button only: the page's main action. */
    solid?: boolean
    /** Replaces the link's look where the surroundings have their own. */
    linkClassName?: string
}

const LINK = { button: 'ds-email__link', text: 'ds-text-link', compact: 'ds-quiet-link' }

export default function EmailAction({ label, detail, subject, email = siteStatus.email, variant = 'text', solid = false, linkClassName = LINK[variant] }: EmailActionProps) {
    const at = email.indexOf('@')
    const href = email === siteStatus.email ? emailHref(subject) : `mailto:${email}`
    const control = (
        <span className={`ds-email ds-email--${variant}${solid ? ' ds-email--solid' : ''}`}>
            <a href={href} className={linkClassName} translate={label ? undefined : 'no'}>
                {label ?? <>{email.slice(0, at)}<wbr />{email.slice(at)}</>}
                {detail ? <span className="sr-only"> {detail}</span> : null}
            </a>
            <CopyButton value={email} iconOnly name="Copy email address" size={variant === 'button' ? 'md' : 'inline'} look={variant === 'button' ? 'part' : 'quiet'} tip={email} />
        </span>
    )
    if (variant !== 'button') return control
    // A phone has no tooltip, so the address is written under the button there.
    return <div className="ds-email-block">{control}<p className="ds-email__address" translate="no">{email}</p></div>
}
