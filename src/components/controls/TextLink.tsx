// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import type { ReactNode } from 'react'
import Anchor from './Anchor'
import './controls.css'

type TextLinkProps = { href: string; external?: boolean; children: ReactNode }

/** A link inside running text. */
export default function TextLink({ href, external, children }: TextLinkProps) {
    return <Anchor href={href} external={external} className="ds-text-link">{children}</Anchor>
}
