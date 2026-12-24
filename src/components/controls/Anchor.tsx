// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import type { AnchorHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'

type AnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
    href: string
    /** Opens in a new tab. */
    external?: boolean
}

/** A page of this site: starts with one slash and is not a file such as /resume.pdf. */
const isPage = (href: string): boolean =>
    /^\/(?!\/)/.test(href) && !/\.[a-z0-9]+$/i.test(href.split(/[?#]/)[0])

/** The one link element: the router for pages, a plain link for everything else. */
export default function Anchor({ href, external = false, children, ...rest }: AnchorProps) {
    if (external) {
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
                {children}
                <span className="sr-only"> (opens in a new tab)</span>
            </a>
        )
    }
    if (isPage(href)) return <Link to={href} {...rest}>{children}</Link>
    return <a href={href} {...rest}>{children}</a>
}
