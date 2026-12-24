// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import Anchor from '../controls/Anchor'
import '../controls/controls.css'
import './layout.css'

type BackRowProps = {
    href: string
    label: string
    /** Controls on the right: search and theme. */
    children?: ReactNode
}

export default function BackRow({ href, label, children }: BackRowProps) {
    return (
        <nav aria-label="Back" className="ds-back-row ds-inset">
            <Anchor href={href} className="ds-quiet-link">
                <ArrowLeft aria-hidden="true" className="ds-arrow-back" />
                {label}
            </Anchor>
            {children ? <div className="ds-back-row__controls">{children}</div> : null}
        </nav>
    )
}
