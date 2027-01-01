// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
import type { ReactNode } from 'react'
import '../layout/reading.css'

type AccountSectionProps = { id: string; label: string; action?: ReactNode; children: ReactNode }

/** layout/Section with a button beside the heading. Kept apart: that one is in Home's first script. */
export default function AccountSection({ id, label, action, children }: AccountSectionProps) {
    return (
        <section className="rd-section" aria-labelledby={id}>
            <div className="ds-section-header ds-inset">
                <h2 id={id}>{label}</h2>
                {action}
            </div>
            {children}
        </section>
    )
}
