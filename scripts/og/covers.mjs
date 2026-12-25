// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// What the share image of each page says (D-234, D-252): the page's own heading
// and one short line. Home and the private pages use the portrait cover.
// A page that is not in LINES uses the first sentence of its own summary;
// `npm run og:render` fails if that does not fit on two lines.
import { projectsData } from '../../src/data/projectsData.js'
import { PRICE_RULE, servicesData } from '../../src/data/servicesData.js'
import { getPublishedBlogs } from '../../src/data/blogsData.js'
import { archivedBlogsData } from '../../src/data/archivedBlogsData.js'
import { journeyData } from '../../src/data/journeyData.js'
import { updates } from '../../src/data/updatesData.js'
import { PROJECTS_LEDE, PROJECTS_TITLE, projectSummary } from '../../src/lib/projects.js'
import { STATIC_HEADS, journeyHead, servicesHead, updatesHead } from '../../src/lib/pageHeads.js'
import { STATIC, absoluteUrl, coverPath, hasCover } from '../../src/lib/seo.js'

/** Facts from each page's own text, short enough to read in a chat. */
const LINES = {
    '/about': 'Full-stack developer and BCA student, building web products and practical AI tools.',
    '/projects': 'AI/ML and web development projects, built with Python, React and Node.js.',
    '/journey': 'Internships, hackathons, workshops, certifications and my degree, newest first.',
    '/updates': 'What changed on this website, release by release.',
    '/privacy': 'What this site collects, why, who handles it, and how to have it removed.',
    '/booknow': 'Frontend, backend, full-stack, or AI and data science work, with secure checkout.',
    '/support': 'If my projects or articles have helped you, you can support my work.',

    '/frontend-development': 'Responsive React and Tailwind interfaces, built for speed and accessibility.',
    '/backend-development': 'REST APIs with Node.js and Express, database design, validation and rate limiting.',
    '/full-stack-development': 'Frontend and backend built together, with sign-in and a setup ready to deploy.',
    '/ai-data-science-guidance': 'Help with your ML or data science project: approach, datasets and evaluation.',

    '/blog/uber-system-design': 'How ride-sharing apps find nearby drivers, send out requests and stay fast.',
    '/blog/what-is-mcp': 'How AI assistants connect to tools, data and workflows, explained simply.',
    '/blog/irctc-tatkal-system-design': 'Load balancing, bots, the seat ledger, and why you can pay and still lose the seat.',
    '/blog/ai-inside-every-tool-future': 'What happens when AI is built into everything, not just an add-on?',
    '/blog/hidden-ai-war-cybercriminals-2025': 'Real AI attacks, and how people and companies can protect themselves.',
    '/blog/traditional-cybersecurity-dead-ai-revolution': 'Are we prepared for AI attacks, or still using outdated tools?',
    '/blog/certificates-computer-science-2025-guide': 'It depends on how you use them, your goals and your real-world experience.',
    '/blog/learning-to-code-beyond-syntax': 'What a real project taught me, and simple steps you can start today.',
    '/blog/stop-asking-which-language-is-best': 'There is no best language. What matters is what you want to build.',
    '/blog/india-talent-ai-chatgpt-deepseek-future': 'A computer science student’s honest question about India, AI and our future.',

    '/projects/smartmess': 'A hostel mess app for menus, attendance, meal ratings and tracked complaints.',
    '/projects/dev-portfolio-admin-panel': 'An admin panel for this portfolio’s contact messages and newsletter subscriptions.',
    '/projects/real-time-chat-app': 'Real-time chat with online status and image uploads, built with Socket.IO.',
    '/projects/mern-product-store': 'A store app to add, edit and delete products, with dark and light mode.',
    '/projects/notes-app': 'A notes app to add, edit and delete notes.',
    '/projects/aireel-studio': 'Turns uploaded images and a short text into a vertical video with a voiceover.',
    '/projects/glass-morphism-calculator': 'A responsive calculator with a glass-style design.',
    '/projects/custom-captcha-generator': 'Makes random CAPTCHA codes and checks the answer in real time.',
    '/projects/taskmaster-pro': 'A todo app with dark mode, a focus timer, search and filters.',
    '/projects/flappy-bird-game': 'A Flappy Bird clone for the browser, built with HTML, CSS and JavaScript.',
    '/projects/pdf-to-audio-book': 'A Python tool that turns PDF documents into audiobooks with text-to-speech.',
    '/projects/shopease': 'A responsive shopping website with product browsing and a cart.',
    '/projects/dishdash': 'A responsive, animated food delivery website.',
    '/projects/python-grocery-store': 'A grocery store app for products and orders, built with Python, Flask and MySQL.',
    '/projects/buildmyteam': 'Helps colleges run hackathons: team formation, join requests and team workspaces.',
    '/projects/focusguard': 'Watches your webcam and alerts you when you keep looking at your phone.',
    '/projects/truecert': 'Issues digital certificates that anyone can check with a QR code.',
    '/projects/fire-detection-alert-system': 'Watches a webcam for fire and sounds an alert.',
    '/projects/ziplink': 'A URL shortener built with Flask, SQLite and Tailwind CSS.',
    '/projects/instax': 'A social media app built with Next.js, React, TypeScript and PostgreSQL.',
    '/projects/rag-ai-teaching-assistant': 'Answers questions about a video course and cites the video and timestamp.',
    '/projects/spotify-clone': 'A music streaming app built with React, TypeScript, Node.js and MongoDB.',
    '/projects/kanoon-mate': 'Explains legal notices, summons and FIR copies in plain Hindi and English.',
    '/projects/smart-lms': 'A course platform where educators publish courses and lectures.',
    '/projects/insightaudio': 'Turns YouTube links and recordings into summaries, task lists and a transcript.',
    '/projects/taptrail': 'Short links with QR codes and click stats that leave out bots.',
    '/projects/dev-portfolio': 'How this website works, from its AI chat to its payments.',
}

const firstSentence = (text) => text.split(/(?<=\.)\s(?=[A-Z])/)[0]
/** An old post's title may start with an emoji; the image shows its words. */
const words = (text) => text.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D]/gu, '').trim()
const page = (path, { title, lede = '' }) => ({ path, kind: '', title, line: firstSentence(lede) })

export const covers = () => {
    const list = [
        page('/about', STATIC_HEADS['/about']),
        page('/projects', { title: PROJECTS_TITLE, lede: PROJECTS_LEDE }),
        page('/journey', journeyHead(journeyData)),
        page('/services', servicesHead(servicesData, PRICE_RULE)),
        page('/blog', STATIC_HEADS['/blog']),
        page('/updates', updatesHead(updates)),
        page('/booknow', { title: STATIC['/booknow'].heading }),
        page('/support', { title: STATIC['/support'].heading }),
        page('/privacy', STATIC_HEADS['/privacy']),
        page('/terms', STATIC_HEADS['/terms']),
        page('/refund', STATIC_HEADS['/refund']),
        ...servicesData.map((service) => ({ path: service.path, kind: 'Service', title: service.title, line: service.summary })),
        ...[...getPublishedBlogs(), ...archivedBlogsData].map((post) => ({ path: `/blog/${post.slug}`, kind: 'Engineering note', title: words(post.title), line: firstSentence(post.excerpt || '') })),
        ...projectsData.map((project) => ({ path: `/projects/${project.slug}`, kind: 'Project', title: project.title, line: firstSentence(projectSummary(project)), accent: project.accent })),
    ].map((cover) => {
        if (!hasCover(cover.path)) throw new Error(`og: ${cover.path} has a cover but seo.js gives it none`)
        return { ...cover, line: LINES[cover.path] || cover.line, file: coverPath(cover.path), url: absoluteUrl(cover.path).replace('https://', '') }
    })
    for (const path of Object.keys(LINES)) if (!list.some((cover) => cover.path === path)) throw new Error(`og: ${path} has a line but no page`)
    return list
}
