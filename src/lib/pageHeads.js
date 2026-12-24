// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Page headers for the P5 pages, one source for two renderers:
// src/components/page/PageHead.jsx (React) and scripts/route-shells.js, which
// paints the same markup from index.html before any JS (D-057, D-059).
// No data imports here: heads that count data are builders that take it, so a
// page only loads the data it already uses (Contact never loads journeyData).
// Copy: existing facts only, logged in docs/COPY_REVIEW.md § P5.

import { formatAmount } from './format.js'

/**
 * /blog shows its category filter and search from this many published notes
 * (unslop audit B-2). Below it the archive is short enough to read whole, and
 * the static route shell paints the rows too, so the first title is not a
 * late LCP. Shared by src/pages/Blog.tsx and scripts/route-shells.js.
 */
export const BLOG_CONTROLS_FROM = 6

export const STATIC_HEADS = {
    '/about': {
        rail: ['Lucknow, India'],
        title: 'About',
        lede: 'I’m Gaurav Kumar Yadav, a full-stack developer and final-year BCA student. I build web products and practical AI tools, from the interface to the database.',
    },
    '/blog': {
        rail: ['Writing', 'Latest first'],
        title: 'Engineering notes',
        lede: 'System design, software engineering, and the things I’ve built.',
    },
    '/privacy': {
        rail: ['Last updated December 23, 2026'],
        title: 'Privacy policy',
        lede: 'What this site collects, why, who else handles it, and how to have it removed.',
    },
    '/terms': {
        rail: ['Last updated December 23, 2026'],
        title: 'Terms of service',
        lede: 'The rules for using this site, its AI tools and its content.',
    },
    '/refund': {
        rail: ['Last updated December 23, 2026'],
        title: 'Refund policy',
        lede: "When a booked service can be refunded, when it can't, and how to ask.",
    },
}

const monthYear = (date) => `${date.split(' ')[0]} ${date.slice(-4)}`
export const updatesHead = (releases) => ({
    rail: [`${releases.length} releases`, `${monthYear(releases[0].date)} to ${monthYear(releases[releases.length - 1].date)}`],
    title: 'Updates',
    lede: 'Follow my journey of building, refining, and scaling this personal portfolio platform.',
})

export const journeyHead = (entries) => {
    // The year from the ISO string itself, so it can't shift with the time zone.
    const years = entries.map((item) => Number(item.date.slice(0, 4)))
    return {
        rail: [`${entries.length} entries`, `${Math.min(...years)} to ${Math.max(...years)}`],
        title: 'Journey',
        lede: 'Internships, hackathons, workshops, certifications and the degree that shaped how I build, newest first.',
    }
}

/** The subject of an email sent from the Services header. */
export const SERVICES_SUBJECT = 'Question about your services'
/** What the support button is, and is not. */
export const SUPPORT_NOTE = 'Like my work? You can support me. This is optional and is not payment for a service.'
export const SUPPORT_ACCENT = '#fb7185'

/** `priceRule` is servicesData's PRICE_RULE, so the header and the price list say the same. */
export const servicesHead = (services, priceRule) => ({
    rail: [`${services.length} services`, `starting at ₹${formatAmount(Math.min(...services.map((s) => s.amount)))}`],
    title: 'Services',
    lede: `Frontend, backend, full-stack and AI or data science work, done remotely. Each price is a starting price. ${priceRule} The server verifies every payment.`,
})

/** One per service page (/frontend-development, …). */
export const serviceHead = (service) => ({
    rail: [service.category, service.priceLabel],
    title: service.title,
    lede: service.summary,
})

/** The photo beside the title on /about, also in its static shell. */
export const ABOUT_PHOTO = { src: '/images/profile-168.webp', alt: 'Gaurav Kumar Yadav', size: 84 }
