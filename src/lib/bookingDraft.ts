// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// What the visitor typed into /booknow (D-242). It belongs to the account that
// typed it, and is kept only in this page's memory: never in storage or a URL.

export type BookingDetails = {
    /** Email of the account this belongs to; empty before sign-in. */
    owner: string
    /** The name that account gave us, to tell an edited name from an untouched one. */
    accountName: string
    name: string
    phone: string
    preferredDate: string
    preferredTime: string
    projectBrief: string
}

type Account = { email: string; name?: string; displayName?: string }

export const emptyDetails = (preferredDate: string): BookingDetails => ({
    owner: '', accountName: '', name: '', phone: '', preferredDate, preferredTime: '10:00', projectBrief: '',
})

let saved: BookingDetails | null = null
export const saveDraft = (details: BookingDetails): void => { if (details.owner) saved = details }
export const clearDraft = (): void => { saved = null }

/**
 * The details for the account that is signed in now. The same account finds what
 * it typed; another account on the same open page keeps the text, but gets its
 * own name unless the visitor had changed it.
 */
export function detailsFor(account: Account, current: BookingDetails): BookingDetails {
    if (current.owner === account.email) return current
    if (!current.owner && saved?.owner === account.email) return saved
    const accountName = (account.displayName || account.name || '').slice(0, 80)
    const edited = current.name !== '' && current.name !== current.accountName
    return { ...current, owner: account.email, accountName, name: edited ? current.name : accountName }
}
