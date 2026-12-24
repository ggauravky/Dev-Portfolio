// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import type { ReactNode } from 'react'
import './layout.css'

type PageProps = {
    /** column: 768px. post: 1200px. centered: 768px, content in the middle of the screen. */
    variant?: 'column' | 'post' | 'centered'
    children: ReactNode
}

/**
 * The page frame. Its children start at the rule edge, where hairlines and row
 * backgrounds run; text sits further in, inside an `.ds-inset`.
 */
export default function Page({ variant = 'column', children }: PageProps) {
    return (
        <main id="content" tabIndex={-1} className={`ds-page ds-page--${variant}`}>
            {children}
        </main>
    )
}
