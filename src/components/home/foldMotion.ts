// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// How Home's services fold and unfold (D-247). Loaded after the page is up, to
// keep the first script small; until then the fold opens without moving.

/** At rest its height is the stylesheet's: real when open, so a service's details can grow. */
function settle(box: HTMLElement) {
    box.style.height = ''
    box.removeAttribute('data-moving')
    document.documentElement.style.overflowAnchor = ''
}

/**
 * Closing from below: the page goes up to the section's top as the fold shuts, in
 * one movement, because it follows the fold's height. The visitor's own scroll ends it.
 */
function followUp(box: HTMLElement, start: number, end: number, by: number) {
    const fromY = window.scrollY
    const toY = Math.max(0, fromY + by)
    let frame = 0
    const step = () => {
        const height = box.getBoundingClientRect().height
        const done = start === end || !box.hasAttribute('data-moving') ? 1 : (start - height) / (start - end)
        window.scrollTo({ top: fromY + (toY - fromY) * done, behavior: 'instant' })
        if (done < 1) frame = requestAnimationFrame(step)
        else stop()
    }
    const stop = () => {
        cancelAnimationFrame(frame)
        for (const type of ['wheel', 'touchstart', 'keydown']) window.removeEventListener(type, stop)
    }
    for (const type of ['wheel', 'touchstart', 'keydown']) window.addEventListener(type, stop, { passive: true })
    step()
    return stop
}

/** Moves the fold to its new state from the height it had when it was pressed. Returns its stop. */
export function moveFold(box: HTMLElement, open: boolean, start: number) {
    let unfollow: (() => void) | undefined
    // Or some browsers scroll the page themselves, to hold the button still.
    document.documentElement.style.overflowAnchor = 'none'
    box.style.transition = 'none'
    box.style.height = ''
    const { top, height: end } = box.getBoundingClientRect()
    box.style.height = `${start}px`
    void box.offsetHeight
    box.style.transition = ''
    box.style.height = `${end}px`
    box.toggleAttribute('data-moving', true)
    const onEnd = (event: TransitionEvent) => {
        if (event.target !== box || event.propertyName !== 'height') return
        box.removeEventListener('transitionend', onEnd)
        settle(box)
    }
    box.addEventListener('transitionend', onEnd)
    if (!box.getAnimations().length) settle(box)
    if (!open) {
        const section = box.closest('section')!
        const room = parseFloat(getComputedStyle(section).scrollMarginTop) // the header and a gap
        if (top + end < room) unfollow = followUp(box, start, end, section.getBoundingClientRect().top - room)
    }
    return () => {
        box.removeEventListener('transitionend', onEnd)
        unfollow?.()
        document.documentElement.style.overflowAnchor = ''
    }
}

/** The assistant's pill leaves the bottom of the screen while the button is there. */
export function clearOfPill(button: HTMLElement) {
    const root = document.documentElement
    let observer: IntersectionObserver | undefined
    let height = 0
    const watch = () => {
        if (window.innerHeight === height) return
        height = window.innerHeight
        observer?.disconnect()
        observer = new IntersectionObserver(([entry]) => root.classList.toggle('pill-away', entry.isIntersecting), { rootMargin: `${96 - height}px 0px 0px` })
        observer.observe(button)
    }
    watch()
    window.addEventListener('resize', watch)
    return () => {
        observer?.disconnect()
        window.removeEventListener('resize', watch)
        root.classList.remove('pill-away')
    }
}
