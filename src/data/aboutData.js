// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The About page facts, shared by src/pages/About.tsx and its no-JS copy
// (scripts/route-heads.js) so the two never disagree.

export const NOW = [
    {
        label: 'Education',
        title: 'Bachelor of Computer Applications',
        org: 'Babu Banarasi Das University',
        meta: '2024 to September 2027 (expected) · Lucknow',
        status: 'In progress',
    },
    {
        label: 'Specialisation',
        title: 'Minor in AI & Data Science',
        org: 'IIT Mandi × Masai',
        meta: 'Machine learning, deep learning, data science · 2025 to September 2027 (expected)',
        status: 'In progress',
        // It confirms enrolment from 29 March 2025, not completion.
        certificateLabel: 'Admission certificate',
        certificate: '/images/about/mandi_cert.png',
    },
    {
        label: 'Experience',
        title: 'Full-stack developer intern',
        org: 'Ashoksoft Technologies',
        // Offer letter dated 17 Aug 2026; completion certificate issued 17 Nov 2026.
        meta: 'Aug to Nov 2026 · Remote · 3 months',
        status: 'Completed',
        // Real documents only. The offer letter's home-address line is redacted.
        documents: [
            {
                id: 'ashoksoft-offer',
                title: 'Internship offer letter',
                detail: 'Issued 17 August 2026 · address redacted',
                kind: 'Letter',
                href: '/images/about/ashok_offer_letter.png',
                thumb: '/images/about/ashok_offer_letter-thumb.webp',
                width: 445,
                height: 627,
                download: 'Gaurav-Kumar-Yadav-Ashoksoft-offer-letter.png',
            },
            {
                id: 'ashoksoft-completion',
                title: 'Internship completion certificate',
                detail: 'Issued 17 November 2026 · Full Stack Developer',
                kind: 'Certificate',
                href: '/images/about/ashok_completion_cert.webp',
                thumb: '/images/about/ashok_completion_cert-thumb.webp',
                width: 1200,
                height: 843,
                download: 'Gaurav-Kumar-Yadav-Ashoksoft-completion-certificate.png',
                downloadHref: '/images/about/ashok_completion_cert.png',
            },
        ],
    },
]

/** Availability, said once (siteStatus holds the short label). */
export const OPEN_TO = ['Internships', 'Full-time roles', 'Freelance work', 'Collaborations']

export const FOCUS = [
    { label: 'AI / ML', items: ['RAG and retrieval systems', 'LLM-powered applications', 'Machine-learning workflows', 'Data and automation'] },
    { label: 'Full stack', items: ['React and Next.js interfaces', 'Node.js and Express APIs', 'SQL and NoSQL systems', 'Real-time and production apps'] },
]

export const STEPS = [
    ['Understand', 'the problem and its constraints'],
    ['Build', 'a working solution'],
    ['Measure', 'test and evaluate it'],
    ['Improve', 'iterate'],
    ['Ship', 'a practical result'],
]
