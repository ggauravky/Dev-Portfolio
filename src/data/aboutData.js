// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The About page facts, shared by src/pages/About.jsx and its no-JS copy
// (scripts/route-heads.js) so the two never disagree.

export const NOW = [
    {
        label: 'Education',
        title: 'Bachelor of Computer Applications',
        org: 'Babu Banarasi Das University',
        meta: '2024 to present · Lucknow',
        status: 'In progress',
    },
    {
        label: 'Specialisation',
        title: 'Minor in AI & Data Science',
        org: 'IIT Mandi × Masai',
        meta: 'Machine learning, deep learning, data science',
        status: 'In progress',
        certificate: '/images/about/mandi_cert.png',
    },
    {
        label: 'Experience',
        title: 'Full-stack intern',
        org: 'Ashoksoft Technologies',
        meta: 'Aug 2026 to present · Remote',
        status: 'Current',
        current: true,
        certificate: '/images/about/ashok_cert.png',
    },
]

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
