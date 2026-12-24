// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The About page facts, shared by src/pages/About.tsx and its no-JS copy
// (scripts/route-heads.js) so the two never disagree.

// A link with `document` opens in the popup under that heading (DocumentLink).

export const NOW = [
    { label: 'Studying', text: 'The final year of a BCA, alongside a minor in AI and data science.' },
    { label: 'Open to', text: 'Internships, full-time roles, freelance work and collaborations.' },
    {
        // Offer letter dated 17 Aug 2026; completion certificate issued 17 Nov 2026.
        // The offer letter's home-address line is redacted.
        label: 'Just finished',
        text: 'A three-month full-stack internship at Ashoksoft Technologies, August to November 2026.',
        links: [
            { label: 'Offer letter', href: '/images/about/ashok_offer_letter.png', document: 'Offer letter, Ashoksoft Technologies' },
            { label: 'Completion certificate', href: '/images/about/ashok_completion_cert.png', document: 'Completion certificate, Ashoksoft Technologies' },
            { label: 'The full journey', href: '/journey' },
        ],
    },
]

/** Three projects, one for each kind of work. Titles and facts follow projectsData.js. */
export const BUILDS = [
    { kind: 'AI tools', slug: 'insightaudio', title: 'InsightAudio', text: 'Turns a video link or a recording into a transcript, a summary and action items, then answers questions about it.' },
    { kind: 'Search and RAG', slug: 'rag-ai-teaching-assistant', title: 'RAG-Based AI Teaching Assistant', text: 'Answers questions about long video courses, with the exact lecture and timestamp.' },
    { kind: 'Full-stack apps', slug: 'real-time-chat-app', title: 'Real-Time Chat App', text: 'Live messaging with sign-in, online status and image uploads.' },
]

/** From the owner's knowledge base (q012): fundamentals, projects, testing, publishing. */
export const METHOD = [
    ['Build first', 'I learn the fundamentals, then use them in a real project.'],
    ['Test it', 'I check what I built, find what breaks and fix it.'],
    ['Publish it', 'I ship the result and share my progress in public.'],
]

export const EDUCATION = [
    { years: 'Since 2024', title: 'Bachelor of Computer Applications', org: 'Babu Banarasi Das University, Lucknow', status: 'In progress', note: 'expected September 2027' },
    {
        years: 'Since 2025',
        title: 'Minor in AI & Data Science',
        org: 'IIT Mandi × Masai',
        status: 'In progress',
        note: 'expected September 2027',
        // It confirms enrolment from 29 March 2025, not completion.
        link: { label: 'Admission certificate', href: '/images/about/mandi_cert.png', document: 'Admission certificate, IIT Mandi × Masai' },
    },
]

/** Availability, said once (siteStatus holds the short label). */
export const OPEN_TO = ['Internships', 'Full-time roles', 'Freelance work', 'Collaborations']
