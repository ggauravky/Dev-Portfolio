// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// How a page arrives (D-250). scripts/home-shell.js puts this file, as it is,
// into every HTML page straight after the static shell, so it runs before the
// first paint and never waits for a bundle. No imports; the build minifies it.
//   1. A refresh keeps its place: the shell is scrolled before it is painted.
//   2. window.pageArrival.play() brings in the text on screen. The first load
//      uses it here, a page change uses it in ViewTransitionRouter.jsx.
// The browser runs the animations and drops them when they end. Nothing is ever
// hidden by a class or a style, so without them the text is simply there.
(function (w, d) {
    var TEXT = 'h1,h2,h3,p,li,dl,figure,.hm-hero__name,.hm-hero__actions'
    // The largest text on a page: it only rises, so it is readable at once.
    var LEAD = 'h1,.hm-hero__name,.hm-hero__lead,.ds-page-head__lead'
    // Milliseconds. Refresh: 300 + 4 x 40 = 460. Page change: 80 for the old page to leave, then 160 + 3 x 20 = 220 more.
    var REFRESH = { delay: 0, duration: 300, step: 40, last: 4 }
    var CHANGE = { delay: 80, duration: 160, step: 20, last: 3 }
    var RISE = 'translateY(8px)'
    // Faint, not invisible: the text is on screen from the first frame, and the
    // browser counts it as painted then (Largest Contentful Paint).
    var FAINT = 0.2
    var BAR = 60
    var running = []

    function stop() {
        running.forEach(function (animation) { animation.cancel() })
        running = []
    }

    function play(page, isChange) {
        stop()
        if (!page || !page.animate || d.visibilityState === 'hidden' || w.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        var time = isChange ? CHANGE : REFRESH
        var all = page.querySelectorAll(TEXT)
        var chosen = []
        var still = []
        // Read every place first, then animate, so the page is laid out once.
        for (var i = 0; i < all.length; i++) {
            var before = chosen[chosen.length - 1]
            if (before && before.contains(all[i])) continue
            var box = all[i].getBoundingClientRect()
            // The same line as Reveal.tsx: lower text is its job.
            if (box.top >= w.innerHeight - 50) break
            if (!box.height || box.bottom <= BAR) continue
            chosen.push(all[i])
            // Cut by the bottom edge: it only fades, or less of it would show at first.
            if (box.bottom + 8 > w.innerHeight) still.push(all[i])
        }
        running = chosen.map(function (el, order) {
            var from = { transform: still.indexOf(el) < 0 ? RISE : 'none' }
            var to = { transform: 'none' }
            if (!el.matches(LEAD)) {
                from.opacity = FAINT
                to.opacity = 1
            }
            return el.animate([from, to], {
                duration: time.duration,
                delay: time.delay + Math.min(order, time.last) * time.step,
                easing: 'cubic-bezier(.22,1,.36,1)',
                fill: 'backwards',
            })
        })
    }

    w.pageArrival = { play: play, stop: stop }
    // Away and back, also from the back/forward cache: the text is whole.
    w.addEventListener('pagehide', stop)
    d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') stop() })

    var shell = d.getElementById('route-shell') || (d.documentElement.classList.contains('route-home') && d.getElementById('home-shell'))
    var path = w.location.pathname.replace(/\/$/, '')

    // The header's current page, and its line, as Navbar.tsx draws them.
    var links = d.querySelectorAll('#site-header nav a')
    for (var i = 0; i < links.length; i++) {
        var href = links[i].getAttribute('href').replace(/\/$/, '')
        links[i].removeAttribute('aria-current')
        if (href === path) links[i].setAttribute('aria-current', 'page')
        else if (href && path.indexOf(href + '/') === 0) links[i].setAttribute('aria-current', 'true')
    }
    if (/Mac|iPhone|iPad/i.test(w.navigator.platform)) {
        var keys = d.querySelector('#site-header kbd')
        if (keys) keys.textContent = '⌘K'
    }
    if (!shell) return

    try {
        // What the visitor had open changes the height above the saved place.
        if (w.sessionStorage.getItem('home-services-open') === '1') {
            shell.querySelectorAll('[data-shut]').forEach(function (el) { el.removeAttribute('data-shut') })
            var fold = shell.querySelector('.hm-edge button')
            if (fold) fold.textContent = 'Show less'
        }
        var hash = w.location.hash.slice(1)
        var panel = hash && d.getElementById('journey-panel-' + hash.replace(/^journey-/, ''))
        if (panel) panel.removeAttribute('hidden')

        // The same keys as ScrollManager in App.jsx.
        w.history.scrollRestoration = 'manual'
        var key = (w.history.state && w.history.state.key) || 'default'
        var saved = JSON.parse(w.sessionStorage.getItem('scroll-positions') || '{}')[key === 'default' ? 'default:' + w.location.pathname : key]
        if (saved && !(hash && key === 'default')) {
            var lower = shell.querySelector('#home-lower')
            if (lower) lower.hidden = false
            w.scrollTo({ top: saved, left: 0, behavior: 'instant' })
        }
    } catch (error) { /* private mode: the page opens at the top */ }

    // Going back, or the browser reopening a tab it had put away, shows the page as it was.
    var entry = w.performance.getEntriesByType && w.performance.getEntriesByType('navigation')[0]
    if (!d.wasDiscarded && !(entry && entry.type === 'back_forward')) play(shell.querySelector('main'))
})(window, document)
