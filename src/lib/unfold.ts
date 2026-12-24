// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// Sections that open and close smoothly (D-245): Journey's entries through
// `unfold`, every <details> through controls/Disclosure. The movement itself is
// CSS (styles/unfold.css): a grid row from 0fr to 1fr, so it always ends at the
// content's real height, whatever loads late, and a new click turns it round
// from where it is. This only sets the states around it.

type Ways = {
    /** Make the panel part of the page again, before it opens. */
    reveal: () => void
    /** Take it out of the page, once it has closed. */
    conceal: () => void
    /** Search results and links: no movement, so the page can scroll to it at once. */
    instant?: boolean
}

export function unfold(panel: HTMLElement, open: boolean, { reveal, conceal, instant = false }: Ways) {
    if (open) {
        reveal()
        // Its closed state has to be drawn once, or there is nothing to move from.
        if (!instant) void panel.offsetHeight
    }
    panel.toggleAttribute('data-instant', instant)
    panel.toggleAttribute('data-moving', !instant)
    panel.toggleAttribute('data-shut', !open)
    // Out of reach of Tab and screen readers as soon as it starts to close.
    panel.inert = !open

    const done = () => {
        // Turned round since: the newer call finishes it.
        if (panel.hasAttribute('data-shut') === open) return
        panel.removeAttribute('data-moving')
        if (!open) {
            conceal()
            // `inert` text can't be found by the browser's search; the closed state is enough.
            panel.inert = false
        }
    }
    // None with reduced motion, whose durations are 0.
    const moves = instant ? [] : panel.getAnimations({ subtree: true }).filter((move) => 'transitionProperty' in move && !(move.effect as KeyframeEffect).pseudoElement && [panel, panel.firstElementChild].includes((move.effect as KeyframeEffect).target))
    if (moves.length) void Promise.allSettled(moves.map((move) => move.finished)).then(done)
    else done()
}
