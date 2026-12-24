// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import type { ReactNode } from 'react'
import ReadingPage from '../layout/ReadingPage'
import Section from '../layout/Section'

const idOf = (title: string) => title.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <Section id={idOf(title)} label={title}>
            <div className="rd-prose ds-inset">{children}</div>
        </Section>
    )
}

type LegalPageProps = { head: { rail: string[]; title: string; lede: string }; children: ReactNode }

/** Privacy, terms and refund. */
export default function LegalPage({ head, children }: LegalPageProps) {
    return <ReadingPage head={head}>{children}</ReadingPage>
}
