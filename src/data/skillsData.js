// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The Skills section on Home (/#skills), the only place skills are listed
// (D-227). `note` says what the group is used for (read by the assistant): only facts from
// projectsData.js. Which projects use a skill is worked out in
// src/lib/skillUsage.js, never typed here.

export const skillGroups = [
    {
        id: 'languages',
        title: 'Languages',
        note: 'Python for my AI, audio and computer vision projects, and JavaScript for browser apps and games.',
        skills: ['Python', 'JavaScript', 'SQL', 'Java', 'C'],
    },
    {
        id: 'frontend',
        title: 'Frontend',
        note: 'React for apps such as Smart LMS and Kanoon Mate, most of them styled with Tailwind CSS.',
        skills: ['React.js', 'Tailwind CSS', 'HTML5 & CSS3', 'Responsive Design', 'Bootstrap'],
    },
    {
        id: 'backend',
        title: 'Backend',
        note: 'Node.js and Express behind my MERN apps, with sign-in on most of them, and Flask for Python web apps.',
        skills: ['Node.js', 'Express.js', 'Authentication', 'Flask', 'REST APIs'],
    },
    {
        id: 'databases-tools',
        title: 'Databases & tools',
        note: 'MongoDB for my MERN apps, MySQL for a grocery store system, and Prisma with PostgreSQL for InstaX.',
        skills: ['MongoDB', 'MySQL', 'Prisma', 'Git & GitHub', 'VS Code', 'Postman', 'Google Cloud Platform'],
    },
    {
        id: 'data-science',
        title: 'Data science',
        note: 'Pandas and Scikit-learn find the right lecture passage in my RAG assistant. NumPy is in my two webcam projects.',
        skills: ['NumPy', 'Pandas', 'Scikit-learn', 'Matplotlib', 'Seaborn', 'Data Analysis', 'Jupyter Notebooks', 'Google Colab', 'Kaggle'],
    },
]
