// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Recruiter view (/recruiter, D-158): selection and order only. Every fact is
// read from the existing data files (projectsData, journeyData, aboutData,
// skillsData, blogsData, siteStatus) by src/lib/recruiter.js; this file only
// says which entries to show and in what order. Nothing here may add a claim,
// date, number or link that the repo data does not already hold.

/**
 * Projects, strongest first. InstaX leads: the clearest full-stack and
 * relational-data case. Together the six cover full-stack product work,
 * applied AI (RAG, speech, OCR), database design and a shipped SaaS flow.
 */
export const RECRUITER_PROJECTS = [
    'instax',
    'kanoon-mate',
    'rag-ai-teaching-assistant',
    'smart-lms',
    'insightaudio',
    'smartmess',
]

/**
 * One line per project: what it shows a reviewer, in engineering terms. Each
 * line restates the project's own architecture and key decisions
 * (projectsData); it adds no feature, number or result.
 */
export const PROJECT_FOCUS = {
    instax: 'Server-first Next.js app on a relational social graph (Prisma, Neon PostgreSQL), with optimistic UI and CDN media uploads.',
    'kanoon-mate': 'MERN app that pairs OCR and PDF parsing with Gemini to turn legal documents into plain-language guidance, with voice input.',
    'rag-ai-teaching-assistant': 'End-to-end Python RAG pipeline: Whisper transcription, embeddings and retrieval that cite the exact video and timestamp.',
    'smart-lms': 'Complete SaaS flow on MERN: Google OAuth sign-in, student and instructor dashboards, Razorpay checkout with webhook verification, and Gemini semantic course search.',
    insightaudio: 'Audio and video to searchable knowledge: speech-to-text, chunking, ChromaDB vector search and LangChain answers.',
    smartmess: 'MERN platform for hostel mess operations: menus, digital attendance, feedback and complaints, with an admin analytics dashboard and JWT auth.',
}

/** Short labels for long project titles where a skill links to them. */
export const SHORT_TITLES = {
    'kanoon-mate': 'Kanoon-Mate',
    'rag-ai-teaching-assistant': 'RAG Teaching Assistant',
    'python-grocery-store': 'Grocery Store App',
    'mern-linkedin-clone': 'LinkedIn Clone',
}

/**
 * Journey entries that are a project's verified outcome (the event it was
 * built and shown at). The text shown is the journey entry's own outcome.
 */
export const PROJECT_EVENTS = {
    'kanoon-mate': 'nerds-hack-days-kanoonmate-2026',
    smartmess: 'techx26-hackathon-2026',
}

/**
 * Experience and leadership, newest first (journeyData ids). `summary` is a
 * shorter, plainer restatement of the journey entry's own description and
 * outcome (no new duties, numbers or results); the dates, organisation, place
 * and stack still come from journeyData. `group` splits work from leadership.
 */
export const RECRUITER_EXPERIENCE = [
    {
        id: 'ashoksoft-fullstack-intern-2026',
        group: 'work',
        title: 'Full-stack Developer Intern',
        summary: 'Three-month remote internship, completed: built and debugged features across the frontend, backend APIs and database in a working product team, using Git-based workflows.',
    },
    {
        id: 'samarth-internship-2026',
        group: 'work',
        title: 'Industrial Trainee, Samarth Internship 2.0',
        summary: 'Industrial training with technical visits to CSIR-CDRI, AKTU Labs and CCS Airport, covering research infrastructure, logistics control systems and automated production lines. Completed with a certificate and a letter of recommendation.',
    },
    {
        id: 'codec-mern-internship-2025',
        group: 'work',
        title: 'MERN Stack Developer Intern',
        summary: 'One-month AICTE-approved internship building frontend and backend modules with React, Node.js, Express and MongoDB, and testing APIs in Postman.',
    },
    {
        id: 'osci-uttar-pradesh-state-lead-2026',
        group: 'leadership',
        title: 'Uttar Pradesh State Lead',
        summary: 'Co-leads the state chapter: connects students, contributors, colleges and tech communities with open-source projects, and runs regional community initiatives.',
    },
    {
        id: 'ecsoc-open-source-2026',
        group: 'leadership',
        title: 'Open-source Contributor, ECSoC 2026',
        summary: 'Accepted into the UI Components track, building and improving reusable React and Tailwind components with a global contributor community.',
    },
]

/** Hackathons and startup events (journeyData ids), newest first. */
export const RECRUITER_ACHIEVEMENTS = [
    'lenovo-leap-hackathon-2026',
    'build-with-swytchcode-paytm-2026',
    'nerds-hack-days-kanoonmate-2026',
    'techx26-hackathon-2026',
    'launchpad-startup-2026',
    'xto10x-hackathon-2025',
    'kalpathon-hackathon-2025',
]

/** Certifications and programmes (journeyData ids), newest first. */
export const RECRUITER_CERTIFICATIONS = [
    'code-with-harry-data-science-2026',
    'ultimate-webdev-course-2025',
    'python-bootcamp-2025',
    'gemini-data-scientist-2025',
    'iitmandi-ai-minor-2025',
]

/**
 * Technical skills, grouped the way a hiring team reads them. Names follow the
 * owner's list and the knowledge base (lib/chat/knowledge-base.json skills,
 * resume). `match` are projectsData stack names and `uses` are project slugs
 * whose architecture names the tool without listing it in the stack; together
 * they give each group its "Used in" projects. No levels or percentages.
 */
export const RECRUITER_SKILLS = [
    {
        id: 'languages',
        title: 'Programming languages',
        skills: [
            { name: 'JavaScript', match: ['JavaScript'] },
            { name: 'TypeScript', match: ['TypeScript'] },
            { name: 'Python', match: ['Python'] },
            { name: 'SQL', match: ['PostgreSQL', 'MySQL', 'SQLite'] },
        ],
    },
    {
        id: 'frontend',
        title: 'Frontend development',
        skills: [
            { name: 'React.js', match: ['React'] },
            { name: 'Next.js', match: ['Next.js'] },
            { name: 'HTML5', match: [] },
            { name: 'CSS3', match: [] },
            { name: 'Tailwind CSS', match: ['Tailwind CSS'] },
            { name: 'Shadcn/UI', match: ['Shadcn/UI', 'shadcn/ui'] },
            { name: 'Redux Toolkit', match: ['Redux Toolkit'] },
        ],
    },
    {
        id: 'backend',
        title: 'Backend development',
        skills: [
            { name: 'Node.js', match: ['Node.js'] },
            { name: 'Express.js', match: ['Express', 'Express.js'] },
            { name: 'REST APIs', match: ['REST API'] },
            { name: 'WebSockets', match: ['Socket.IO'] },
            { name: 'Socket.IO', match: ['Socket.IO'] },
            { name: 'Payments (Razorpay)', match: ['Razorpay'] },
        ],
    },
    {
        id: 'data',
        title: 'Databases and ORM',
        skills: [
            { name: 'PostgreSQL', match: ['PostgreSQL'] },
            { name: 'MongoDB', match: ['MongoDB'] },
            { name: 'Prisma ORM', match: ['Prisma'] },
            { name: 'Mongoose', match: ['Mongoose'] },
        ],
    },
    {
        id: 'ml',
        title: 'AI and machine learning',
        skills: [
            { name: 'Machine learning', match: ['Scikit-Learn', 'Scikit-learn', 'PyTorch'] },
            { name: 'Data science', match: ['Pandas'] },
            { name: 'NumPy', match: ['NumPy'] },
            { name: 'Pandas', match: ['Pandas'] },
            { name: 'Scikit-learn', match: ['Scikit-Learn', 'Scikit-learn'] },
        ],
    },
    {
        id: 'genai',
        title: 'Generative AI',
        skills: [
            { name: 'LLM integration', match: ['Google Gemini API', 'Mistral AI', 'Ollama'], keys: ['Gemini', 'Mistral', 'LLM'] },
            { name: 'RAG', match: ['LangChain', 'ChromaDB'], uses: ['rag-ai-teaching-assistant'], keys: ['RAG', 'retrieval', 'embedding'] },
            { name: 'Prompt engineering', match: ['Google Gemini API'], keys: ['prompt', 'Gemini'] },
            { name: 'AI agents', match: [] },
        ],
    },
    {
        id: 'cloud',
        title: 'Cloud and deployment',
        skills: [
            { name: 'Vercel', match: ['Vercel'] },
            { name: 'Render', match: ['Render'] },
            { name: 'Cloudflare Workers', match: ['Cloudflare Workers'] },
            { name: 'Neon', match: ['Neon'], uses: ['instax'], keys: ['Neon'] },
            { name: 'MongoDB Atlas', match: ['MongoDB Atlas'], uses: ['smart-lms'], keys: ['Atlas'] },
        ],
    },
    {
        id: 'tools',
        title: 'Developer tools',
        skills: [
            { name: 'Git', match: [] },
            { name: 'GitHub', match: [] },
            { name: 'Postman', match: ['Postman'] },
            { name: 'VS Code', match: [] },
            { name: 'CI/CD', match: [] },
        ],
    },
    {
        id: 'cs',
        title: 'Engineering fundamentals',
        skills: [
            { name: 'Data structures and algorithms', match: [] },
            { name: 'System design', match: [], notes: 'System Design' },
            { name: 'Database design', match: [], uses: ['instax', 'smart-lms'], keys: ['index', 'schema', 'relational'] },
            { name: 'Authentication and API security', match: ['JWT', 'Google OAuth 2.0', 'Clerk'] },
        ],
    },
]

/** Coding and professional profiles (the links the Contact page lists). */
export const RECRUITER_PROFILES = ['GitHub', 'LinkedIn', 'LeetCode', 'GeeksforGeeks', 'Kaggle']

/** The section index: id → number and label (the sticky nav and the rail). */
export const RECRUITER_SECTIONS = [
    { id: 'rv-intro', label: 'Introduction' },
    { id: 'rv-summary', label: 'Summary' },
    { id: 'rv-experience', label: 'Experience' },
    { id: 'rv-projects', label: 'Projects' },
    { id: 'rv-skills', label: 'Skills' },
    { id: 'rv-education', label: 'Education' },
    { id: 'rv-achievements', label: 'Achievements' },
    { id: 'rv-notes', label: 'Notes' },
    { id: 'rv-profiles', label: 'Profiles' },
    { id: 'rv-contact', label: 'Resume' },
]
