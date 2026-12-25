// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Centralized projects data - single source of truth
// Better performance by keeping data separate from component

export const projectsData = [
    {
        id: 1,
        slug: "smartmess",
        year: 2026,
        short: "hostel mess management",
        language: "javascript",
        isCollaborative: true,
        team: [
            {
                name: "Gaurav Kumar Yadav",
                role: "Full Stack Developer",
                portfolio: "https://ggauravky.vercel.app/"
            },
            {
                name: "Nikhil Aggrahari",
                role: "Backend Developer",
                portfolio: "https://nikhilxagr.vercel.app/"
            },
            {
                name: "Devansh Yadav",
                role: "Frontend Developer",
                portfolio: "https://ydevansh.vercel.app/"
            }
        ],
        featured: true,
        title: "SmartMess",
        description: "Comprehensive hostel mess management platform with real-time menu visibility, digital attendance, a student feedback & rating system, complaint portal, and an admin analytics dashboard.",
        techStack: ["React", "Node.js", "Express", "MongoDB", "JWT", "Vercel"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/SmartMess",
        demo: "https://smartmesslms.vercel.app/",
        image: "/images/projects/smartmess.png",
        screenshots: ["/images/projects/smartmess.png"],
        problem: "Hostel mess management was entirely manual and disconnected. Students had no way to check the menu before walking to the mess, feedback disappeared into informal WhatsApp groups, attendance was tracked on paper prone to errors, and management had zero data on food preferences or quality trends - leading to food wastage, long queues, and low student satisfaction.",
        solution: "SmartMess is a full-stack digital platform bridging students and mess administration. Students get real-time menu access for all four meals, a 1–5 star rating system with comments, single-click digital attendance, and a tracked complaint portal. Administrators get a menu management panel, student registration approval, an analytics dashboard for ratings and trends, complaint resolution workflows, and meal-wise attendance reports.",
        architecture: "React SPA (student & admin views) ↔ Express REST API (auth, menus, ratings, attendance, complaints) ↔ MongoDB Atlas. JWT-based role authentication separates student and admin routes. Deployed on Vercel (frontend) with serverless API functions handling backend logic.",
        diagrams: {
            system: `graph TD
    Client[React SPA Client] -->|REST API Requests| API[Express API Gateway]
    API -->|Auth Verification| JWT[JWT Security Middleware]
    API -->|ORM Data Sync| DB[(MongoDB Atlas)]
    API -->|Admin Panel| Admin[Management Analytics Dashboard]`,
            flow: `sequenceDiagram
    autonumber
    Student->>React Client: Select Meal & Attendance
    React Client->>Express API: POST /api/attendance (Bearer Token)
    Express API->>JWT Middleware: Validate Session Role
    JWT Middleware-->>Express API: Authorized (Student Role)
    Express API->>MongoDB: Insert Attendance Record
    MongoDB-->>Express API: Success Confirmation
    Express API-->>React Client: 201 Created Response`,
            database: `erDiagram
    USER ||--o{ ATTENDANCE : records
    USER ||--o{ COMPLAINT : submits
    MENU ||--o{ RATING : receives
    USER {
        ObjectId _id
        string email
        string role
    }
    MENU {
        ObjectId _id
        string mealType
        array items
    }`
        },
        keyDecisions: [
            "Role-based JWT authentication - a single token payload encodes the role (student / admin) to keep route protection simple without a separate permissions service",
            "MongoDB for all entities - flexible schema accommodated menu items, ratings, attendance records, and complaints without rigid relational constraints",
            "Real-time menu stored in DB (not hardcoded) - admins can update breakfast/lunch/snacks/dinner any time without a new deployment",
            "Complaint status state machine (Open → In Review → Resolved) gives students transparency and reduces repeated follow-up messages",
            "Vercel serverless deployment - zero infrastructure management, automatic scaling for peak meal-time traffic spikes"
        ],
        lessonsLearned: [
            "Role-based access control must be enforced on every API route - never trust the client-sent role header alone",
            "Aggregation pipelines in MongoDB made rating trend analytics (average per meal, per week) dramatically simpler than post-processing in JavaScript",
            "Digital attendance UX matters as much as the feature itself - a single large tap target beats a small checkbox for rushed students",
            "Admin dashboards need pagination from day one; loading all attendance records at once becomes a performance problem quickly"
        ]
    },
    {
        id: 2,
        slug: "dev-portfolio-admin-panel",
        year: 2026,
        short: "admin for this portfolio",
        language: "javascript",
        featured: true,
        title: "Dev Portfolio Admin Panel",
        description: "Blazing-fast admin panel for managing portfolio backend data - contact messages, newsletter subscriptions - with JWT auth, smart filtering, full CRUD operations, and a professional analytics dashboard.",
        techStack: ["React", "Node.js", "Express", "MongoDB", "JWT", "Tailwind CSS", "Vercel"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/Dev-Portfolio-Admin-Panel",
        demo: "https://ggauravkyadmin.vercel.app",
        image: "/images/projects/admin.png",
        screenshots: ["/images/projects/admin.png"],
        problem: "Managing portfolio backend data (contact form submissions, newsletter subscribers) through direct MongoDB queries or generic database tools was slow, offered no filtering or search, had a poor UX, and made routine data operations unnecessarily time-consuming.",
        solution: "Built a purpose-built admin panel that provides instant access to all contact messages and newsletter subscriptions with powerful search, sort, and filter capabilities. Full CRUD operations are available through an intuitive UI, with a professional analytics dashboard for data visualization. JWT-based authentication with protected routes keeps the panel secure.",
        architecture: "React SPA (protected routes via JWT stored in memory) ↔ Express REST API (same backend as the main portfolio) ↔ MongoDB Atlas (Contact and Newsletter collections). Axios interceptors attach the JWT header to every request and handle 401 token expiry redirects automatically. Deployed on Vercel.",
        keyDecisions: [
            "Separate standalone React app (not embedded in the portfolio) - keeps the admin surface isolated, reducing attack vectors and allowing independent deployment",
            "JWT stored in memory (not localStorage) during the session - prevents XSS token theft while keeping the UX seamless",
            "Axios request interceptors for auth headers - eliminates repetitive token attachment in every API call across the codebase",
            "Client-side search and filter on fetched data - avoids round-trips for every filter change, making the panel feel instant for typical data volumes",
            "Reused the existing portfolio backend API - no duplicate server infrastructure needed for the admin layer"
        ],
        lessonsLearned: [
            "Axios interceptors for 401 handling must avoid infinite retry loops - a flag to track if a refresh is already in-flight is essential",
            "Admin panels need confirmation modals for destructive actions (delete); optimistic deletes without confirmation erode trust when misclicked",
            "Pagination with a page-size selector (25 / 50 / 100) accommodates both quick scans and bulk review workflows equally well",
            "Building on top of an existing backend API surfaces design inconsistencies (response shape differences) that were never noticed on the frontend before"
        ]
    },
    {
        id: 3,
        slug: "real-time-chat-app",
        year: 2025,
        short: "live chat with presence",
        language: "javascript",
        accent: "#7dd3fc",
        featured: true,
        title: "Real-Time Chat App",
        description: "Full-stack chat application with JWT authentication, Socket.IO for real-time messaging, online/offline status, and Cloudinary image uploads. Features modern UI with theme customization.",
        techStack: ["React", "Node.js", "Socket.IO", "MongoDB", "JWT", "Cloudinary"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/chat-app",
        demo: "https://chat-app-6ly8.onrender.com/",
        image: "/images/projects/chatapp.png",
        screenshots: ["/images/projects/chatapp.png"],
        problem: "People who chat expect messages and online status to appear straight away. An app that keeps asking the server for news feels slow.",
        solution: "I built Chatty, a one-to-one chat app. You sign up, see who is online, and send text or images. It shows when someone is typing and when a message is delivered or read. You can also reply, delete, block, mute, post stories and change the theme.",
        caseStudy: {
            role: "This is a solo project. I built the React interface, the Express API, the Socket.IO events and the MongoDB models, and put it live on Render.",
            shot: "/images/projects/chatapp.png",
            caption: "The contact list with its online filter, before a chat is opened.",
            challenge: "The hard part was keeping both people’s screens in step, because they are not always online together. A message can be sent, delivered or read. I save that status in MongoDB first, then send a live event if the other person is connected. If they are not, the right status is waiting when they come back.",
            result: "The app is live. It runs on a free plan, so the first visit after a quiet spell can take about a minute to load."
        },
        architecture: "React app with Zustand stores ↔ Express API for sign-in, messages and profiles ↔ Socket.IO for live events ↔ MongoDB Atlas for users and messages ↔ Cloudinary for images",
        diagrams: {
            system: `graph TD
    Client[React SPA Client] <-->|Socket.IO Bidirectional WebSockets| WSServer[Socket.IO Server Namespace]
    Client -->|HTTP REST Requests| REST[Express Auth API]
    REST -->|User Profile & Sessions| DB[(MongoDB Atlas)]
    REST -->|Media Asset Delivery| CDN[Cloudinary Media CDN]`,
            flow: `sequenceDiagram
    autonumber
    Sender->>React Client: Type Message & Hit Send
    React Client->>Socket.IO Server: emit("send_message", payload)
    Socket.IO Server->>MongoDB: Save Message Schema
    Socket.IO Server-->>Receiver: io.to(roomId).emit("receive_message")
    Receiver->>React Client: Render Message Bubble Optimistically`,
            database: `erDiagram
    USER ||--o{ MESSAGE : sends
    ROOM ||--o{ MESSAGE : contains
    USER {
        ObjectId _id
        string username
        string avatarUrl
    }
    MESSAGE {
        ObjectId _id
        string senderId
        string content
        date createdAt
    }`
        },
        keyDecisions: [
            "Socket.IO over raw WebSockets - It reconnects by itself when the connection drops",
            "JWT in an HTTP-only cookie - Scripts on the page cannot read the token",
            "Cloudinary for images - The database stores a link, not the file",
            "Older messages on request - A chat loads 30 messages at a time"
        ],
        lessonsLearned: [
            "Socket listeners must be removed when a chat closes, or old ones keep running",
            "CORS has to be set for the API and for the socket connection separately"
        ]
    },
    {
        id: 4,
        slug: "mern-product-store",
        year: 2025,
        short: "product management app",
        language: "javascript",
        title: "MERN Product Store",
        description: "Modern e-commerce product management system with CRUD operations, dark/light mode toggle, smooth Framer Motion animations, and responsive design using Chakra UI.",
        techStack: ["React", "Node.js", "MongoDB", "Express", "Chakra UI", "Framer Motion"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/mern-product-store",
        demo: "https://g-mern-product-store.onrender.com/",
        image: "/images/projects/prod.png",
        screenshots: ["/images/projects/prod.png"],
        problem: "Needed a full CRUD product management dashboard that feels polished and modern, with theme persistence across sessions - without building a complex custom design system from scratch.",
        solution: "Leveraged Chakra UI's built-in dark/light mode with localStorage persistence. Framer Motion handled all transition animations declaratively. Express + MongoDB provided a clean REST API for CRUD operations with Mongoose schema validation.",
        architecture: "React Vite frontend (Zustand global store) ↔ Express REST API (/api/products CRUD) ↔ MongoDB Atlas. Chakra UI's ColorModeProvider wraps the app for theme management. Framer Motion AnimatePresence handles page and list transitions.",
        keyDecisions: [
            "Zustand over Redux - far less boilerplate for this scale without sacrificing reactivity",
            "Chakra UI's built-in dark mode saved days of custom CSS theming work",
            "Framer Motion AnimatePresence for list add/remove animations to keep delete UX smooth",
            "Mongoose schema validation on the backend as the final guard against bad data regardless of frontend state"
        ],
        lessonsLearned: [
            "Zustand's persist middleware makes localStorage sync effortless, but needs careful key namespacing to avoid stale data",
            "Chakra UI component defaults override Tailwind utilities - mixing both requires explicit specificity management",
            "Framer Motion initial/animate/exit props must be kept simple; complex keyframe chains can cause layout jank on mobile"
        ]
    },
    {
        id: 5,
        slug: "notes-app",
        year: 2025,
        short: "simple notes app",
        language: "javascript",
        title: "Notes App",
        description: "Full-featured notes application with add, edit, delete functionality. Shows updated timestamps with complete backend integration and MongoDB database for secure storage.",
        techStack: ["React", "Node.js", "Express", "MongoDB", "REST API"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/notes-app-mern-stack",
        demo: "#",
        image: "/images/projects/comming-soon.png",
        screenshots: ["/images/projects/comming-soon.png"],
        problem: "Most notes apps either lack backend persistence (localStorage-only) or are too complex for quick daily use. The goal was a minimal, production-backed notes manager with proper CRUD and timestamp tracking.",
        solution: "Built a clean MERN stack app where each note is stored in MongoDB with createdAt and updatedAt timestamps auto-managed by Mongoose. The React frontend communicates through a REST API, with optimistic updates for instant UI feedback.",
        architecture: "React SPA (useState + fetch) ↔ Express /api/notes REST endpoints ↔ MongoDB Atlas (Mongoose). No third-party auth - scoped as a personal tool. Deployed on Render (backend) and Vercel (frontend).",
        keyDecisions: [
            "Mongoose timestamps: true to auto-track createdAt and updatedAt without manual code",
            "Optimistic updates - UI updates immediately on user action, then syncs with server in background",
            "Kept the stack minimal (no Redux, no auth layer) to focus on core CRUD mastery"
        ],
        lessonsLearned: [
            "Optimistic updates require careful rollback logic when the server request fails",
            "MongoDB ObjectId must be handled as a string in React state to avoid comparison bugs",
            "Clean API design (consistent response shapes) makes frontend error handling significantly simpler"
        ]
    },
    {
        id: 6,
        slug: "aireel-studio",
        year: 2025,
        short: "images and text to narrated video",
        language: "python",
        title: "AIReel Studio",
        description: "Turns uploaded images and a short text into a vertical video with a spoken voiceover. Built with Flask, ElevenLabs for the speech and ffmpeg for the video.",
        techStack: [
            "Python",
            "Flask",
            "ffmpeg",
            "ElevenLabs API"
        ],
        categories: ["Python", "AI/ML"],
        github: "https://github.com/ggauravky/Python-Projects/tree/main/001%20AI%20Reel-Studio",
        demo: "#",
        image: "/images/projects/aireelstp.png",
        screenshots: ["/images/projects/aireelstp.png"],
        problem: "A short narrated video needs a voiceover, pictures timed to it and a vertical format. Doing each part by hand is slow.",
        solution: "You upload images and type the text on one page. ElevenLabs reads the text aloud, and ffmpeg shows each image for one second over that audio in a 1080 × 1920 video. A gallery page lists the finished videos.",
        architecture: "Flask saves the images and text in a folder per video → a worker script looks for new folders every 4 seconds → ElevenLabs turns the text into audio → ffmpeg joins the images and audio → the gallery page lists the video",
        keyDecisions: [
            "Separate worker script - the web page does not wait for the speech or the video to finish",
            "Finished folders are listed in a text file - the worker does not make the same video twice",
            "Images are scaled and padded, not cropped - any shape fits the vertical frame"
        ],
        lessonsLearned: [
            "ffmpeg subprocess calls need careful timeout handling - processing can hang indefinitely",
            "API rate limits on ElevenLabs require queuing logic when processing multiple audio segments",
            "Video processing is CPU-intensive; a task queue (Celery) would be needed for production scale"
        ]
    },
    {
        id: 7,
        slug: "glass-morphism-calculator",
        year: 2025,
        short: "browser calculator",
        language: "javascript",
        title: "Glass-Morphism Calculator",
        description: "A beautiful, responsive calculator with glass-morphism design and full functionality. Features backdrop blur effects, smooth animations, keyboard support, and complete mathematical operations. Built with vanilla HTML, CSS, and JavaScript, showcasing advanced CSS techniques.",
        techStack: ["HTML5", "CSS3", "JavaScript", "Responsive Design"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/002%20calculator",
        demo: "https://gkycalculator.netlify.app/",
        image: "/images/projects/calculator.png",
        screenshots: ["/images/projects/calculator.png"],
        problem: "Standard calculator UIs feel outdated. The challenge was creating a visually stunning calculator using only vanilla HTML/CSS/JS (no frameworks), while ensuring keyboard accessibility and zero layout bugs.",
        solution: "Applied CSS backdrop-filter for the glass effect, CSS Grid for button layout, and CSS custom properties for consistent theming. Keyboard event listeners mapped to calculator operations, and a robust eval-free expression parser handled edge cases like double operators and leading decimals.",
        architecture: "Single HTML file with embedded CSS (CSS variables + Grid + backdrop-filter) and vanilla JS. Expression state managed in a simple string + operator object pattern. No build step - deployed directly on Netlify CDN.",
        keyDecisions: [
            "CSS Grid over Flexbox for the button layout - precise column spanning for '0' button is trivial with grid-column",
            "Avoided eval() for security - built a manual two-operand operator state machine instead",
            "CSS custom properties for the color palette so the theme can be swapped in one variable block",
            "Keyboard event listeners for full accessibility without any extra libraries"
        ],
        lessonsLearned: [
            "backdrop-filter has significant GPU cost on mobile - must test on real devices, not just desktop browsers",
            "Floating-point arithmetic quirks (0.1 + 0.2 = 0.30000000000000004) require toFixed() rounding for display",
            "Edge cases in calculator logic (e.g. pressing operator after result, chained operations) need exhaustive state testing"
        ]
    },
    {
        id: 8,
        slug: "custom-captcha-generator",
        year: 2025,
        short: "captcha demo",
        language: "javascript",
        title: "Custom CAPTCHA Generator",
        description: "A secure and interactive CAPTCHA generator with random character generation and real-time verification. Creates secure 6-character verification codes with textured background overlay, reload functionality, and instant verification feedback.",
        techStack: ["HTML5", "CSS3", "JavaScript", "FontAwesome"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/003%20captcha-generator",
        demo: "https://gcapcha.netlify.app/",
        image: "/images/projects/captcha.png",
        screenshots: ["/images/projects/captcha.png"],
        problem: "Third-party CAPTCHA services (reCAPTCHA, hCaptcha) are heavyweight - adding 100KB+ of external scripts, privacy concerns, and UI friction. A lightweight custom CAPTCHA demonstrates core security concepts without external dependencies.",
        solution: "Generated a random alphanumeric string and rendered it on an HTML5 Canvas with noise (random lines, dots, varied font sizes and rotations) to prevent simple OCR bypass. Client-side verification with case-insensitive comparison and instant visual feedback.",
        architecture: "Vanilla JS CAPTCHA engine: generateToken() creates a 6-char random string → Canvas API renders distorted text with noise overlay → User input compared via normalized string match → Visual success/error feedback via CSS class toggle. Zero external requests after page load.",
        keyDecisions: [
            "HTML5 Canvas for rendering to allow noise injection (random lines + rotated characters) that plain text can't provide",
            "Case-insensitive comparison to reduce user frustration without reducing security meaningfully",
            "Custom noise generator (random bezier lines + dot scatter) instead of image-based CAPTCHAs for zero server dependency",
            "Auto-refresh on wrong answer with a new token to prevent brute-force enumeration"
        ],
        lessonsLearned: [
            "Canvas pixel manipulation has cross-origin restrictions - must be careful with external image sources",
            "Too much noise makes CAPTCHAs inaccessible; balance is key for real-world usability",
            "Client-side CAPTCHA is a UI deterrent, not a security guarantee - server-side verification is always necessary in production"
        ]
    },
    {
        id: 9,
        slug: "taskmaster-pro",
        year: 2025,
        short: "todo list with focus timer",
        language: "javascript",
        title: "TaskMaster Pro - Advanced Todo App",
        description: "A comprehensive, modern todo list application with dark mode, focus timer, and AI-inspired features. Features natural language input processing, drag-and-drop task management, focus timer (Pomodoro technique), advanced filtering, search, and comprehensive statistics tracking.",
        techStack: ["HTML5", "CSS3", "JavaScript", "Local Storage", "Responsive Design"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/009%20Todo%20List%20-%20Advanced",
        demo: "https://gtodolista.netlify.app/",
        image: "/images/projects/todo-advanced.png",
        screenshots: ["/images/projects/todo-advanced.png"],
        problem: "Basic todo apps miss the key productivity mechanisms professionals need: focus timers, prioritization, progress visualization, and smart filtering. The goal was to build a feature-rich task manager with zero backend cost using only browser APIs.",
        solution: "Stored all task data in localStorage with a versioned JSON schema to support future migrations. Built a Pomodoro-style focus timer with Web Audio API alert tones. Natural language date parsing (e.g., 'tomorrow', 'next Monday') makes due-date entry frictionless. Drag-and-drop reordering used the HTML5 Drag API.",
        architecture: "Single-page vanilla JS app. Task model (objects array) serialized to localStorage. MVC-style: dataStore (model) → renderTasks() (view) → event listeners (controller). Timer mounted as a singleton to prevent duplicate intervals. CSS variables drive the dark/light theme.",
        keyDecisions: [
            "localStorage with JSON serialization - zero backend cost for a personal productivity tool",
            "HTML5 Drag API over a library (Sortable.js) to avoid 60KB dependency for one feature",
            "Web Audio API oscillator for Pomodoro alerts - no audio file needed, works offline",
            "CSS custom properties for theming - switching dark/light mode is a single data attribute change on <body>"
        ],
        lessonsLearned: [
            "localStorage has a 5MB limit; large task lists with attachments would need IndexedDB",
            "setInterval drifts over time - use Date.now() snapshots for accurate countdown timers",
            "Drag-and-drop on touch screens requires separate touch event listeners; the HTML5 Drag API is desktop-only"
        ]
    },
    {
        id: 10,
        slug: "flappy-bird-game",
        year: 2025,
        short: "browser game",
        language: "javascript",
        title: "Flappy Bird Game",
        description: "A fun browser-based Flappy Bird clone built using HTML, CSS, and JavaScript. Features smooth gameplay, gravity mechanics, collision detection, score tracking, and a restart option.",
        techStack: ["HTML5", "CSS3", "JavaScript", "Canvas API"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/005%20flappy-bird",
        demo: "https://flappy-bird-game-gaurav.netlify.app/",
        image: "/images/projects/flappy-bird.png",
        screenshots: ["/images/projects/flappy-bird.png"],
        problem: "Implementing game physics (gravity, velocity, collision) from scratch in a browser without a game engine - understanding the raw game loop pattern and how frame-rate-independent physics work.",
        solution: "Used requestAnimationFrame for a smooth 60fps game loop. Gravity is applied as a constant velocity increment each frame. AABB (axis-aligned bounding box) collision detection checks the bird's bounds against each pipe pair. Score increments when the bird successfully passes a pipe column.",
        architecture: "Single HTML5 Canvas element. Game state object (birdY, velocity, pipes[], score, isRunning). requestAnimationFrame loop → update(dt) physics step → draw() render step. Pipe objects are generated at fixed intervals and recycled from an object pool to avoid GC pressure.",
        keyDecisions: [
            "requestAnimationFrame over setInterval - syncs with display refresh rate and auto-pauses when tab is hidden",
            "AABB collision detection - sufficient for rectangular hitboxes without the complexity of pixel-perfect or SAT collision",
            "Object pooling for pipes - prevents garbage collection pauses that would cause frame drops mid-game",
            "Gravity as velocity += acceleration per frame - mirrors real physics and makes tuning intuitive"
        ],
        lessonsLearned: [
            "requestAnimationFrame passes a timestamp - always compute delta time (dt) to keep physics frame-rate independent",
            "Canvas state (fillStyle, font) must be saved/restored with save()/restore() to prevent draw calls bleeding into each other",
            "Game feel depends heavily on constant tuning - gravity, jump force, pipe gap, and speed all interact in non-obvious ways"
        ]
    },
    {
        id: 11,
        slug: "pdf-to-audio-book",
        year: 2025,
        short: "PDF to speech",
        language: "python",
        title: "PDF to Audio Book",
        description: "A Python tool that converts PDF documents into audiobooks using text-to-speech. Extracts text from PDF files and converts it into natural-sounding speech, making reading more accessible and convenient.",
        techStack: ["Python", "PyPDF2", "pyttsx3", "gTTS"],
        categories: ["Python"],
        github: "https://github.com/ggauravky/Python-Projects/tree/main/002%20PDF_to_Audio_Book_using_Python",
        demo: "#",
        image: "/images/projects/pdf-audio.png",
        screenshots: ["/images/projects/pdf-audio.png"],
        problem: "Long PDFs (textbooks, research papers, e-books) are hard to consume passively. Converting them to audio enables learning during commutes or workouts - but existing solutions are expensive or require cloud APIs for every request.",
        solution: "Used PyPDF2 for text extraction and gTTS (offline-capable mode) for TTS conversion. Handled multi-page PDFs by extracting text page-by-page and concatenating into a single synthesis job. Added a simple CLI with progress indicators. pyttsx3 used as an offline fallback when internet is unavailable.",
        architecture: "CLI Python script: pdf_reader.py → PyPDF2 extracts raw text per page → text_cleaner.py strips headers/footers/page numbers → tts_engine.py (gTTS or pyttsx3) synthesizes audio → output .mp3 saved locally. Config file controls language, speed, and engine choice.",
        keyDecisions: [
            "Dual TTS engine (gTTS + pyttsx3) - gTTS for better quality online, pyttsx3 for offline use without any API call",
            "Page-by-page extraction to handle malformed PDFs gracefully - one bad page doesn't crash the whole conversion",
            "CLI over GUI at this stage for composability - can pipe into other shell scripts or automation workflows",
            "Text cleaning step before TTS - raw PDF extraction includes a lot of noise (headers, footers, page numbers) that ruins audio quality"
        ],
        lessonsLearned: [
            "PDF text extraction is lossy - scanned PDFs (images) require OCR (pytesseract); PyPDF2 only handles text-layer PDFs",
            "gTTS splits large text into chunks automatically, but stitch quality depends on network latency between chunks",
            "Column-based PDF layouts (academic papers, magazines) extract text in wrong reading order - preprocessing is non-trivial"
        ]
    },
    {
        id: 12,
        slug: "shopease",
        year: 2025,
        short: "shopping site front end",
        language: "javascript",
        title: "ShopEase",
        description: "A responsive e-commerce shopping website with product browsing, cart management, and modern UI/UX design. Features a clean homepage with product categories, promotional banner, newsletter subscription popup, and intuitive cart management.",
        techStack: ["HTML5", "CSS3", "JavaScript", "Responsive Design"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/004%20ecommerce-website-master",
        demo: "https://gshoppingweb.netlify.app/",
        image: "/images/projects/shopease.png",
        screenshots: ["/images/projects/shopease.png"],
        problem: "Designing a realistic e-commerce frontend that handles cart state, promotional flows, animations, and responsiveness - without any framework - to understand the complexity frameworks solve.",
        solution: "Cart state managed in a JavaScript object synced to sessionStorage. Product catalog rendered dynamically from a JS array. Intersection Observer used for scroll-triggered product reveal animations. Newsletter popup uses a timed localStorage flag to avoid repeatedly annoying returning visitors.",
        architecture: "Multi-section HTML page: hero → categories → products (dynamically rendered) → banner → newsletter popup. JS modules: productStore.js, cartManager.js, uiAnimations.js. localStorage/sessionStorage persist cart and popup-seen flags. Zero backend - all state is client-side.",
        keyDecisions: [
            "sessionStorage for cart (cleared on tab close) to simulate real e-commerce session behavior",
            "Intersection Observer for product reveal animations - performant alternative to scroll event listeners",
            "localStorage flag for newsletter popup to respect user dismissal across page reloads",
            "CSS Grid for the product catalog layout - auto-fill with minmax() handles any screen width without media queries"
        ],
        lessonsLearned: [
            "Client-side cart without backend is always vulnerable to state loss - real e-commerce must persist server-side",
            "Intersection Observer thresholds need tuning per element size; small elements need lower thresholds to trigger reliably",
            "Promotional popups must be carefully timed - appearing too fast or too frequently kills conversion rates"
        ]
    },
    {
        id: 13,
        slug: "dishdash",
        year: 2025,
        short: "food delivery front end",
        language: "javascript",
        title: "DishDash",
        description: "A responsive and animated food delivery website with seamless UI/UX and interactivity. Features an interactive meal catalog, add-to-cart functionality, animated navigation, and a secure login/registration system.",
        techStack: ["HTML5", "CSS3", "JavaScript", "Responsive Design"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/006%20food%20delivery%20website",
        demo: "https://gfooddelievery.netlify.app/",
        image: "/images/projects/dishdash.png",
        screenshots: ["/images/projects/dishdash.png"],
        problem: "Building a food delivery UI that feels polished and fast (smooth animations, instant feedback) while maintaining accessibility and mobile performance - all without a frontend framework.",
        solution: "Implemented CSS scroll snap for the meal category carousel. Cart total recalculates in real time as items are added/removed. Mobile menu uses a CSS-only hamburger toggle (checkbox hack) with a smooth slide-in. All animations use GPU-composited properties (transform, opacity) to avoid layout reflows.",
        architecture: "HTML sections (hero, menu, cart sidebar, auth modal). CSS: custom properties + Grid + Flexbox + CSS scroll snap. JS: menuData array → dynamic menu rendering → cartManager (add/remove/update quantity) → auth form validation. No backend - prototype-level static site.",
        keyDecisions: [
            "CSS scroll snap for the category carousel - native smooth scrolling with snap points, zero JS required",
            "GPU-composited animations only (transform + opacity) - avoids costly layout and paint phases for smooth 60fps",
            "CSS-only hamburger menu toggle (checkbox + label) - works without JS, reduces interactive overhead",
            "Cart as a persistent JS object with a custom event system - any part of the UI can subscribe to cart changes"
        ],
        lessonsLearned: [
            "CSS scroll snap overscrolls on some Android browsers - always test on real devices, not just Chrome DevTools",
            "Auth modals need focus trapping (Tab key cycling within modal) for keyboard accessibility compliance",
            "Menu data as a JS array (not hardcoded HTML) was the right call - adding/removing items required zero HTML changes"
        ]
    },
    {
        id: 14,
        slug: "python-grocery-store",
        year: 2025,
        short: "grocery store management",
        language: "python",
        title: "Python Grocery Store Application",
        description: "A grocery store app for managing products and taking orders, built with Python, Flask and MySQL. Its pages, server and database are kept apart.",
        techStack: ["Python", "Flask", "MySQL", "HTML5", "CSS3", "JavaScript"],
        categories: ["Full Stack", "Python"],
        github: "https://github.com/ggauravky/Python-Projects/tree/main/004%20Grocery%20Store%20Application",
        demo: "https://gauravky.pythonanywhere.com/static/index.html",
        image: "/images/projects/grocery-store.png",
        screenshots: ["/images/projects/grocery-store.png"],
        problem: "A small shop that keeps products and orders in a notebook or spreadsheet can lose records and has no simple order history.",
        solution: "Three pages: a dashboard with total products, orders and revenue; a page to add, edit and delete products with a unit and a price; and a page to place an order under a customer name. Flask answers the pages with JSON, and MySQL stores the data.",
        architecture: "HTML, CSS and JavaScript pages → Flask server with routes such as /getProducts and /insertOrder → MySQL tables for products, units, orders and order details",
        keyDecisions: [
            "MySQL over MongoDB - products, units, orders and order details refer to each other, which fits related tables",
            "Raw SQL over an ORM - the queries are written by hand with mysql-connector",
            "SQL in its own files - products, orders and units each have one, separate from the Flask routes"
        ],
        lessonsLearned: [
            "Connection pooling matters - opening a new database connection for every request is slow",
            "SQL injection is easy without parameterized queries - use %s placeholders, never string formatting"
        ]
    },
    {
        id: 15,
        slug: "buildmyteam",
        year: 2026,
        short: "hackathon team building",
        language: "javascript",
        featured: true,
        title: "BuildMyTeam",
        description: "Production-oriented collaboration platform for colleges to manage hackathons, team formation, join requests, and team workspaces with secure role-based access.",
        techStack: ["React", "Node.js", "Express", "MongoDB", "JWT", "Tailwind CSS", "TanStack Query", "Zod"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/BuildMyTeam",
        demo: "https://buildmyteam.vercel.app/",
        image: "/images/projects/buildteam.png",
        screenshots: ["/images/projects/buildteam.png"],
        problem: "Student hackathon collaboration is usually fragmented across WhatsApp, spreadsheets, and random forms. Team discovery is chaotic, join requests are untracked, and admins have no centralized visibility into users, teams, and event participation.",
        solution: "Built a full-stack platform where students can discover hackathons, create teams, request to join via unique team codes, and collaborate through a shared workspace. Admins can approve/reject new users, monitor teams, and manage hackathon records from one dashboard.",
        architecture: "React (Vite) frontend with protected routes and query-driven state management ↔ Express REST API (auth, teams, hackathons, join requests, notifications, admin ops) ↔ MongoDB (users, teams, requests, events). Deployed with frontend on Vercel and backend on Render.",
        keyDecisions: [
            "Introduced a pending-user approval lifecycle so only vetted users can participate in team workflows",
            "Used join-code based team onboarding to simplify invites while still enforcing leader approval",
            "Added notification priorities and read/unread states so important team actions are not missed",
            "Applied Zod-based request validation and backend RBAC checks to secure all privileged operations",
            "Split frontend and backend deployments to keep scaling and release cycles independent"
        ],
        lessonsLearned: [
            "Join-request state transitions need strict server-side guards to prevent duplicate approvals",
            "Team collaboration tools become sticky only when discovery and onboarding are frictionless",
            "Role and status checks must happen in middleware, not only in UI route guards",
            "Operational dashboards should expose both user and team context to reduce admin decision time"
        ]
    },
    {
        id: 16,
        slug: "focusguard",
        year: 2026,
        short: "phone distraction alert",
        language: "python",
        featured: true,
        title: "FocusGuard",
        description: "AI-powered real-time attention monitor that detects sustained phone-looking behavior from webcam input and triggers alerts to reduce distraction and mindless scrolling.",
        techStack: ["Python", "OpenCV", "YOLOv4-tiny", "NumPy", "Computer Vision"],
        categories: ["AI/ML", "Python"],
        github: "https://github.com/ggauravky/FocusGuard",
        demo: "#",
        image: "/images/projects/focus.png",
        screenshots: ["/images/projects/focus.png"],
        problem: "People often lose focus while studying or working because attention drifts to phone usage. Most productivity tools are passive checklists that do not detect distraction behavior in real time.",
        solution: "Built a webcam-based monitoring pipeline that combines face detection and phone detection. When the system infers sustained phone-looking behavior for a configurable time window, it triggers an immediate audio alert and on-screen warning to interrupt distraction loops.",
        architecture: "Python app captures webcam frames → OpenCV + Haar features detect face/eyes/lips → YOLOv4-tiny detects phone class → geometric heuristics estimate phone-looking condition → timer-based confirmation logic fires audio alert via platform-specific beep fallback.",
        keyDecisions: [
            "Adopted a phone-first detection strategy so alerts depend on detected phone context rather than generic gaze drift",
            "Used YOLOv4-tiny through OpenCV DNN for lightweight real-time object detection on regular laptops",
            "Implemented threshold-based continuous-timer logic to reduce false alerts from brief glances",
            "Kept tuning parameters (confidence and threshold duration) configurable at runtime for different environments",
            "Added Windows beep fallback handling to keep alerts reliable across machine setups"
        ],
        lessonsLearned: [
            "Webcam lighting variance heavily affects confidence thresholds and must be tuned per user environment",
            "Geometry-based attention heuristics work well for practical use but are not equivalent to full eye-tracking",
            "Real-time UX needs clear state labels (no phone, phone too far, looking at phone) for trust and debugging",
            "Model download and startup experience should be optimized to reduce first-run friction"
        ]
    },
    {
        id: 17,
        slug: "truecert",
        year: 2026,
        short: "certificate issue and verification",
        language: "javascript",
        featured: true,
        title: "TrueCert",
        description: "Secure digital certificate issuance and verification platform with QR-based public validation, tamper detection, analytics, and issuer dashboard workflows.",
        techStack: ["React", "Node.js", "Express", "MongoDB", "JWT", "Cloudinary", "QR Code"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/TrueCert",
        demo: "#",
        image: "/images/projects/truecert.png",
        screenshots: ["/images/projects/truecert.png"],
        problem: "Traditional certificate workflows are easy to forge and hard to verify. Institutions need a reliable way to issue certificates, validate authenticity publicly, and track verification activity without manual intervention.",
        solution: "Developed a SaaS-style issuance system where authenticated issuers generate certificates with unique IDs, QR links, and SHA-256 signatures. Public users can verify authenticity instantly, while issuers can revoke compromised records and review scan analytics.",
        architecture: "React frontend (issuer dashboard + public verification pages) ↔ Express API (auth, certificate lifecycle, verification, analytics) ↔ MongoDB (issuer/certificate/scan data) + Cloudinary for generated PDF and media storage. Deployed on Vercel + Render.",
        keyDecisions: [
            "Created unique certificate identifiers with signed verification metadata to prevent easy forgery",
            "Used short-lived signed PDF access tokens with optional session binding for controlled document access",
            "Integrated QR-driven verification URLs to reduce friction for recruiters and institutions",
            "Added revocation and expiry handling directly in verification responses for transparent trust status",
            "Captured scan analytics (device and location context) to provide measurable certificate usage insights"
        ],
        lessonsLearned: [
            "Verification systems need both cryptographic integrity checks and clear human-readable status messaging",
            "Certificate generation pipelines should validate uploaded assets strictly to avoid malformed output",
            "Public verification endpoints require careful rate limiting because they are high-traffic by design",
            "Issuer dashboards are significantly more useful when analytics are tied to recent verification events"
        ]
    },
    {
        id: 18,
        slug: "fire-detection-alert-system",
        year: 2026,
        short: "webcam fire alarm",
        language: "python",
        featured: true,
        title: "Fire Detection Alert System",
        description: "Real-time computer-vision fire detection pipeline that analyzes webcam streams and triggers instant audio alerts using multi-stage confirmation logic.",
        techStack: ["Python", "OpenCV", "NumPy", "Pygame", "pyttsx3"],
        categories: ["AI/ML", "Python"],
        github: "https://github.com/ggauravky/fire-detection-alert-system",
        demo: "#",
        image: "/images/projects/fire.png",
        screenshots: ["/images/projects/fire.png"],
        problem: "Educational fire-detection demos often either over-trigger on bright objects or miss actual flame patterns. A practical prototype needs real-time detection with fewer false positives and immediate user feedback.",
        solution: "Implemented a layered vision approach combining HSV color filtering, brightness checks, motion analysis, and contour evaluation. Only when fire-like characteristics persist across multiple frames does the system trigger an audible alert and visual warning.",
        architecture: "Webcam stream → frame preprocessing → HSV fire-color masking + brightness thresholding + frame differencing (motion) → contour-based candidate extraction → multi-frame confirmation gate → audio alert playback and on-screen bounding boxes.",
        keyDecisions: [
            "Used multi-stage detection instead of single-threshold logic to improve reliability in noisy scenes",
            "Added frame-confirmation gating to reduce transient false positives from lighting flickers",
            "Kept sensitivity parameters configurable for area thresholds and color ranges across environments",
            "Separated alert-audio generation from detection runtime for cleaner operational flow",
            "Focused on real-time visual feedback to make model behavior explainable while testing"
        ],
        lessonsLearned: [
            "Lighting conditions dramatically influence HSV-based detection and require calibration guidance",
            "Small contour noise can trigger false alarms unless area thresholds are tuned conservatively",
            "Audio alert design must balance urgency with usability in repeated test scenarios",
            "Computer-vision prototypes are valuable for learning but should not replace certified fire safety systems"
        ]
    },
    {
        id: 19,
        slug: "ziplink",
        language: "python",
        year: 2026,
        short: "URL shortener with visit counts",
        featured: true,
        title: "ZipLink",
        description: "A full-stack URL shortener project built with Flask, SQLite, Tailwind CSS, and Jinja2. Automatically generates collision-resistant short codes, redirects users to target destinations, and tracks click counts via a unified dashboard.",
        techStack: ["Python", "Flask", "SQLite", "Tailwind CSS", "Jinja2"],
        categories: ["Full Stack", "Python"],
        github: "https://github.com/ggauravky/ZipLink",
        demo: "#",
        image: "/images/projects/ziplink.png",
        screenshots: ["/images/projects/ziplink.png"],
        problem: "Long URLs are difficult to share, read, and manage in messaging or social channels. Standard public URL shorteners raise privacy concerns, track visitor data externally, and do not offer customized dashboards or self-hosted redirection logic.",
        solution: "ZipLink provides a self-hosted full-stack URL shortener. Users enter a long URL to generate a custom or random 6-character short code. The application handles routing redirects natively, updates access metrics in a local SQLite database, and lists active links inside a dashboard where users can monitor visitor counts and delete expired redirects.",
        architecture: "Flask framework handling server-side request routing and redirection. SQLite3 serving as a lightweight database engine for URL mapping and transaction metrics. Jinja2 templates render dynamic HTML views styled natively with Tailwind CSS.",
        keyDecisions: [
            "Utilized Python's random and string modules to construct collision-resistant 6-character short codes",
            "Chose SQLite3 database for serverless persistence, ensuring zero configuration and fast performance for personal use",
            "Configured server-side HTTP 302 Found redirects to map short codes to original destinations with minimal latency",
            "Styled templates using utility-first Tailwind CSS classes for a responsive and clean layout structure"
        ],
        lessonsLearned: [
            "Code generation requires preemptive database verification to handle and resolve hash collisions",
            "Relational data model (original URL, short code, created timestamp, visit count) is highly structured and fits SQLite perfectly",
            "Server-side redirects outperform client-side script redirects in terms of speed and compatibility"
        ]
    },
    {
        id: 20,
        slug: "instax",
        year: 2026,
        short: "social media app",
        language: "typescript",
        accent: "#f9a8d4",
        featured: true,
        title: "InstaX",
        description: "High-performance social media platform built using Next.js 16 App Router, React 19, TypeScript, Prisma ORM, Neon PostgreSQL, Clerk OAuth, and UploadThing edge storage. Features optimistic client updates, drag-and-drop media uploads, and real-time-like notifications.",
        techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Prisma", "PostgreSQL", "Clerk"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/InstaX",
        demo: "https://instax-g.vercel.app/",
        image: "/images/projects/instax.png",
        screenshots: ["/images/projects/instax.png"],
        problem: "Modern social media interfaces suffer from laggy feedback, database bottlenecks, unoptimized assets causing visual layouts shifts, and complex client-server synchronization challenges that degrade user experiences.",
        solution: "InstaX delivers a production-grade full-stack platform leveraging Next.js 16 Server Actions for type-safe API calls. It combines Clerk authentication, Neon serverless PostgreSQL, UploadThing CDN, and React 19 concurrent features to ensure instant feeds, optimistic likes/comments, and immediate social actions.",
        architecture: "Next.js 16 App Router with React Server Components (RSC) fetching data directly from Prisma ORM. Neon PostgreSQL stores relational users, posts, comments, likes, notifications, and follower relationships. File uploads are offloaded directly to UploadThing's edge CDN. Clerk auth manages secure session lifecycle.",
        keyDecisions: [
            "Employed Next.js Server Actions to execute type-safe remote procedure calls, bypassing intermediate REST API configurations",
            "Integrated Clerk Core API for secure Google OAuth sync and session management",
            "Implemented React 19 optimistic states for liking and commenting to yield immediate UI transitions prior to database confirmation",
            "Configured Prisma ORM connection pooling to operate efficiently with Neon Serverless PostgreSQL",
            "Offloaded media storage to UploadThing's CDN to bypass Next.js file size upload thresholds and improve content delivery"
        ],
        lessonsLearned: [
            "Optimistic state synchronization requires clean client-side rollback mechanisms on server failure",
            "Securing session webhooks is critical and must be done by verifying signature headers",
            "Database indexing on key relational columns is essential for preventing sluggish feed query times",
            "RSC data fetching simplifies state management, but client components are still needed for interactive micro-animations"
        ]
    },
    {
        id: 21,
        slug: "rag-ai-teaching-assistant",
        year: 2026,
        short: "answers with lecture timestamps",
        language: "python",
        accent: "#fcd34d",
        featured: true,
        title: "RAG-Based AI Teaching Assistant",
        description: "A high-performance Retrieval-Augmented Generation (RAG) system built specifically for video course lecture processing. Turns long video lectures into an intelligent, queryable AI knowledge base delivering grounded explanations with exact video numbers, titles, and precise timestamps (MM:SS).",
        techStack: ["Python", "OpenAI Whisper", "Google Gemini API", "Ollama", "Scikit-Learn", "Pandas", "Joblib", "FFmpeg"],
        categories: ["AI/ML", "Python"],
        github: "https://github.com/ggauravky/RAG-based-Al-Teaching",
        demo: "#",
        image: "/images/projects/rag2.png",
        screenshots: [
            "/images/projects/rag1.png",
            "/images/projects/rag2.png"
        ],
        problem: "Students on a long video course often know a topic was taught, but not in which video or at what minute. Searching hours of lectures is slow, and a general chatbot can invent details that the course never covered.",
        solution: "I built a Python pipeline that turns course videos into something you can ask. It takes the audio from each video, transcribes it with timestamps and finds the parts closest to your question. Gemini answers from those parts, and names the video and the minute.",
        caseStudy: {
            role: "This is a solo project. I built every step, from taking out the audio to the final prompt. The lectures come from the Sigma Web Development Course.",
            shot: "/images/projects/rag2.png",
            caption: "Four questions asked in the terminal. Each answer names the video and the time.",
            challenge: "Whisper returns very short pieces of text, about ten words each. That is too little context to match a question well. I merged every five pieces into one chunk of about 50 words, and kept the start time of the first piece and the end time of the last. The search gets more context, and every answer can still point to an exact moment in a video.",
            result: "It searches 18 lectures, about four hours of video, stored as 1,474 chunks. In the run above, all four answers came with a video and a time. It runs in a terminal for now, and it has no accuracy test yet."
        },
        architecture: "FFmpeg takes the audio from each video ➔ Whisper large-v2 turns the Hindi speech into English text with timestamps ➔ A script merges every five short pieces into one chunk ➔ BGE-M3, running in Ollama, turns each chunk into a vector ➔ Joblib saves the vectors in one file ➔ Cosine similarity finds the five closest chunks ➔ Gemini 2.5 Flash writes the answer from them",
        diagrams: {
            system: `graph TD
    Videos[Course Videos .mp4 / .webm] -->|FFmpeg Pipeline| Audio[MP3 Audio Files]
    Audio -->|Whisper Large-v2| Subtitles[Timestamped Subtitle Chunks]
    Subtitles -->|5-Chunk Merger| Context[Rich Context Chunks ~50 words]
    Context -->|BGE-M3 via Ollama| Embeddings[(Vector Storage embeddings.joblib)]
    User[Student Query] -->|BGE-M3 Vectorizer| QueryVec[Query Vector]
    QueryVec -->|Cosine Similarity| TopK[Top-K Candidate Lecture Chunks]
    TopK -->|Context + Prompt| Gemini[Google Gemini 2.5 Flash API]
    Gemini -->|Timestamped Answer| Student[Grounded Answer with MM:SS Timestamps]`,
            flow: `sequenceDiagram
    autonumber
    Student->>RAG System: Ask Question ("Explain Backpropagation step-by-step")
    RAG System->>BGE-M3 (Ollama): Generate 1024-dim Vector Embedding for Query
    BGE-M3 (Ollama)-->>RAG System: Return Query Vector
    RAG System->>Scikit-Learn: Compute Cosine Similarity against embeddings.joblib
    Scikit-Learn-->>RAG System: Return Top Matching Video Lecture Chunks with Timestamps
    RAG System->>Google Gemini 2.5 Flash: Send Context + Video Timestamps + Student Query
    Google Gemini 2.5 Flash-->>Student: Return Grounded Explanation with Video #, Title & Timestamp (MM:SS)`
        },
        keyDecisions: [
            "Search runs locally: The vectors are made and compared on my own machine, and only the final answer needs the Gemini API",
            "One file instead of a database: Joblib and a Pandas table are enough for one course",
            "A strict prompt: Gemini must name the video, give the time as MM:SS and turn down questions that are not about the course"
        ],
        lessonsLearned: [
            "The size of a chunk decides how well the search works",
            "Timestamps have to survive every step, or the answer cannot point back to the video"
        ]
    },
    {
        id: 22,
        slug: "mern-linkedin-clone",
        year: 2026,
        short: "professional network clone",
        language: "javascript",
        isCollaborative: true,
        team: [
            {
                name: "Gaurav Kumar Yadav",
                role: "Full Stack Developer",
                portfolio: "https://ggauravky.vercel.app/"
            },
            {
                name: "Khushi Sharma",
                role: "Backend Developer & UI/UX",
                portfolio: "https://devkhushii.netlify.app/"
            }
        ],
        featured: true,
        title: "LinkedIn Clone (MERN Stack)",
        description: "Professional networking app built with the MERN stack. It has JWT sign-in, editable profiles, connection requests, a feed with image posts, likes and comments, in-app notifications and email alerts.",
        techStack: ["React", "React Query", "Node.js", "Express", "MongoDB", "Mongoose", "JWT", "Cloudinary", "Nodemailer", "Tailwind CSS"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/MERN-LinkedIn-Clone",
        demo: "https://mern-linkedin-clone-cnbw.onrender.com/",
        image: "/images/projects/linkedin1.png",
        screenshots: [
            "/images/projects/linkedin1.png",
            "/images/projects/linkedin2.png",
            "/images/projects/linkedin3.png"
        ],
        problem: "A professional network has to keep profiles, connection requests, posts, images and notifications consistent across many users.",
        solution: "Users build a profile with a banner, photo, experience, education, skills and certifications. They send, accept or reject connection requests, publish posts with images, like and comment, and search for people. Likes, comments and accepted requests appear as notifications, and emails go out for a new account, connection requests and comments.",
        architecture: "React app with React Query ↔ Express REST API with JWT auth ↔ MongoDB through Mongoose. Images are stored on Cloudinary, and Nodemailer sends the emails over SMTP.",
        keyDecisions: [
            "JWT in an HttpOnly cookie: Sessions last three days and page scripts cannot read the token",
            "Profile sections: Experience, education, skills and certifications are edited separately on one page",
            "Connection request states: A request is pending, accepted or rejected, and only an accepted one joins two people",
            "Server data in React Query: The feed, profile and notifications are fetched and cached without a separate global store",
            "Notifications in the database: Each like, comment and accepted request is saved, so it can be read later or deleted"
        ],
        lessonsLearned: [
            "Connection requests need their own record with a clear state, separate from the finished connection",
            "Saving notifications in the database means nothing is lost when a user is offline"
        ]
    },
    {
        id: 23,
        slug: "spotify-clone",
        language: "typescript",
        year: 2026,
        short: "music streaming clone",
        featured: true,
        title: "Spotify Clone",
        description: "Music streaming app built with React, TypeScript, Node.js, Express, MongoDB, Socket.io and Cloudinary. It has its own playback controls and queue, live listening activity, real-time chat and an admin dashboard.",
        techStack: ["TypeScript", "React", "Zustand", "Node.js", "Express", "MongoDB", "Mongoose", "Socket.io", "Clerk", "Cloudinary", "Tailwind CSS"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/Spotify-clone",
        demo: "https://spotify-clone-2wyv.onrender.com/",
        image: "/images/projects/spotify3.png",
        screenshots: [
            "/images/projects/spotify1.png",
            "/images/projects/spotify2.png",
            "/images/projects/spotify3.png"
        ],
        problem: "A music app has to keep the player, the queue, other people's listening activity and chat in step without interrupting playback.",
        solution: "Users browse albums and songs, play, pause, seek, change the volume and move through a queue that advances by itself. Signed-in users see who is online and what they are playing, and can message each other in real time. An admin adds and removes songs and albums and sees the catalog totals.",
        architecture: "React client with Zustand stores ↔ Express API with Clerk sign-in, plus Socket.io ↔ MongoDB. Audio files and cover art are stored on Cloudinary.",
        keyDecisions: [
            "Own playback controls: Play, pause, seek, volume, next and previous work on the browser's audio element, without a player library",
            "Song queue: When a song ends, the next one starts, until the queue is finished",
            "Live activity and chat: Socket.io shares who is online and what they are playing, and delivers messages",
            "Admin dashboard: Shows total songs, albums, artists and users, and manages the catalog",
            "Clerk for sign-in: Accounts and sessions are handled by Clerk, and the API checks each protected request"
        ],
        lessonsLearned: [
            "The audio element and the player store have to agree on what is playing, so one component keeps them in step",
            "Sending an activity update only when the song or play state changes keeps socket traffic small"
        ]
    },
    {
        id: 24,
        slug: "kanoon-mate",
        year: 2026,
        short: "plain-language legal help",
        language: "javascript",
        isCollaborative: true,
        team: [
            {
                name: "Gaurav Kumar Yadav",
                role: "Full Stack Developer",
                portfolio: "https://ggauravky.vercel.app/"
            },
            {
                name: "Nikhil Aggrahari",
                role: "Backend Developer",
                portfolio: "https://nikhilxagr.vercel.app/"
            },
            {
                name: "Devansh Yadav",
                role: "Frontend Developer",
                portfolio: "https://ydevansh.vercel.app/"
            }
        ],
        featured: true,
        title: "Kanoon-Mate AI Legal Assistance Platform",
        description: "An end-to-end, production-ready legal AI platform designed to break down legal barriers for Indian citizens. Features Multi-Format OCR, Google Gemini 2.5 Flash AI, Bharatiya Nyaya Sanhita (BNS) law mapping, Voice Dictation/Read-Aloud, Automated Deadline Tracking, and Emergency Legal Helpline Hub.",
        techStack: ["React", "Vite", "Tailwind CSS", "Framer Motion", "Google Gemini API", "Express.js", "Node.js", "MongoDB", "Tesseract.js", "PDF-Parse", "Web Speech API"],
        categories: ["AI/ML", "Full Stack"],
        github: "https://github.com/ggauravky/Kanoon-Mate-HackethonProject",
        demo: "https://realkanoonmate.vercel.app/",
        image: "/images/projects/kanoon1.png",
        screenshots: [
            "/images/projects/kanoon1.png",
            "/images/projects/kanoon2.png",
            "/images/projects/kanoon3.png"
        ],
        problem: "Many Indian citizens struggle to read legal notices, court summons, rent agreements, or FIR copies due to archaic legal terminology, language barriers, and dense formatting-leading to missed response deadlines, fear, and lack of legal awareness.",
        solution: "Engineered Kanoon-Mate, an intelligent legal AI platform that ingests digital PDFs or scanned document images via Multi-Format OCR, uses Google Gemini 2.5 Flash with strict JSON Schema output to generate plain-language summaries in Hindi & English, maps statutory Indian laws (BNS, BNSS, BSA, Sec 138 NI Act, Model Tenancy Act), provides color-coded risk assessment (Low, Medium, High), tracks court response deadlines automatically, and offers natural voice dictation and text-to-speech audio controls.",
        architecture: "React SPA with Framer Motion & Tailwind CSS ↔ Express REST API Gateway ↔ Google Gemini 2.5 Flash AI & Tesseract.js / PDF-Parse OCR Pipeline ↔ MongoDB Atlas (Users, Documents & Cached AI Analysis). Web Speech API handles browser-native voice dictation and audio synthesis.",
        diagrams: {
            system: `graph TD
    Client[React + Tailwind SPA] -->|PDF / Image Upload| Gateway[Express REST API Gateway]
    Gateway -->|Digital PDF Text| PDF[PDF-Parse Extractor]
    Gateway -->|Image OCR| Tess[Tesseract.js Engine]
    PDF & Tess -->|Sanitized Document Text| Gemini[Google Gemini 2.5 Flash Mode]
    Gemini -->|Structured JSON Analysis| DB[(MongoDB Atlas Caching)]
    Client -->|Voice Dictation / TTS| Speech[Web Speech API Native Browser]
    Gateway -->|Emergency Helplines| Directory[Legal Aid & Helpline Hub]`,
            flow: `sequenceDiagram
    autonumber
    User->>React App: Upload Notice / Summons Document (PDF or Image)
    React App->>Express API: POST /api/documents/analyze (Multipart Form)
    Express API->>PDF-Parse / Tesseract: Extract & Normalization Pipeline
    Express API->>Google Gemini 2.5 Flash: Request Structured JSON (Summary, BNS Laws, Risk Level, Dates)
    Google Gemini 2.5 Flash-->>Express API: Return Grounded Analysis JSON Schema
    Express API->>MongoDB: Cache Analysis Payload
    Express API-->>React App: Render Plain Summary, BNS Law Cards, Deadline Timeline & TTS Audio Bar`
        },
        keyDecisions: [
            "Multi-Format OCR Engine: Dual-pipeline supporting PDF-Parse for digital PDFs and Tesseract.js for scanned document images (up to 20MB)",
            "Gemini 2.5 Flash JSON Schema Output: Enforces strict structured output modes for plain-language summaries, statutory law mapping, and risk ratings",
            "Statutory Indian Law Mapping: Automated section citation across Bharatiya Nyaya Sanhita (BNS), BNSS, BSA, Sec 138 NI Act, and Model Tenancy Act",
            "Risk & Urgency Assessment: Color-coded risk badges (Low, Medium, High) paired with deadline timeline alerts (Red alert when <=5 days remaining)",
            "Voice Accessibility: Browser-native Speech-to-Text dictation in English (en-IN) & Hindi (hi-IN) plus natural Text-to-Speech audio controls (Play, Pause, Stop, Speed 0.75x-1.5x)",
            "Emergency Legal Help Hub: Quick-dial helpline integration for NALSA (15100), Cyber Crime (1930), Women Helpline (1091), and Consumer Forum (1915)"
        ],
        lessonsLearned: [
            "MongoDB Atlas response caching for identical document hashes reduced repeat LLM inference costs during hackathon testing",
            "Combining client-side PDF parsing with server-side fallback OCR ensures high accuracy across degraded scanned documents",
            "Multilingual Web Speech API integration significantly improves accessibility for low-literacy users reading legal documents"
        ]
    },
    {
        id: 25,
        slug: "smart-lms",
        year: 2026,
        short: "online course platform",
        language: "javascript",
        isCollaborative: true,
        team: [
            {
                name: "Gaurav Kumar Yadav",
                role: "Full Stack Developer",
                portfolio: "https://ggauravky.vercel.app/"
            },
            {
                name: "Khushi Sharma",
                role: "Backend Developer & UI/UX",
                portfolio: "https://devkhushii.netlify.app/"
            },
            {
                name: "Nikhil Aggrahari",
                role: "Backend Developer",
                portfolio: "https://nikhilxagr.vercel.app/"
            },
            {
                name: "Devansh Yadav",
                role: "Frontend Developer",
                portfolio: "https://ydevansh.vercel.app/"
            }
        ],
        featured: true,
        title: "Smart LMS (SaaS Platform)",
        description: "Course platform built by a team of four with React, Redux Toolkit, Tailwind CSS, Node.js, Express and MongoDB. Educators create courses and upload lectures; students sign up by email or Google, browse the catalog and filter it by category.",
        techStack: ["React", "Tailwind CSS", "Redux Toolkit", "Node.js", "Express", "MongoDB", "Mongoose", "JWT", "Firebase", "Cloudinary", "Nodemailer"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/smart-lms-mern",
        demo: "#",
        image: "/images/projects/smart-lms.png",
        screenshots: [
            "/images/projects/smart-lms.png"
        ],
        problem: "Educators need one place to write a course, add its lectures and decide when it goes public, while students need a simple catalog to browse.",
        solution: "Smart LMS has two roles. Educators create, edit, publish and remove courses, and add video lectures that can be marked as free previews. Students browse the published courses, filter them by category and open a course page. Both can sign up with email or Google, reset a password with an emailed code, and edit their profile.",
        architecture: "React client with Redux Toolkit ↔ Express REST API ↔ MongoDB through Mongoose. Firebase handles the Google sign-in window, the API issues a JWT in an HttpOnly cookie, Cloudinary stores uploads, and Nodemailer sends password reset codes.",
        keyDecisions: [
            "Two roles: Every account is a student or an educator, and course tools sit in the educator pages",
            "Drafts before publishing: A course stays out of the public catalog until its educator publishes it",
            "Google sign-in through Firebase: The browser signs in with Firebase, then the API creates its own session",
            "Session in an HttpOnly cookie: Page scripts cannot read the JWT",
            "Redux Toolkit slices: Separate slices hold the user, courses and lectures"
        ],
        lessonsLearned: [
            "Google sign-in and email sign-up have to end in the same kind of session, so the rest of the app needs only one check",
            "Keeping courses, lectures and the user in separate slices keeps each page's data easy to follow"
        ]
    },
    {
        id: 26,
        slug: "insightaudio",
        year: 2026,
        short: "meeting and video summaries",
        language: "python",
        accent: "#5eead4",
        featured: true,
        title: "InsightAudio",
        description: "AI meeting assistant in Python. It turns a YouTube link or a local recording into a transcript, a summary, action items and decisions, then answers questions about it.",
        techStack: ["Python", "Streamlit", "OpenAI Whisper", "Sarvam AI API", "LangChain", "Google Gemini API", "ChromaDB", "Sentence-Transformers", "yt-dlp", "FFmpeg", "PyTorch"],
        categories: ["AI/ML", "Python"],
        github: "https://github.com/ggauravky/InsightAudio",
        demo: "https://insightaudio.streamlit.app/",
        image: "/images/projects/insight1.png",
        screenshots: [
            "/images/projects/insight1.png",
            "/images/projects/insight2.png",
            "/images/projects/insight3.png",
            "/images/projects/insight4.png"
        ],
        problem: "Students, remote teams and anyone who learns from video spend a lot of time taking notes by hand. Recordings that mix Hindi and English are harder still, because one speech model does not suit every language.",
        solution: "I built a Streamlit app that takes a YouTube link, or an audio or video file, and returns a transcript, a summary, action items, decisions and open questions. A chat then answers from that transcript, and the results download as a Markdown report or plain text.",
        caseStudy: {
            role: "This is a solo project. I built the whole pipeline in Python: preparing the audio, turning speech into text, the Gemini prompts, the search over the transcript and the app itself.",
            shot: "/images/projects/insight1.png",
            caption: "A finished run on an English YouTube video. The summary is open; the other tabs hold the decisions, chat, transcript and export.",
            challenge: "Hindi and Hinglish audio was the hard part. I use Whisper for English, and send mixed-language recordings to Sarvam AI instead. The Sarvam API I call only accepts clips of up to 30 seconds, but my app works with 10-minute parts. So I cut each part again into 25-second pieces, send them one at a time and join the text in order. Each temporary piece is deleted, even when a request fails.",
            result: "It works from link to answers. The run in the screenshot turned a YouTube video into a 1,417-word transcript with a summary, ready for questions.",
            differently: "I would separate the speakers in each transcript, support more languages, and test how accurate the summaries and answers are."
        },
        architecture: "Streamlit app ↔ audio preparation (yt-dlp, FFmpeg, pydub) ↔ speech to text (Whisper or Sarvam AI) ↔ LangChain with Google Gemini ↔ ChromaDB with all-MiniLM-L6-v2 embeddings ↔ Markdown and text downloads.",
        keyDecisions: [
            "Two speech engines: Whisper runs locally for English, and the Sarvam AI API handles Hindi and Hinglish",
            "Audio prepared first: Every recording becomes 16kHz mono and is split into 10-minute parts to limit memory use",
            "Local vector search: ChromaDB and all-MiniLM-L6-v2 embeddings run on the same machine as the app",
            "LangChain chains: Separate prompts write the summary, action items, decisions and questions",
            "Answers from the transcript only: The chat is told to say so when the transcript does not contain the answer"
        ],
        lessonsLearned: [
            "Long transcripts have to be split and summarised in parts before a final summary is written",
            "Speech to text and search can run locally, but the summary and chat still need the Gemini API"
        ]
    },
    {
        id: 27,
        slug: "dev-portfolio",
        year: 2026,
        short: "this website and its AI assistant",
        language: "typescript",
        accent: "#fdba74",
        featured: true,
        title: "Portfolio Website",
        description: "The website you are reading: case studies, notes, bookings and an AI assistant that answers from its own content.",
        techStack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Node.js", "Express", "MongoDB", "Vercel", "Render", "Groq", "Google Gemini", "Razorpay", "Cloudinary"],
        categories: ["Full Stack", "AI/ML"],
        github: "https://github.com/ggauravky/Dev-Portfolio",
        demo: "#",
        image: "/images/projects/portfolio.png",
        screenshots: [],
        problem: "A résumé can list projects, but it can't show how they were built or answer questions about them.",
        solution: "One site with case studies, notes, an AI assistant that answers from my own content, and services that can be booked and paid for.",
        architecture: "Static pages and small functions on Vercel ↔ Express API on Render ↔ MongoDB, Razorpay, Google sign-in, Brevo and Cloudinary.",
        keyDecisions: [
            "Code for facts, AI for explaining: Counts, prices and dates come from records, never from a model",
            "No vector database: The search index is one file that ships with the assistant",
            "Two AI providers: Groq usually answers first and Gemini is the backup",
            "The server decides the price: The browser can't set an amount or confirm a payment",
            "Pages printed at build time: Every public page has its text and links before any script runs"
        ],
        lessonsLearned: [
            "A safety rule that pauses the chat also needs enough time for a slow start",
            "A payment status should change in one update, so a late message can't undo it"
        ]
    },
    {
        id: 28,
        slug: "taptrail",
        year: 2026,
        short: "links, QR codes and click stats",
        language: "typescript",
        accent: "#86efac",
        featured: true,
        title: "TapTrail",
        description: "A link shortener with honest click counts. Shorten an address, share it or print its QR code, and see where the clicks come from.",
        techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Base UI", "PostgreSQL", "Neon", "Prisma", "Upstash Redis", "Clerk", "Cloudflare Turnstile", "Sentry", "Vercel"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/TapTrail",
        demo: "https://usetaptrail.vercel.app",
        image: "/images/projects/taptrail1.jpg",
        screenshots: [
            "/images/projects/taptrail1.jpg",
            "/images/projects/taptrail2.jpg",
            "/images/projects/taptrail3.jpg",
            "/images/projects/taptrail4.jpg"
        ],
        screensNote: "All screenshots use sample data.",
        problem: "A long address is hard to share, and once it is printed or posted it can't be changed. Click counts can also mislead, because bots, chat previews and browser preloads look like visits.",
        solution: "TapTrail turns a long address into a short link. You share the link or print its QR code, change where it goes later, and see where the clicks come from.",
        features: [
            "Custom aliases: Pick your own short name, or take a random 7-character code",
            "Links you can edit: Send a link somewhere new, or turn it off, and the short address stays the same",
            "QR codes: Download one as a PNG or SVG. Scans are counted apart from other clicks",
            "Expiry and click limits: A link can stop on a date or after a number of clicks, even when many people arrive at once",
            "Passwords: Only a salted hash of the password is stored, and wrong tries are limited",
            "Private click stats: See clicks and unique visitors by day, country, device, browser and referrer. IP addresses are never stored",
            "Bots left out: Known bots, chat previews and browser preloads are not counted as clicks"
        ],
        architecture: "A short link or its QR code opens the Next.js redirect route ↔ The route looks for the link in Upstash Redis ↔ If it is not there, Neon Postgres has it, and Redis keeps a copy ↔ The visitor is sent on with a 302 ↔ The click is saved in Postgres after the reply ↔ The dashboard shows the stats",
        keyDecisions: [
            "Redis before Postgres: A link is looked up in a fast cache first. The database is read only when the cache does not have it",
            "Strict links skip the cache: Postgres checks a password or click limit each time, and counts the click in the same update, so a limit can't be passed",
            "The visitor goes first: The redirect is sent, and the click is saved after it",
            "Preloads get no address: A browser that asks early has to ask again, so the real visit is still counted",
            "Unique visitors without IP addresses: Each visitor becomes a keyed hash that changes every day, and opening a link sets no cookies"
        ]
    }
]

export const projectCategories = ['All', 'Full Stack', 'AI/ML', 'Frontend', 'Python']


