// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Anchor from '../controls/Anchor'
import '../controls/controls.css'
import './layout.css'

type SectionHeaderProps = {
    /** Id of the heading: the section's aria-labelledby and the target of #links. */
    id: string
    label: string
} & (
    | { link: { label: string; href: string; external?: boolean }; hint?: never }
    | { link?: never; hint?: string }
)

export default function SectionHeader({ id, label, link, hint }: SectionHeaderProps) {
    const Arrow = link?.external ? ArrowUpRight : ArrowRight
    return (
        <div className="ds-section-header ds-inset">
            <h2 id={id}>{label}</h2>
            {link ? (
                <Anchor href={link.href} external={link.external} className="ds-quiet-link">
                    {link.label}
                    <Arrow aria-hidden="true" className={link.external ? 'ds-arrow-out' : 'ds-arrow-on'} />
                </Anchor>
            ) : null}
            {hint ? <p>{hint}</p> : null}
        </div>
    )
}
