// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// How each project fits together: boxes, arrows and a few words on every arrow.
// Every part was checked against the code on GitHub (December 2026), not the README.
// To add one: `nodes`, `edges` and `stack`. The geometry is in lib/diagram.ts, and
// `npm run test:ui` checks that nothing overlaps and that every text fits.

/** `column` is 0 to 2 (3 only without words on level arrows); `row` may be a half. */
export type DiagramNode = readonly [column: number, row: number, name: string, role: string]
/**
 * An arrow leaves sideways, unless `route` says otherwise. v: straight up or down.
 * hv: sideways, then into the top or bottom. vh: up or down, then into the side.
 */
export type DiagramEdge = readonly [from: string, to: string, label?: string, route?: 'v' | 'hv' | 'vh']

export type Diagram = {
    /** Only for a part of another kind than the rest: filled with the accent. Most drawings have none. */
    key?: string
    nodes: Readonly<Record<string, DiagramNode>>
    edges: readonly DiagramEdge[]
    /** The boxes from top to bottom on phones. An inner list is set in under the box before it. */
    stack: readonly (string | readonly string[])[]
    /**
     * The paths the dot takes, in order, each a list of parts. It may go back along
     * an arrow for a reply. Without it: every way through the drawing (lib/diagram).
     */
    flow?: readonly (readonly string[])[]
    /** The line under the drawing, if not "How … fits together". */
    caption?: string
    /** The whole drawing in plain sentences, for screen readers and AI tools. */
    text?: string
}

export const projectDiagrams: Readonly<Record<string, Diagram>> = {
    // app/[code]/route.ts, lib/links/find-link.ts, lib/clicks/record.ts
    taptrail: {
        key: 'route',
        nodes: {
            visitor: [0, 1, 'Visitor', 'link or QR scan'],
            route: [1, 1, 'Redirect route', 'Next.js'],
            destination: [1, 0, 'Destination', 'the long address'],
            redis: [2, 1, 'Upstash Redis', 'link cache'],
            click: [1, 2, 'Save the click', 'after the reply'],
            db: [2, 2, 'Neon Postgres', 'links, clicks'],
            stats: [2, 3, 'Dashboard', 'click stats'],
        },
        edges: [
            ['visitor', 'route', 'GET /code'], ['route', 'destination', '302', 'v'], ['route', 'redis', 'find link'], ['redis', 'db', 'not found', 'v'],
            ['route', 'click', 'after()', 'v'], ['click', 'db', 'insert'], ['db', 'stats', 'totals', 'v'],
        ],
        stack: ['visitor', 'route', ['destination', 'redis', 'click', 'db'], 'stats'],
        flow: [
            ['visitor', 'route', 'redis', 'route', 'destination'],
            ['visitor', 'route', 'redis', 'db', 'redis', 'route', 'destination'],
            ['route', 'click', 'db', 'stats'],
        ],
        caption: 'Links with a password or a click limit are never answered from Redis. Postgres checks them each time.',
        text: 'A visitor opens a short link or scans its QR code. The Next.js redirect route looks the link up in Upstash Redis. If it is not there, it is read from Neon Postgres and kept in Redis for next time. The visitor is then sent to the destination with a 302. After that, the click is saved in Postgres, and the dashboard shows the stats.',
    },
    // backend/src/server.js, routes/, config/database.js
    smartmess: {
        nodes: {
            student: [0, 0, 'Student pages', 'React'],
            admin: [0, 1, 'Admin pages', 'React'],
            api: [1, 0.5, 'Express API', 'on Render'],
            db: [2, 0.5, 'Supabase', 'Postgres, 8 tables'],
        },
        edges: [['student', 'api', 'rate, report'], ['admin', 'api', 'edit menus'], ['api', 'db', 'supabase-js']],
        stack: ['student', 'admin', 'api', 'db'],
    },
    // api/admin-proxy.js, server/routes/adminRoutes.js, server/auth/service.js
    'dev-portfolio-admin-panel': {
        nodes: {
            app: [0, 0, 'React admin app', 'my browser'],
            proxy: [0, 1, 'Vercel function', 'same address'],
            api: [1, 1, 'Express server', 'on Render'],
            site: [2, 0.5, 'Portfolio data', 'MongoDB'],
            chats: [2, 1.5, 'Chat data', 'MongoDB'],
        },
        edges: [['app', 'proxy', '/api/admin', 'v'], ['proxy', 'api', 'forwards'], ['api', 'site', 'only reads'], ['api', 'chats', 'only reads']],
        stack: ['app', 'proxy', 'api', ['site', 'chats']],
    },
    // backend/src/index.js, controllers/message.controller.js, lib/socket.js
    'real-time-chat-app': {
        key: 'socket',
        nodes: {
            app: [0, 1, 'React app', 'Zustand stores'],
            api: [1, 0, 'Express API', 'JWT cookie'],
            cdn: [2, 0, 'Cloudinary', 'images'],
            db: [2, 1, 'MongoDB', 'users, messages'],
            socket: [1, 2, 'Socket.IO', 'same Node server'],
        },
        edges: [
            ['app', 'api', 'POST message', 'vh'], ['api', 'cdn', 'if an image'], ['api', 'db', 'save first'],
            ['api', 'socket', 'then emit', 'v'], ['socket', 'app', 'newMessage', 'hv'],
        ],
        stack: ['app', 'api', ['cdn', 'db'], 'socket'],
    },
    // backend/server.js, controllers/product.controller.js, frontend/src/store
    'mern-product-store': {
        nodes: {
            app: [0, 0, 'React app', 'Chakra, Zustand'],
            api: [1, 0, 'Express API', 'also serves the app'],
            db: [2, 0, 'MongoDB', 'Mongoose model'],
        },
        edges: [['app', 'api', '/api/products'], ['api', 'db', 'CRUD']],
        stack: ['app', 'api', 'db'],
    },
    // backend/src/server.js, middleware/rateLimiter.js, controllers/notesController.js
    'notes-app': {
        nodes: {
            request: [0, 0, 'API request', 'JSON'],
            limit: [1, 0, 'Rate limiter', 'Upstash Redis'],
            blocked: [1, 1, '429 reply', 'too many requests'],
            api: [2, 0, 'Notes routes', 'Express'],
            db: [2, 1, 'MongoDB', 'title, content'],
        },
        edges: [['request', 'limit', '/api/notes'], ['limit', 'blocked', 'over 100/min', 'v'], ['limit', 'api', 'allowed'], ['api', 'db', 'CRUD', 'v']],
        stack: ['request', 'limit', ['blocked'], 'api', 'db'],
        flow: [['request', 'limit', 'api', 'db'], ['request', 'limit', 'blocked']],
    },
    // main.py, generate_process.py, text_to_audio.py
    'aireel-studio': {
        key: 'worker',
        nodes: {
            page: [0, 0, 'Upload page', 'Flask'],
            folder: [1, 0, 'One folder', 'images, text'],
            worker: [1, 1, 'Worker script', 'looks every 4 s'],
            voice: [2, 1, 'ElevenLabs', 'speech'],
            video: [1, 2, 'ffmpeg', '1080 × 1920 video'],
            gallery: [0, 2, 'Gallery page', 'Flask'],
        },
        edges: [
            ['page', 'folder', 'saves files'], ['folder', 'worker', 'if not done', 'v'], ['worker', 'voice', 'text to MP3'],
            ['worker', 'video', 'images, MP3', 'v'], ['video', 'gallery', 'static/reels'],
        ],
        stack: ['page', 'folder', 'worker', ['voice'], 'video', 'gallery'],
        flow: [['page', 'folder', 'worker', 'voice', 'worker', 'video', 'gallery']],
        caption: 'The worker is a separate Python process. The website and the worker only share a folder.',
    },
    // 002 calculator/script.js
    'glass-morphism-calculator': {
        nodes: {
            input: [0, 0, 'Buttons, keys', 'click, touch, type'],
            calc: [1, 0, 'Calculator class', 'two numbers, one op'],
            screen: [2, 0, 'Display', 'current, previous'],
        },
        edges: [['input', 'calc', 'one press'], ['calc', 'screen', 'new values']],
        stack: ['input', 'calc', 'screen'],
    },
    // 003 captcha-generator/script.js
    'custom-captcha-generator': {
        nodes: {
            code: [0, 0, 'Random code', '6 letters or digits'],
            shown: [1, 0, 'On the page', 'text on a picture'],
            check: [1, 1, 'Compare', 'capitals matter'],
        },
        edges: [['code', 'shown', 'innerText'], ['shown', 'check', 'you type it', 'v'], ['check', 'code', 'match, after 2 s', 'hv']],
        stack: ['code', 'shown', 'check'],
        flow: [['code', 'shown', 'check', 'code']],
    },
    // 009 Todo List - Advanced/app.js
    'taskmaster-pro': {
        nodes: {
            form: [0, 0, 'Task form', 'reads words as tags'],
            app: [1, 0, 'TodoApp class', 'app.js'],
            store: [2, 0, 'localStorage', 'tasks, stats, theme'],
            list: [1, 1, 'Task list', 'filter, sort, drag'],
            file: [2, 1, 'JSON file', 'your backup'],
        },
        edges: [['form', 'app', 'add, edit'], ['app', 'store', 'every change'], ['app', 'list', 'draws', 'v'], ['app', 'file', 'export']],
        stack: ['form', 'app', ['store', 'list', 'file']],
    },
    // 005 flappy-bird/script.js
    'flappy-bird-game': {
        nodes: {
            input: [0, 0, 'Key, tap, click', 'flap'],
            pipes: [0, 1, 'Pipes', 'random height'],
            loop: [1, 0, 'Frame loop', 'gravity, movement'],
            hit: [2, 0, 'Collision check', 'two rectangles'],
            score: [1, 1, 'Score', 'on the page'],
            over: [2, 1, 'Game over', 'any key restarts'],
        },
        edges: [['input', 'loop', 'speed -7.6'], ['pipes', 'loop', '3px a frame'], ['loop', 'score', 'pipe passed', 'v'], ['loop', 'hit', 'positions'], ['hit', 'over', 'overlap', 'v']],
        stack: ['input', 'pipes', 'loop', ['score'], 'hit', 'over'],
    },
    // 002 PDF_to_Audio_Book_using_Python/main.py
    'pdf-to-audio-book': {
        nodes: {
            pick: [0, 0.5, 'File picker', 'Tkinter'],
            read: [1, 0.5, 'PyPDF2', 'text of all pages'],
            speak: [2, 0, 'pyttsx3', 'speaks, offline'],
            save: [2, 1, 'gTTS', 'needs internet'],
        },
        edges: [['pick', 'read', 'PDF path'], ['read', 'speak', 'read aloud'], ['read', 'save', 'save an MP3']],
        stack: ['pick', 'read', ['speak', 'save']],
    },
    // 004 ecommerce-website-master/index.html, assets/js/script.js
    shopease: {
        nodes: {
            page: [0, 1, 'Store page', 'HTML and CSS'],
            script: [1, 1, 'script.js', 'click handlers'],
            popup: [2, 0, 'Popup, message', 'newsletter, sale'],
            menu: [2, 1, 'Phone menus', 'two side panels'],
            sidebar: [2, 2, 'Category list', 'one open at a time'],
        },
        edges: [['page', 'script', 'clicks'], ['script', 'popup', 'closes'], ['script', 'menu', 'opens, closes'], ['script', 'sidebar', 'opens one']],
        stack: ['page', 'script', ['popup', 'menu', 'sidebar']],
    },
    // 006 food delivery website/app.js, products.json
    dishdash: {
        nodes: {
            file: [0, 0, 'products.json', '8 meals'],
            app: [1, 0, 'app.js', 'cards and cart'],
            store: [2, 0, 'localStorage', 'saved cart'],
            page: [1, 1, 'Page', 'cards, badge, total'],
        },
        edges: [['file', 'app', 'fetch'], ['app', 'store', 'cart as JSON'], ['app', 'page', 'draws', 'v']],
        stack: ['file', 'app', ['store', 'page']],
    },
    // 004 Grocery Store Application/backend
    'python-grocery-store': {
        nodes: {
            pages: [0, 0, 'Shop pages', 'Bootstrap, jQuery'],
            api: [1, 0, 'Flask server', 'JSON routes'],
            dao: [2, 0, 'Query files', 'one per subject'],
            db: [2, 1, 'MySQL', '4 tables'],
        },
        edges: [['pages', 'api', 'AJAX'], ['api', 'dao', 'calls'], ['dao', 'db', 'pool of 5', 'v']],
        stack: ['pages', 'api', 'dao', 'db'],
    },
    // backend/src/app.js, services/realtime.service.js, controllers/joinRequest.controller.js
    buildmyteam: {
        nodes: {
            app: [0, 1, 'React app', 'on Vercel'],
            stream: [1, 0, 'Live updates', 'Server-Sent Events'],
            api: [1, 1, 'Express API', 'on Render'],
            db: [2, 1, 'MongoDB', 'teams, requests'],
        },
        edges: [['app', 'api', 'REST, JWT'], ['api', 'db', 'Mongoose'], ['api', 'stream', 'after a change', 'v'], ['stream', 'app', 'notifications', 'hv']],
        stack: ['app', 'api', ['db', 'stream']],
        flow: [['app', 'api', 'db', 'api', 'stream', 'app']],
    },
    // src/app.py, src/attention.py
    focusguard: {
        nodes: {
            camera: [0, 0.5, 'Webcam', 'OpenCV'],
            face: [1, 0, 'Haar cascades', 'finds the face'],
            phone: [1, 1, 'YOLOv4-tiny', 'finds a phone'],
            rule: [2, 0.5, 'Position rule', 'phone below face'],
            timer: [2, 1.5, '4-second timer', '0.35 s of slack'],
            alarm: [1, 2, 'Alert', 'beep and text'],
        },
        edges: [
            ['camera', 'face', 'each frame'], ['camera', 'phone', 'each frame'], ['face', 'rule', 'face box'], ['phone', 'rule', 'phone box'],
            ['rule', 'timer', 'still true', 'v'], ['timer', 'alarm', 'once'],
        ],
        stack: ['camera', ['face', 'phone'], 'rule', 'timer', 'alarm'],
    },
    // backend/controllers, services/signature, config/storage.js
    truecert: {
        nodes: {
            issuer: [0, 0, 'Issuer studio', 'React, Fabric'],
            anyone: [0, 1, 'Verify page', 'opened by QR code'],
            api: [1, 0, 'Express API', 'signs and checks'],
            files: [2, 0, 'Cloudinary', 'private PDFs'],
            db: [2, 1, 'PostgreSQL', 'certificates, scans'],
        },
        edges: [['issuer', 'api', 'design, names'], ['anyone', 'api', 'scanned ID'], ['api', 'files', 'PDF'], ['api', 'db', 'signed record']],
        stack: ['issuer', 'anyone', 'api', ['files', 'db']],
    },
    // fire_detection.py
    'fire-detection-alert-system': {
        nodes: {
            camera: [0, 0, 'Webcam', 'OpenCV'],
            mask: [1, 0, 'Fire mask', 'colour, brightness'],
            shape: [2, 0, 'Shapes', 'size, movement'],
            gate: [2, 1, 'Frame counter', 'two in a row'],
            alarm: [1, 1, 'Alert', 'sound, red boxes'],
        },
        edges: [['camera', 'mask', 'each frame'], ['mask', 'shape', 'contours'], ['shape', 'gate', 'looks like fire', 'v'], ['gate', 'alarm', 'confirmed']],
        stack: ['camera', 'mask', 'shape', 'gate', 'alarm'],
    },
    // app.py
    ziplink: {
        nodes: {
            form: [0, 0, 'Link form', 'Jinja2 page'],
            visitor: [0, 1, 'Visitor', 'has the short link'],
            app: [1, 0, 'Flask app', 'random 6-char code'],
            db: [2, 0, 'SQLite', 'links, visit counts'],
            target: [1, 1, 'Long address', 'any website'],
        },
        edges: [['form', 'app', 'POST'], ['visitor', 'app', 'GET /code'], ['app', 'db', 'save, count'], ['app', 'target', '302', 'v']],
        stack: ['form', 'visitor', 'app', ['db', 'target']],
        flow: [['form', 'app', 'db'], ['visitor', 'app', 'db', 'app', 'target']],
    },
    // src/actions, src/proxy.ts, src/app/api/uploadthing/core.ts, prisma/schema.prisma
    instax: {
        nodes: {
            app: [0, 1, 'Next.js pages', 'React'],
            clerk: [1, 0, 'Clerk', 'accounts'],
            actions: [1, 1, 'Server Actions', 'like, post, follow'],
            db: [2, 1, 'Neon Postgres', 'users, posts, likes'],
            files: [1, 2, 'UploadThing', 'post images'],
        },
        edges: [['app', 'actions', 'direct call'], ['actions', 'clerk', 'who is it?', 'v'], ['actions', 'db', 'Prisma'], ['app', 'files', 'one, up to 4 MB', 'vh']],
        stack: ['app', ['files'], 'actions', ['clerk', 'db']],
    },
    // video_to_mp3.py, mp3_to_json.py, merge_chunks.py, preprocess_json.py, process_incoming.py
    'rag-ai-teaching-assistant': {
        nodes: {
            videos: [0, 0, 'Course videos', '18 lectures'],
            audio: [1, 0, 'FFmpeg', 'one MP3 each'],
            text: [2, 0, 'Whisper large-v2', 'English, with times'],
            chunks: [2, 1, 'Merge script', 'five pieces to one'],
            store: [1, 1, 'Vector file', 'BGE-M3, Joblib'],
            question: [0, 2, 'Question', 'in the terminal'],
            search: [1, 2, 'Search', 'cosine similarity'],
            model: [2, 2, 'Gemini 2.5 Flash', 'writes the reply'],
            answer: [2, 3, 'Answer', 'video and MM:SS'],
        },
        edges: [
            ['videos', 'audio', 'video files'], ['audio', 'text', 'Hindi speech'], ['text', 'chunks', 'short pieces', 'v'], ['chunks', 'store', 'embed'],
            ['store', 'search', 'all vectors', 'v'], ['question', 'search', 'embed'], ['search', 'model', 'five closest'], ['model', 'answer', 'cites', 'v'],
        ],
        stack: ['videos', 'audio', 'text', 'chunks', 'store', 'question', 'search', 'model', 'answer'],
        caption: 'Everything up to the vector file runs once, before the first question.',
    },
    // backend/server.js, routes/, lib/nodemailer.js
    'mern-linkedin-clone': {
        nodes: {
            app: [0, 1, 'React app', 'React Query'],
            api: [1, 1, 'Express API', 'JWT cookie'],
            media: [2, 0, 'Cloudinary', 'images'],
            db: [2, 1, 'MongoDB', 'people, posts'],
            mail: [2, 2, 'Nodemailer', 'SMTP'],
        },
        edges: [['app', 'api', 'REST'], ['api', 'media', 'upload'], ['api', 'db', 'Mongoose'], ['api', 'mail', 'email alerts']],
        stack: ['app', 'api', ['media', 'db', 'mail']],
    },
    // backend/src/index.js, lib/socket.js, controller/admin.controller.js, frontend/src/store
    'spotify-clone': {
        key: 'socket',
        nodes: {
            app: [0, 1, 'React app', 'player in Zustand'],
            cdn: [1, 0, 'Cloudinary', 'songs, covers'],
            api: [1, 1, 'Express API', 'songs, albums'],
            auth: [2, 0, 'Clerk', 'accounts'],
            db: [2, 1, 'MongoDB', 'songs, messages'],
            socket: [1, 2, 'Socket.io', 'chat, now playing'],
        },
        edges: [
            ['app', 'cdn', 'plays the file', 'vh'], ['app', 'api', 'Axios'], ['app', 'socket', 'events', 'vh'], ['api', 'cdn', 'admin upload', 'v'],
            ['api', 'auth', 'session'], ['api', 'db', 'Mongoose'], ['socket', 'db', 'messages'],
        ],
        stack: ['app', 'socket', 'api', ['db', 'auth', 'cdn']],
        flow: [['app', 'api', 'auth', 'api', 'db'], ['app', 'cdn'], ['app', 'socket', 'db'], ['app', 'api', 'cdn']],
    },
    // backend/src/services/{upload,ocr,ai}.service.js, controllers/, frontend/src/hooks
    'kanoon-mate': {
        nodes: {
            app: [0, 1, 'React app', 'upload, results'],
            speech: [0, 2, 'Web Speech API', 'in the browser'],
            files: [1, 0, 'Cloudinary', 'original file'],
            api: [1, 1, 'Express API', 'checks the owner'],
            pdf: [2, 0, 'pdf-parse', 'text from PDFs'],
            ocr: [2, 1, 'Tesseract.js', 'text from photos'],
            model: [2, 2, 'Gemini 2.5 Flash', 'explains the text'],
            db: [1, 2, 'MongoDB', 'text, analysis'],
        },
        edges: [
            ['app', 'speech', 'voice', 'v'], ['app', 'api', 'PDF or photo'], ['api', 'files', 'store', 'v'], ['api', 'pdf', 'if a PDF'],
            ['api', 'ocr', 'if a photo'], ['api', 'model', 'text, JSON'], ['api', 'db', 'save', 'v'],
        ],
        stack: ['app', ['speech'], 'api', ['files', 'pdf', 'ocr', 'model', 'db']],
        // The upload, a PDF or a photo, then the explanation.
        flow: [['app', 'api', 'files'], ['api', 'pdf', 'api', 'db'], ['api', 'ocr', 'api', 'db'], ['api', 'model', 'api', 'db'], ['app', 'speech']],
    },
    // backend/index.js, route/, config/, frontend/src/pages/Login.jsx
    'smart-lms': {
        nodes: {
            app: [0, 1, 'React app', 'Redux Toolkit'],
            google: [0, 0, 'Firebase', 'Google window'],
            api: [1, 1, 'Express API', 'JWT cookie'],
            media: [2, 0, 'Cloudinary', 'videos, images'],
            db: [2, 1, 'MongoDB', 'courses, lectures'],
            mail: [2, 2, 'Nodemailer', 'reset codes'],
        },
        edges: [['app', 'google', 'sign in', 'v'], ['app', 'api', 'Axios'], ['api', 'media', 'upload'], ['api', 'db', 'Mongoose'], ['api', 'mail', 'one-time code']],
        stack: ['app', ['google'], 'api', ['media', 'db', 'mail']],
    },
    // app.py, core/, utils/audio_processor.py
    insightaudio: {
        nodes: {
            app: [0, 0, 'Streamlit app', 'link or file in'],
            audio: [1, 0, 'yt-dlp, pydub', 'audio as WAV'],
            speech: [2, 0, 'Speech to text', 'Whisper or Sarvam'],
            text: [2, 1, 'Transcript', 'one long text'],
            chains: [1, 1, 'Gemini prompts', 'one per result'],
            store: [2, 2, 'ChromaDB', 'MiniLM vectors'],
            chat: [1, 2, 'Gemini chat', 'transcript only'],
        },
        edges: [
            ['app', 'audio', 'source'], ['audio', 'speech', '10-min parts'], ['speech', 'text', 'joined', 'v'], ['text', 'chains', 'LangChain'],
            ['text', 'store', '500 characters', 'v'], ['store', 'chat', 'four closest'], ['chains', 'app', 'summary, tasks', 'hv'], ['chat', 'app', 'answers', 'hv'],
        ],
        stack: ['app', 'audio', 'speech', 'text', ['chains', 'store', 'chat']],
    },
}
