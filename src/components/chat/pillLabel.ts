// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
/** The pill names what the assistant will open on: the page's own subject, or all the work. */
export function pillLabel(pathname: string): string {
    if (/^\/projects\/./.test(pathname)) return 'Ask about this project'
    if (/^\/blog\/./.test(pathname)) return 'Ask about this post'
    if (/^\/services\/./.test(pathname)) return 'Ask about this service'
    return 'Ask about my work'
}

/** Signing in, booking and paying: nothing may sit over those buttons. */
export const pillHidden = (pathname: string): boolean => /^\/(login|booknow|payment-success|support)(\/|$)/.test(pathname)
