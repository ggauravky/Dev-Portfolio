// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The Skills section on Home (/#skills), the only place skills are listed
// (D-227). `note` says what the group is used for (read by the assistant): only facts from
// projectsData.js. Which projects use a skill is worked out in
// src/lib/skillUsage.js, never typed here.

// Strongest first in each group. A skill is listed only with proof in a project,
// the journey or the code (D-249).

export const skillGroups = [
    {
        id: 'languages',
        title: 'Languages',
        note: 'Python for my AI, audio and computer vision projects, JavaScript for browser apps and games, and TypeScript for InstaX, my Spotify clone and this site.',
        skills: ['Python', 'JavaScript', 'TypeScript', 'SQL', 'Java', 'C'],
    },
    {
        id: 'frontend',
        title: 'Frontend',
        note: 'React for apps such as Smart LMS and Kanoon Mate, most of them styled with Tailwind CSS, and Next.js for TapTrail and InstaX.',
        skills: ['React.js', 'Next.js', 'Tailwind CSS', 'Framer Motion', 'HTML5 & CSS3', 'Responsive Design', 'Bootstrap'],
    },
    {
        id: 'backend',
        title: 'Backend',
        note: 'Node.js and Express behind my MERN apps, with sign-in on most of them, Socket.io for live chat, Razorpay payments on this site, and Flask for Python web apps. Firebase handles Google sign-in in Smart LMS.',
        skills: ['Node.js', 'Express.js', 'REST APIs', 'JWT & OAuth', 'Socket.io', 'Payment Integration', 'Flask', 'Firebase'],
    },
    {
        id: 'databases',
        title: 'Databases',
        note: 'MongoDB for my MERN apps, MySQL for a grocery store system, and Prisma with PostgreSQL for TapTrail and InstaX.',
        skills: ['MongoDB', 'PostgreSQL', 'MySQL', 'Prisma'],
    },
    {
        id: 'ai-ml',
        title: 'AI & ML',
        note: 'Whisper, embeddings and Gemini in my RAG assistant and InsightAudio, and the assistant on this site.',
        skills: ['RAG', 'LLM Integration', 'Gemini API', 'Vector Embeddings', 'Whisper', 'Prompt Engineering', 'Streamlit'],
    },
    {
        id: 'data-science',
        title: 'Data science',
        note: 'Pandas and Scikit-learn find the right lecture passage in my RAG assistant. NumPy is in my two webcam projects.',
        skills: ['NumPy', 'Pandas', 'Scikit-learn', 'Matplotlib', 'Seaborn', 'Data Analysis', 'Jupyter Notebooks', 'Google Colab', 'Kaggle'],
    },
    {
        id: 'cloud-devops',
        title: 'Cloud & DevOps',
        note: 'Vercel and Render host most of my live apps, Cloudinary stores uploads in several of them, and GitHub Actions checks every change to this site.',
        skills: ['Vercel', 'Render', 'Cloudinary', 'CI/CD', 'Git & GitHub', 'Google Cloud Platform', 'Postman', 'VS Code'],
    },
]
