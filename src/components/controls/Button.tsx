// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { forwardRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { ArrowUpRight, LoaderCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Anchor from './Anchor'
import './controls.css'

type ButtonProps = {
    kind?: 'solid' | 'outline'
    disabled?: boolean
    /** The id of a text that explains it. */
    describedBy?: string
    children: ReactNode
} & (
    | { href: string; external?: boolean; icon?: LucideIcon; onClick?: never; type?: never; loading?: never }
    | { href?: never; external?: never; icon?: LucideIcon; onClick?: () => void; type?: 'button' | 'submit'; loading?: never }
    // The spinner takes the icon's place, so the width never changes.
    | { href?: never; external?: never; icon: LucideIcon; onClick?: () => void; type?: 'button' | 'submit'; loading: boolean }
)

/** The ref reaches the element only when it is a button, not a link. */
export default forwardRef<HTMLButtonElement, ButtonProps>(function Button(props, ref) {
    const { kind = 'outline', disabled = false, icon: Icon, describedBy, children } = props
    const className = `ds-button ds-button--${kind}`

    if (props.href !== undefined) {
        const content = (
            <>
                {Icon ? <Icon aria-hidden="true" /> : null}
                {children}
                {props.external ? <ArrowUpRight aria-hidden="true" className="ds-arrow-out" /> : null}
            </>
        )
        // A link without an address can't be followed or focused.
        return disabled
            ? <a role="link" aria-disabled="true" className={className}>{content}</a>
            : <Anchor href={props.href} external={props.external} className={className} aria-describedby={describedBy}>{content}</Anchor>
    }

    const { onClick, type = 'button', loading = false } = props
    const blocked = disabled || loading
    // aria-disabled, not disabled: the button keeps focus and is still announced.
    const handleClick = (event: MouseEvent) => {
        if (blocked) event.preventDefault()
        else onClick?.()
    }
    return (
        <button
            ref={ref}
            type={type}
            className={className}
            aria-disabled={blocked || undefined}
            aria-busy={loading || undefined}
            aria-describedby={describedBy}
            onClick={handleClick}
        >
            {loading ? <LoaderCircle aria-hidden="true" className="ds-spinner" /> : Icon ? <Icon aria-hidden="true" /> : null}
            {children}
        </button>
    )
})
