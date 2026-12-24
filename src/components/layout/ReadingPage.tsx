// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import type { ReactNode } from 'react'
import BackRow from './BackRow'
import Page from './Page'
import './reading.css'

type Head = { rail: string[]; title: string; lede: string }
type ReadingPageProps = {
    head: Head
    /** Actions under the lead. */
    actions?: ReactNode
    /** A small portrait beside the title. */
    photo?: { src: string; alt: string; size: number }
    /** Where the back row leads. Home unless the page belongs to another. */
    back?: { href: string; label: string }
    /** The lead reports a problem, so screen readers announce it. */
    alert?: boolean
    children: ReactNode
}

/**
 * The frame of a reading page. The header is also painted before JavaScript by
 * scripts/route-shells.js, from the same lib/pageHeads.js: keep the two in step.
 */
export default function ReadingPage({ head, actions, photo, back = { href: '/', label: 'Home' }, alert, children }: ReadingPageProps) {
    return (
        <Page>
            <BackRow href={back.href} label={back.label} />
            <header className="ds-page-head ds-inset">
                {photo ? <img className="rd-photo" src={photo.src} alt={photo.alt} width={photo.size} height={photo.size} /> : null}
                <p className="ds-page-head__count">{head.rail.join(', ')}</p>
                <h1>{head.title}</h1>
                <p className="ds-page-head__lead" role={alert ? 'alert' : undefined}>{head.lede}</p>
                {actions ? <div className="rd-actions">{actions}</div> : null}
            </header>
            {children}
        </Page>
    )
}
