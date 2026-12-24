// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import type { ReactNode } from 'react'
import SectionHeader from './SectionHeader'
import './reading.css'

type SectionProps = { id: string; label: string; children: ReactNode }

/** One labelled section of a reading page. The heading carries the id that #links use. */
export default function Section({ id, label, children }: SectionProps) {
    return (
        <section className="rd-section" aria-labelledby={id}>
            <SectionHeader id={id} label={label} />
            {children}
        </section>
    )
}
