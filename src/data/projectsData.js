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
        description: "A web app for running a hostel mess, built by a team of three. Students check the menu for four meals a day, mark attendance, rate a meal from 1 to 5 and report problems. Admins approve new students, edit the menus and answer complaints.",
        techStack: ["React", "Node.js", "Express", "Supabase", "PostgreSQL", "JWT", "Vercel"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/SmartMess",
        demo: "https://smartmesslms.vercel.app/",
        image: "/images/projects/smartmess.png",
        screenshots: ["/images/projects/smartmess.png"],
        howItWorks: [
            "A student signs up, and an admin approves the account before it can be used",
            "Signing in returns a JWT, and the React app sends it with later requests",
            "The Express API on Render reads and writes Supabase Postgres through supabase-js",
            "Attendance is saved once per student and meal, so marking it again updates the same record",
            "A complaint moves from pending to in progress, then to resolved or rejected"
        ],
        keyDecisions: [
            "Approval before access: A new student account waits for an admin",
            "Related tables: Ratings, attendance and complaints all point to a student, which suits Postgres"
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
        description: "The private dashboard behind this website. I use it to read contact messages, newsletter subscribers, bookings, payments, blog activity and AI chat conversations in one place. It only shows this data and can't change it.",
        techStack: ["React", "Node.js", "Express", "MongoDB", "Mongoose", "Argon2", "Tailwind CSS", "Vercel"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/Dev-Portfolio-Admin-Panel",
        demo: "https://ggauravkyadmin.vercel.app",
        image: "/images/projects/admin.png",
        screenshots: ["/images/projects/admin.png"],
        howItWorks: [
            "The React app calls its own address, and a small Vercel function passes the request on",
            "The function lets through only the admin routes it knows",
            "The Express server on Render checks the session, then reads from two MongoDB databases",
            "One database holds the portfolio’s data, and the other holds the AI chat"
        ],
        keyDecisions: [
            "Its own app and server: The admin code is not part of the public website",
            "Session in an HTTP-only cookie: Scripts on the page cannot read it",
            "Read only: Bookings, payments and chats cannot be edited from here"
        ],
        limitations: [
            "The live link opens a sign-in page. Only I have an account"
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
        description: "Chatty is a one-to-one chat app with text and image messages. It shows who is online, when someone is typing, and when a message is delivered or read. The API and Socket.IO run in the same Node server.",
        techStack: ["React", "Node.js", "Socket.IO", "MongoDB", "JWT", "Cloudinary", "Express", "Zustand", "Tailwind CSS"],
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
        howItWorks: [
            "The browser sends a message to the Express API with a normal POST request",
            "If there is an image, the API uploads it to Cloudinary and keeps only the link",
            "The message is saved in MongoDB",
            "If the other person is connected, Socket.IO sends them a newMessage event",
            "If not, the message is waiting when they open the chat"
        ],
        keyDecisions: [
            "Socket.IO over raw WebSockets - It reconnects by itself when the connection drops",
            "JWT in an HTTP-only cookie - Scripts on the page cannot read the token",
            "Cloudinary for images - The database stores a link, not the file",
            "Older messages on request - A chat loads 30 messages at a time"
        ],
        lessonsLearned: [
            "Socket listeners must be removed when a chat closes, or old ones keep running",
            "CORS has to be set for the API and for the socket connection separately"
        ],
        limitations: [
            "Online users are kept in the server’s memory, so it works with one server only",
            "One live connection is kept per person, so a second tab takes over from the first"
        ]
    },
    {
        id: 4,
        slug: "mern-product-store",
        year: 2025,
        short: "product management app",
        language: "javascript",
        title: "MERN Product Store",
        description: "A small product manager. You add a product with a name, price and image link, then edit or delete it from a grid of cards. It has light and dark themes.",
        techStack: ["React", "Node.js", "MongoDB", "Express", "Chakra UI", "Framer Motion", "Zustand", "Mongoose"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/mern-product-store",
        demo: "https://g-mern-product-store.onrender.com/",
        image: "/images/projects/prod.png",
        screenshots: ["/images/projects/prod.png"],
        keyDecisions: [
            "One service: Express serves both the API and the built React app, so there is one address and no CORS setup",
            "Zustand for the product list: One small store holds the list and its four requests"
        ],
        limitations: [
            "There are no accounts, so there is only one shared list of products"
        ]
    },
    {
        id: 5,
        slug: "notes-app",
        year: 2025,
        short: "simple notes app",
        language: "javascript",
        title: "Notes App",
        description: "The backend of a notes app: an Express API that creates, reads, updates and deletes notes in MongoDB. Every request first passes a rate limiter in Upstash Redis. The React pages are only a start.",
        techStack: ["Node.js", "Express", "MongoDB", "Mongoose", "Upstash Redis", "React"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/notes-app-mern-stack",
        demo: "#",
        image: "/images/projects/comming-soon.png",
        screenshots: ["/images/projects/comming-soon.png"],
        howItWorks: [
            "Every request to the API reaches the rate limiter first",
            "Upstash Redis counts requests in a sliding window of 60 seconds",
            "Over 100 requests, the API answers with a 429 and stops there",
            "Otherwise the notes route runs and reads or writes MongoDB"
        ],
        limitations: [
            "The React pages are placeholders and are not connected to the API yet",
            "All visitors share one limit of 100 requests a minute",
            "There are no accounts, so every note is open to everyone"
        ]
    },
    {
        id: 6,
        slug: "aireel-studio",
        year: 2025,
        short: "images and text to narrated video",
        language: "python",
        title: "AIReel Studio",
        description: "Turns uploaded images and a short text into a vertical video with a spoken voiceover. The website is built with Flask, ElevenLabs makes the speech and ffmpeg makes the video.",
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
        howItWorks: [
            "The upload page saves the images and the text in a new folder",
            "A separate Python script looks for new folders every 4 seconds",
            "It sends the text to ElevenLabs and gets an MP3 back",
            "ffmpeg shows each image for one second over that audio, in a 1080 × 1920 video",
            "The finished video appears on the gallery page"
        ],
        keyDecisions: [
            "Separate worker script: The web page does not wait for the speech or the video",
            "Finished folders are listed in a text file: The worker does not make the same video twice",
            "Images are scaled and padded, not cropped: Any shape fits the vertical frame"
        ],
        limitations: [
            "Videos are made one at a time",
            "The ffmpeg step has no time limit, so a stuck video holds up the rest"
        ]
    },
    {
        id: 7,
        slug: "glass-morphism-calculator",
        year: 2025,
        short: "browser calculator",
        language: "javascript",
        title: "Glass-Morphism Calculator",
        description: "A calculator with a frosted-glass look, written in plain HTML, CSS and JavaScript. It works with the mouse, touch and the keyboard.",
        techStack: ["HTML5", "CSS3", "JavaScript"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/002%20calculator",
        demo: "https://gkycalculator.netlify.app/",
        image: "/images/projects/calculator.png",
        screenshots: ["/images/projects/calculator.png"],
        keyDecisions: [
            "No eval(): One class keeps two numbers and an operator, and does the sum itself",
            "Rounded to 12 decimals: 0.1 + 0.2 shows 0.3"
        ],
        limitations: [
            "It works from left to right, so 2 + 3 × 4 gives 20, not 14"
        ]
    },
    {
        id: 8,
        slug: "custom-captcha-generator",
        year: 2025,
        short: "captcha demo",
        language: "javascript",
        title: "Custom CAPTCHA Generator",
        description: "A small demo of how a CAPTCHA looks and behaves. It shows six random letters and digits over a picture and checks what you type. It is for learning, not for protecting a real form.",
        techStack: ["HTML5", "CSS3", "JavaScript", "FontAwesome"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/003%20captcha-generator",
        demo: "https://gcapcha.netlify.app/",
        image: "/images/projects/captcha.png",
        screenshots: ["/images/projects/captcha.png"],
        limitations: [
            "The code is plain text in the page, so a script can read it",
            "The check runs in the browser, so it can be skipped. A real one has to be checked on a server"
        ]
    },
    {
        id: 9,
        slug: "taskmaster-pro",
        year: 2025,
        short: "todo list with focus timer",
        language: "javascript",
        title: "TaskMaster Pro - Advanced Todo App",
        description: "A to-do list that runs fully in the browser. It has priorities, categories, due dates, drag and drop, search, a 25-minute focus timer and simple statistics. Tasks stay in your browser, and you can save them to a JSON file.",
        techStack: ["HTML5", "CSS3", "JavaScript", "Local Storage"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/009%20Todo%20List%20-%20Advanced",
        demo: "https://gtodolista.netlify.app/",
        image: "/images/projects/todo-advanced.png",
        screenshots: ["/images/projects/todo-advanced.png"],
        howItWorks: [
            "You type a task, and the app looks for words such as “urgent” or “tomorrow”",
            "Those words set the priority, the category and the due date",
            "The task is saved in localStorage as JSON",
            "The list is drawn again with your filter, search and sort order"
        ],
        limitations: [
            "Tasks stay in one browser. To move them, export the file and import it somewhere else"
        ]
    },
    {
        id: 10,
        slug: "flappy-bird-game",
        year: 2025,
        short: "browser game",
        language: "javascript",
        title: "Flappy Bird Game",
        description: "A Flappy Bird clone in plain JavaScript, played with a key, a click or a tap. The bird and the pipes are normal page elements, moved a little on every frame.",
        techStack: ["HTML5", "CSS3", "JavaScript"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/005%20flappy-bird",
        demo: "https://flappy-bird-game-gaurav.netlify.app/",
        image: "/images/projects/flappy-bird.png",
        screenshots: ["/images/projects/flappy-bird.png"],
        howItWorks: [
            "On every frame, gravity adds a little to the bird’s falling speed",
            "A flap sets that speed upwards again",
            "The pipes move left, and a new pair with a random height comes in about every 110 frames",
            "If the bird’s rectangle touches a pipe’s rectangle, the game is over"
        ],
        limitations: [
            "Speed is set per frame, not per second, so the game runs faster on a 120 Hz screen"
        ]
    },
    {
        id: 11,
        slug: "pdf-to-audio-book",
        year: 2025,
        short: "PDF to speech",
        language: "python",
        title: "PDF to Audio Book",
        description: "A short Python script that reads a PDF aloud or saves it as an MP3. You choose the file in a normal file window.",
        techStack: ["Python", "PyPDF2", "pyttsx3", "gTTS"],
        categories: ["Python"],
        github: "https://github.com/ggauravky/Python-Projects/tree/main/002%20PDF_to_Audio_Book_using_Python",
        demo: "#",
        image: "/images/projects/pdf-audio.png",
        screenshots: ["/images/projects/pdf-audio.png"],
        howItWorks: [
            "Tkinter opens a window to choose a PDF",
            "PyPDF2 takes the text out of every page",
            "pyttsx3 reads it aloud without internet, or gTTS saves it as audiobook.mp3"
        ],
        limitations: [
            "It needs a PDF with real text. Scanned pages are pictures, and it has no OCR to read them",
            "Saving an MP3 uses gTTS, which needs internet"
        ]
    },
    {
        id: 12,
        slug: "shopease",
        year: 2025,
        short: "shopping site front end",
        language: "javascript",
        title: "ShopEase",
        description: "The front page of an online shop, built with HTML and CSS. It has banners, categories, a grid of products and a layout for phones. A small script runs the menus, the category list and the popups.",
        techStack: ["HTML5", "CSS3", "JavaScript"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/004%20ecommerce-website-master",
        demo: "https://gshoppingweb.netlify.app/",
        image: "/images/projects/shopease.png",
        screenshots: ["/images/projects/shopease.png"],
        limitations: [
            "It is a design only. The cart, search and checkout don’t work",
            "The products are written in the HTML, not loaded from a server"
        ]
    },
    {
        id: 13,
        slug: "dishdash",
        year: 2025,
        short: "food delivery front end",
        language: "javascript",
        title: "DishDash",
        description: "The front end of a food delivery site. Meals load from a JSON file, and you can add them to a cart that keeps its items after a refresh.",
        techStack: ["HTML5", "CSS3", "JavaScript", "Swiper"],
        categories: ["Frontend"],
        github: "https://github.com/ggauravky/Html-Css-Js-Projects/tree/main/006%20food%20delivery%20website",
        demo: "https://gfooddelievery.netlify.app/",
        image: "/images/projects/dishdash.png",
        screenshots: ["/images/projects/dishdash.png"],
        howItWorks: [
            "The page fetches products.json and makes a card for each of the 8 meals",
            "Adding a meal updates the cart, its total and the badge",
            "The cart is saved in localStorage, so it is still there after a refresh"
        ],
        limitations: [
            "There is no server, so you can’t sign in or place an order"
        ]
    },
    {
        id: 14,
        slug: "python-grocery-store",
        year: 2025,
        short: "grocery store management",
        language: "python",
        title: "Python Grocery Store Application",
        description: "An app for a small grocery shop, built with Python, Flask and MySQL. You add products with a unit and a price, take an order under a customer name, and see all orders and their total on a dashboard.",
        techStack: ["Python", "Flask", "MySQL", "HTML5", "CSS3", "JavaScript", "Bootstrap", "jQuery"],
        categories: ["Full Stack", "Python"],
        github: "https://github.com/ggauravky/Python-Projects/tree/main/004%20Grocery%20Store%20Application",
        demo: "https://gauravky.pythonanywhere.com/static/index.html",
        image: "/images/projects/grocery-store.png",
        screenshots: ["/images/projects/grocery-store.png"],
        howItWorks: [
            "A page asks Flask for data with an AJAX call",
            "Flask calls the Python file for that subject: products, units or orders",
            "That file runs its SQL on one of five shared MySQL connections",
            "An order and its items are saved together. If one part fails, nothing is saved"
        ],
        keyDecisions: [
            "MySQL over MongoDB: Products, units and orders refer to each other, which fits related tables",
            "SQL by hand, without an ORM: Each subject keeps its queries in its own file",
            "Values are never put into the SQL text: They are sent separately, which stops SQL injection"
        ],
        limitations: [
            "There is no sign-in and no stock count"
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
        description: "A web app where college students find hackathons and form teams. A student joins with a team code or a QR code, and the team leader accepts or rejects the request. Admins approve new accounts and manage the hackathons.",
        techStack: ["React", "Node.js", "Express", "MongoDB", "JWT", "Tailwind CSS", "TanStack Query", "Zod", "Mongoose"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/BuildMyTeam",
        demo: "https://buildmyteam.vercel.app/",
        image: "/images/projects/buildteam.png",
        screenshots: ["/images/projects/buildteam.png"],
        howItWorks: [
            "A student signs up and waits for an admin to approve the account",
            "They type a team code or scan its QR code, which creates a pending request",
            "The API on Render checks the sign-in, the role and the form data with Zod",
            "The leader accepts or rejects, and the change is saved in MongoDB",
            "The student sees it live through Server-Sent Events. If that drops, the app asks every 25 seconds"
        ],
        keyDecisions: [
            "Server-Sent Events, not WebSockets: Only the server has news to send, so one direction is enough",
            "Checks on the server: Roles and account status are checked in the API, not only hidden in the interface",
            "Admin actions are logged: The log shows who did what"
        ],
        limitations: [
            "Open live connections are kept in memory, so live updates work with one server only"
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
        description: "A Python program that uses the webcam to notice when you keep looking at your phone. It finds your face and a phone in the picture. If the phone stays below your face for 4 seconds, it beeps and shows a warning.",
        techStack: ["Python", "OpenCV", "YOLOv4-tiny", "NumPy"],
        categories: ["AI/ML", "Python"],
        github: "https://github.com/ggauravky/FocusGuard",
        demo: "#",
        image: "/images/projects/focus.png",
        screenshots: ["/images/projects/focus.png"],
        howItWorks: [
            "OpenCV reads frames from the webcam",
            "Haar cascades find the face, and YOLOv4-tiny finds a phone",
            "A rule checks whether the phone is near the face and below it",
            "A timer starts, and it forgives gaps of up to 0.35 seconds",
            "After 4 seconds you get one alert, and no other until you look away"
        ],
        keyDecisions: [
            "YOLOv4-tiny: The small model runs in OpenCV on a normal laptop",
            "Settings on the command line: The time limit and the confidence can be changed without editing code"
        ],
        limitations: [
            "It compares where the face and the phone are. It does not track your eyes",
            "Poor light makes both harder to find"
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
        description: "A web app for issuing certificates and checking that they are real. An issuer designs a certificate and gives it a QR code. Anyone who scans it sees whether it is active, expired, revoked or changed.",
        techStack: ["React", "Node.js", "Express", "PostgreSQL", "JWT", "Cloudinary", "QR Code", "Fabric.js", "Recharts"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/TrueCert",
        demo: "#",
        image: "/images/projects/truecert.png",
        screenshots: ["/images/projects/truecert.png"],
        howItWorks: [
            "An issuer designs the certificate in the browser with Fabric.js",
            "The API makes an ID, a QR code and a PDF, and signs the details with HMAC-SHA256",
            "The record goes to PostgreSQL, and the PDF goes to private storage on Cloudinary",
            "Scanning the QR code opens the verify page, and the API works out the signature again",
            "If the two signatures differ, the details were changed"
        ],
        keyDecisions: [
            "Signed with a secret key: Nobody can make a valid signature without the server’s key",
            "Private PDFs: A file opens through a link that lasts 10 minutes",
            "Scans are saved: The issuer sees the device, the browser and the rough location"
        ],
        limitations: [
            "There is no public demo yet. The code has settings for Vercel and Render"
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
        description: "A Python program that looks for flames in a webcam picture and sounds an alarm. It uses colour, brightness and movement rules, not a trained model.",
        techStack: ["Python", "OpenCV", "NumPy", "Pygame", "pyttsx3"],
        categories: ["AI/ML", "Python"],
        github: "https://github.com/ggauravky/fire-detection-alert-system",
        demo: "#",
        image: "/images/projects/fire.png",
        screenshots: ["/images/projects/fire.png"],
        howItWorks: [
            "OpenCV reads a frame and keeps only the bright, fire-coloured pixels",
            "It groups them into shapes and checks each one’s size and movement",
            "Two frames in a row must look like fire",
            "Then a sound plays in the background, and the screen shows red boxes and a warning"
        ],
        keyDecisions: [
            "Two frames, not one: A single flash does not start the alarm",
            "The sound plays in its own thread: The video keeps running during the alarm"
        ],
        limitations: [
            "Warm lamps and bright orange objects can set it off",
            "It is a learning project, not a safety device"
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
        description: "A small link shortener built with Flask and SQLite. You paste a long link and get a random 6-character code. A list shows how often each link was opened and lets you delete it.",
        techStack: ["Python", "Flask", "SQLite", "Tailwind CSS", "Jinja2"],
        categories: ["Full Stack", "Python"],
        github: "https://github.com/ggauravky/ZipLink",
        demo: "#",
        image: "/images/projects/ziplink.png",
        screenshots: ["/images/projects/ziplink.png"],
        keyDecisions: [
            "SQLite: One file holds everything, so there is no database server to run",
            "302 redirects: The browser comes back every time, so every visit is counted"
        ],
        limitations: [
            "There are no accounts, so anyone who opens the app sees every link",
            "You can’t choose your own code. I built that later in TapTrail"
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
        description: "A social app where people post text and one image, like, comment and follow each other. It is built with Next.js Server Actions, so it has no separate API for these features.",
        techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Prisma", "PostgreSQL", "Clerk", "UploadThing", "Neon"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/InstaX",
        demo: "https://instax-g.vercel.app/",
        image: "/images/projects/instax.png",
        screenshots: ["/images/projects/instax.png"],
        howItWorks: [
            "You sign in with Clerk, and your profile is copied to the database on your first visit",
            "An image goes straight from the browser to UploadThing, up to 4 MB",
            "A like changes on screen at once and goes back if the server fails",
            "A Server Action asks Clerk who you are, then writes to Neon Postgres through Prisma",
            "The like and its notification are saved together"
        ],
        keyDecisions: [
            "Server Actions: The interface calls a typed function instead of an API route",
            "One transaction for a like and its notification: Either both are saved or neither is"
        ],
        limitations: [
            "Notifications are not live. They appear when you open the page"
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
        description: "Answers questions about a video course from its own lectures, and names the video and the minute. Speech to text and search run on my computer. Only the final answer uses the Gemini API.",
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
        howItWorks: [
            "FFmpeg takes the audio out of each lecture",
            "Whisper large-v2 turns the Hindi speech into English text with times",
            "Every five short pieces are merged into one, and BGE-M3 turns each into a vector",
            "Your question becomes a vector too, and the five closest pieces are chosen",
            "Gemini answers from those five and gives the video and the time"
        ],
        keyDecisions: [
            "Search runs locally: The vectors are made and compared on my own machine, and only the final answer needs the Gemini API",
            "One file instead of a database: Joblib and a Pandas table are enough for one course",
            "A strict prompt: Gemini must name the video, give the time as MM:SS and turn down questions that are not about the course"
        ],
        lessonsLearned: [
            "The size of a chunk decides how well the search works",
            "Timestamps have to survive every step, or the answer cannot point back to the video"
        ],
        limitations: [
            "It runs in a terminal and has no web page",
            "I have not measured its accuracy yet"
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
        description: "A professional network like LinkedIn, built with the MERN stack. People make a profile, send connection requests, and post text and images. Likes, comments and accepted requests appear as notifications.",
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
        howItWorks: [
            "You sign up, and the API sets a JWT cookie that lasts three days",
            "Someone sends you a connection request, which stays pending until you answer",
            "Posts are saved in MongoDB, and their images go to Cloudinary",
            "A comment or a request also sends an email through Nodemailer"
        ],
        keyDecisions: [
            "JWT in an HttpOnly cookie: Scripts on the page cannot read the token",
            "Connection requests have a state: Pending, accepted or rejected. Only an accepted one joins two people",
            "Server data in React Query: The feed, profile and notifications need no separate global store"
        ],
        limitations: [
            "Notifications are not live. They load from the API",
            "The jobs and messaging pages are placeholders"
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
        description: "A music app with its own player and queue. You can see who is online and what they are playing, and chat with them live. An admin adds and removes songs and albums.",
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
        howItWorks: [
            "Clerk signs you in, and the API checks the session on protected requests",
            "The song list comes from the API, and the audio plays straight from Cloudinary",
            "When a song starts or stops, the browser sends an event through Socket.io",
            "Everyone online sees what you are playing",
            "Chat messages are saved in MongoDB, then sent on live"
        ],
        keyDecisions: [
            "Own player: Play, seek, volume and the queue work on the browser’s audio element, without a player library",
            "Activity is sent only on a change: This keeps the live traffic small",
            "Clerk for accounts: The app stores no passwords"
        ],
        limitations: [
            "Online status is kept in the server’s memory, so it works with one server only",
            "There is one admin account, set by its email address"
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
        description: "Explains Indian legal documents in simple words. You upload a notice, a summons or an FIR copy, and it reads the text and shows a summary, a risk level, related law sections and deadlines. It was built by a team for a hackathon.",
        techStack: ["React", "Vite", "Tailwind CSS", "Framer Motion", "Google Gemini API", "Express.js", "Node.js", "MongoDB", "Tesseract.js", "PDF-Parse", "Web Speech API", "JWT", "Cloudinary", "PDFKit"],
        categories: ["AI/ML", "Full Stack"],
        github: "https://github.com/ggauravky/Kanoon-Mate-HackethonProject",
        demo: "https://realkanoonmate.vercel.app/",
        image: "/images/projects/kanoon1.png",
        screenshots: [
            "/images/projects/kanoon1.png",
            "/images/projects/kanoon2.png",
            "/images/projects/kanoon3.png"
        ],
        howItWorks: [
            "You upload a PDF or a photo, up to 20 MB, and the original is stored on Cloudinary",
            "pdf-parse takes the text out of a PDF, and Tesseract.js reads a photo",
            "Gemini 2.5 Flash returns a summary, a risk level, law sections and deadlines as JSON",
            "The result is saved with the document, so opening it again does not ask Gemini twice",
            "The browser can read the page aloud and take dictation in English or Hindi"
        ],
        keyDecisions: [
            "Two ways to read a file: A digital PDF already holds its text, so only photos need OCR",
            "JSON from the model: Every document gives the same fields, so one page can show them all",
            "A simple backup: If Gemini is not available, a template based on keywords is used"
        ],
        limitations: [
            "Text in photos is read in English only",
            "The model can be wrong about a law. It is not legal advice"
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
        description: "A course website built by a team of four. Educators write a course, upload its video lectures and publish it when it is ready. Students browse the catalog and filter it by category.",
        techStack: ["React", "Tailwind CSS", "Redux Toolkit", "Node.js", "Express", "MongoDB", "Mongoose", "JWT", "Firebase", "Cloudinary", "Nodemailer"],
        categories: ["Full Stack"],
        github: "https://github.com/ggauravky/smart-lms-mern",
        demo: "#",
        image: "/images/projects/smart-lms.png",
        screenshots: [
            "/images/projects/smart-lms.png"
        ],
        howItWorks: [
            "You sign up with email or with a Google window from Firebase",
            "In both cases the API sets its own JWT cookie, which lasts 7 days",
            "An educator adds lectures, and the videos go to Cloudinary",
            "The course stays hidden until its educator publishes it",
            "A forgotten password is reset with a code sent by email"
        ],
        keyDecisions: [
            "One kind of session: Email and Google sign-in end in the same cookie, so the rest of the app needs one check",
            "Drafts first: A course is public only after its educator publishes it"
        ],
        limitations: [
            "Students can’t enrol, pay or watch a lecture yet. The app covers the catalog and the educator’s side",
            "There is no public demo"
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
        description: "Turns a YouTube link or a recording into a transcript, a summary, action items and decisions, then answers questions about it. It is written in Python and also handles speech that mixes Hindi and English.",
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
        howItWorks: [
            "yt-dlp downloads the audio of a YouTube video, or pydub converts your own file",
            "The audio is cut into 10-minute parts",
            "Whisper writes down English on the same machine. Hindi and Hinglish go to Sarvam AI in 25-second pieces",
            "Gemini summarises long transcripts in parts, then lists tasks, decisions and open questions",
            "For chat, ChromaDB finds the four closest pieces of the transcript, and Gemini answers from them"
        ],
        keyDecisions: [
            "Two speech engines: Whisper runs locally for English, and the Sarvam AI API handles Hindi and Hinglish",
            "Local vector search: ChromaDB and all-MiniLM-L6-v2 embeddings run on the same machine as the app",
            "Answers from the transcript only: The chat is told to say so when the transcript does not contain the answer"
        ],
        lessonsLearned: [
            "Long transcripts have to be split and summarised in parts before a final summary is written",
            "Speech to text and search can run locally, but the summary and chat still need the Gemini API"
        ],
        limitations: [
            "It does not tell speakers apart",
            "The summary and the chat need the Gemini API"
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
        description: "A link shortener with honest click counts. You shorten an address, share it or print its QR code, and can change where it leads later. Bots, chat previews and browser preloads are left out of the numbers.",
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
        features: [
            "Custom aliases: Pick your own short name, or take a random 7-character code",
            "Links you can edit: Send a link somewhere new, or turn it off, and the short address stays the same",
            "QR codes: Download one as a PNG or SVG. Scans are counted apart from other clicks",
            "Expiry and click limits: A link can stop on a date or after a number of clicks, even when many people arrive at once",
            "Passwords: Only a salted hash of the password is stored, and wrong tries are limited",
            "Private click stats: See clicks and unique visitors by day, country, device, browser and referrer. IP addresses are never stored",
            "Bots left out: Known bots, chat previews and browser preloads are not counted as clicks"
        ],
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


