// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// A tiny shared switch between ScrollManager (App.jsx) and Reveal, kept out of
// Reveal.jsx so the app shell doesn't pull the reveal chunk in.

let instantUntil = 0

/**
 * Show whatever enters the viewport in the next `ms` without animating it.
 * ScrollManager calls this while it restores a Back/Forward position, so the
 * restored screen appears whole instead of replaying its reveals.
 */
export function revealInstantFor(ms) {
    instantUntil = performance.now() + ms
}

export const revealIsInstant = () => performance.now() < instantUntil
