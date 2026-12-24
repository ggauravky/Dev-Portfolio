// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Single source of truth for live site status (DESIGN.md "Single sources of
// truth"). The dock, footer, ⌘K and Contact read from here; nothing else should
// hard-code these values.
//
// ⚠ PLACEHOLDERS - the owner fills these in P3. Do not invent values.
// While a value is `null`, every surface hides that piece instead of guessing.

export const siteStatus = {
    /**
     * Availability shown as the dock's status dot and in the footer.
     * Fill in P3, e.g. { available: true, label: '…owner's words…' }.
     */
    availability: { available: true, label: 'Open to internships, roles & freelance work' }, // owner, P3

    /**
     * "Currently building" line for the footer colophon.
     * Fill in P3, e.g. { title: '…', href: '/projects/…' }.
     */
    currentlyBuilding: null, // ⚠ PLACEHOLDER - owner skipped in P3; hidden everywhere

    // Existing facts (also used by search and the footer).
    email: 'gaurav.ky.work@gmail.com',
    resumeUrl: '/resume.pdf',
    links: {
        github: 'https://github.com/ggauravky',
        linkedin: 'https://www.linkedin.com/in/gauravky/',
        x: 'https://x.com/xgauravky',
        leetcode: 'https://leetcode.com/u/gauravky/',
        // From the owner's knowledge base (lib/chat/knowledge-base.json).
        codechef: 'https://www.codechef.com/users/ggauravky',
        instagram: 'https://www.instagram.com/ggauravky/',
        kaggle: 'https://www.kaggle.com/kgauravky',
    },
}

/** A mail link to Gaurav, with an optional subject line. */
export const emailHref = (subject) => `mailto:${siteStatus.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`

export const isAvailable = () => siteStatus.availability?.available === true
