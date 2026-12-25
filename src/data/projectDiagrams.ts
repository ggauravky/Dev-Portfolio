// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// How nine projects fit together. Every part was checked against the code on
// GitHub (December 2026), which wins over `diagrams.system` in projectsData.js.
// A node is [column, row, name, role]; an edge is [from, to]
// and leaves sideways, unless its third value says otherwise.

export type DiagramNode = readonly [column: number, row: number, name: string, role: string]
/**
 * v: straight up or down. hv: sideways, then into the top or bottom. vh: down,
 * then into the side. vhv: down, across, down. left, right: around the outside.
 */
export type DiagramEdge = readonly [from: string, to: string, route?: 'v' | 'hv' | 'vh' | 'vhv' | 'left' | 'right']

export type Diagram = {
    /** The part that makes the project what it is: filled with the accent. */
    key: string
    nodes: Readonly<Record<string, DiagramNode>>
    edges: readonly DiagramEdge[]
    /**
     * The paths the dot takes, in order, each a list of parts. It may go back along
     * an arrow for a reply. Without it: every way through the drawing (lib/diagram).
     */
    flow?: readonly (readonly string[])[]
    /** A word beside a straight arrow, by 'from-to'. */
    labels?: Readonly<Record<string, string>>
    /** 'from-to' of the arrows used only sometimes; the caption says when. */
    dashed?: readonly string[]
    /** The line under the drawing, if not "How … fits together". */
    caption?: string
    /** The same parts and arrows in two columns, for phones. */
    narrow: { places: Readonly<Record<string, readonly [column: 0 | 1, row: number]>>; edges: readonly DiagramEdge[] }
    /** The whole drawing in plain sentences, for screen readers and AI tools. */
    text?: string
}

export const projectDiagrams: Readonly<Record<string, Diagram>> = {
    // app/[code]/route.ts, lib/links/find-link.ts and lib/clicks/record.ts in TapTrail.
    taptrail: {
        key: 'route',
        nodes: {
            visitor: [0, 1, 'Visitor', 'link or QR scan'],
            route: [1, 1, 'Redirect route', 'Next.js'],
            destination: [1, 0, 'Destination', '302 redirect'],
            redis: [2, 1, 'Upstash Redis', 'fast lookup'],
            click: [1, 2, 'Save the click', 'after the reply'],
            db: [2, 2, 'Neon Postgres', 'links, clicks'],
            stats: [3, 2, 'Dashboard', 'click stats'],
        },
        edges: [
            ['visitor', 'route'], ['route', 'redis'], ['redis', 'db', 'v'], ['route', 'destination', 'v'],
            ['route', 'click', 'v'], ['click', 'db'], ['db', 'stats'],
        ],
        labels: { 'redis-db': 'not found' },
        flow: [
            ['visitor', 'route', 'redis', 'route', 'destination'],
            ['visitor', 'route', 'redis', 'db', 'redis', 'route', 'destination'],
            ['route', 'click', 'db', 'stats'],
        ],
        caption: 'Links with a password or a click limit are never answered from Redis. Postgres checks them each time.',
        text: 'A visitor opens a short link or scans its QR code. The Next.js redirect route looks the link up in Upstash Redis. If it is not there, it is read from Neon Postgres and kept in Redis for next time. The visitor is then sent to the destination with a 302. After that, the click is saved in Postgres, and the dashboard shows the stats.',
        narrow: {
            places: { visitor: [0, 0], route: [0, 1], redis: [1, 1], click: [0, 2], db: [1, 2], destination: [0, 3], stats: [1, 3] },
            edges: [
                ['visitor', 'route', 'v'], ['route', 'redis'], ['redis', 'db', 'v'], ['route', 'destination', 'left'],
                ['route', 'click', 'v'], ['click', 'db'], ['db', 'stats', 'v'],
            ],
        },
    },
    smartmess: {
        key: 'api',
        nodes: {
            app: [0, 1, 'React app', 'client'],
            api: [1, 1, 'Express API', 'requests'],
            jwt: [2, 0, 'JWT check', 'sign-in'],
            db: [2, 1, 'MongoDB Atlas', 'data'],
            admin: [2, 2, 'Admin dashboard', 'management'],
        },
        edges: [['app', 'api'], ['api', 'jwt'], ['api', 'db'], ['api', 'admin']],
        narrow: {
            places: { app: [0, 0], api: [0, 1], jwt: [1, 0], db: [1, 1], admin: [1, 2] },
            edges: [
                ['app', 'api', 'v'], ['api', 'jwt'], ['api', 'db'], ['api', 'admin'],
            ],
        },
    },
    'real-time-chat-app': {
        key: 'socket',
        nodes: {
            app: [0, 0.75, 'React app', 'client'],
            socket: [1, 0, 'Socket.IO server', 'live messages'],
            api: [1, 1.5, 'Express API', 'sign-in, sending'],
            db: [2, 1, 'MongoDB Atlas', 'users, messages'],
            cdn: [2, 2, 'Cloudinary', 'images'],
        },
        edges: [['app', 'socket'], ['app', 'api'], ['api', 'db'], ['api', 'cdn']],
        narrow: {
            places: { app: [0, 0], socket: [1, 0], api: [0, 1], db: [1, 1], cdn: [1, 2] },
            edges: [
                ['app', 'socket'], ['app', 'api', 'v'], ['api', 'db'], ['api', 'cdn'],
            ],
        },
    },
    'rag-ai-teaching-assistant': {
        key: 'search',
        nodes: {
            videos: [0, 0, 'Course videos', 'mp4, webm'],
            audio: [1, 0, 'Audio', 'FFmpeg'],
            text: [2, 0, 'Transcript', 'Whisper, timed'],
            chunks: [3, 0, 'Chunks', 'merged in fives'],
            store: [3, 1, 'Vector store', 'BGE-M3, joblib'],
            question: [0, 2, 'Question', 'BGE-M3 vector'],
            search: [1, 2, 'Closest chunks', 'cosine similarity'],
            model: [2, 2, 'Gemini 2.5 Flash', 'writes the reply'],
            answer: [3, 2, 'Answer', 'with timestamps'],
        },
        edges: [
            ['videos', 'audio'], ['audio', 'text'], ['text', 'chunks'], ['chunks', 'store', 'v'], ['store', 'search', 'hv'],
            ['question', 'search'], ['search', 'model'], ['model', 'answer'],
        ],
        narrow: {
            places: { videos: [0, 0], audio: [1, 0], text: [1, 1], chunks: [0, 1], store: [0, 2], search: [0, 3], question: [1, 3], model: [0, 4], answer: [1, 4] },
            edges: [
                ['videos', 'audio'], ['audio', 'text', 'v'], ['text', 'chunks'], ['chunks', 'store', 'v'], ['store', 'search', 'v'],
                ['question', 'search'], ['search', 'model', 'v'], ['model', 'answer'],
            ],
        },
    },
    'mern-linkedin-clone': {
        key: 'api',
        nodes: {
            app: [0, 1.5, 'React app', 'React Query'],
            api: [1, 1.5, 'Express API', 'requests'],
            jwt: [2, 0, 'JWT check', 'sign-in'],
            db: [2, 1, 'MongoDB', 'data'],
            media: [2, 2, 'Cloudinary', 'images'],
            mail: [2, 3, 'Nodemailer', 'email'],
        },
        edges: [['app', 'api'], ['api', 'jwt'], ['api', 'db'], ['api', 'media'], ['api', 'mail']],
        narrow: {
            places: { app: [0, 0], api: [0, 1], jwt: [1, 0], db: [1, 1], media: [1, 2], mail: [1, 3] },
            edges: [
                ['app', 'api', 'v'], ['api', 'jwt'], ['api', 'db'], ['api', 'media'], ['api', 'mail'],
            ],
        },
    },
    'spotify-clone': {
        key: 'socket',
        nodes: {
            app: [0, 1, 'React, Zustand', 'player'],
            cdn: [1, 0, 'Cloudinary', 'audio, images'],
            api: [1, 1, 'Express API', 'requests'],
            socket: [1, 2, 'Socket.io', 'activity, chat'],
            auth: [2, 0, 'Clerk', 'sign-in'],
            db: [2, 1, 'MongoDB', 'data'],
            friends: [2, 2, 'Friends', 'activity feed'],
        },
        edges: [['app', 'cdn'], ['app', 'api'], ['app', 'socket'], ['api', 'auth'], ['api', 'db'], ['socket', 'friends']],
        narrow: {
            places: { app: [0, 0], cdn: [1, 0], api: [0, 1], auth: [1, 1], db: [1, 2], socket: [0, 3], friends: [1, 3] },
            edges: [
                ['app', 'cdn'], ['app', 'api', 'v'], ['app', 'socket', 'left'], ['api', 'auth'], ['api', 'db'], ['socket', 'friends'],
            ],
        },
    },
    'kanoon-mate': {
        key: 'model',
        nodes: {
            app: [0, 1, 'React app', 'upload'],
            speech: [0, 2, 'Web Speech API', 'voice'],
            api: [1, 1, 'Express API', 'requests'],
            pdf: [2, 0, 'PDF-Parse', 'digital PDFs'],
            ocr: [2, 1, 'Tesseract.js', 'images'],
            help: [2, 2, 'Helpline hub', 'legal aid'],
            model: [3, 0.5, 'Gemini 2.5 Flash', 'analysis'],
            db: [3, 2, 'MongoDB Atlas', 'saved results'],
        },
        edges: [
            ['app', 'speech', 'v'], ['app', 'api'], ['api', 'pdf'], ['api', 'ocr'], ['api', 'help'],
            ['pdf', 'model'], ['ocr', 'model'], ['model', 'db', 'v'],
        ],
        // A PDF, an image, then the helplines.
        flow: [['app', 'api', 'pdf', 'model', 'db'], ['app', 'api', 'ocr', 'model', 'db'], ['app', 'api', 'help']],
        narrow: {
            places: { app: [0, 0], speech: [1, 0], api: [0, 1], help: [1, 1], pdf: [0, 2], ocr: [1, 2], model: [0, 3], db: [0, 4] },
            edges: [
                ['app', 'speech'], ['app', 'api', 'v'], ['api', 'pdf', 'v'], ['api', 'ocr', 'vhv'], ['api', 'help'],
                ['pdf', 'model', 'v'], ['ocr', 'model', 'vh'], ['model', 'db', 'v'],
            ],
        },
    },
    'smart-lms': {
        key: 'api',
        nodes: {
            app: [0, 1, 'React and Redux', 'client'],
            auth: [1, 0, 'Firebase', 'Google sign-in'],
            api: [1, 1, 'Express API', 'courses, lectures'],
            jwt: [2, 0, 'JWT check', 'session'],
            db: [2, 1, 'MongoDB', 'data'],
            media: [2, 2, 'Cloudinary', 'uploads'],
        },
        edges: [['app', 'auth'], ['app', 'api'], ['api', 'jwt'], ['api', 'db'], ['api', 'media']],
        narrow: {
            places: { app: [0, 0], auth: [1, 0], api: [0, 1], jwt: [1, 1], db: [1, 2], media: [1, 3] },
            edges: [
                ['app', 'auth'], ['app', 'api', 'v'], ['api', 'jwt'], ['api', 'db'], ['api', 'media'],
            ],
        },
    },
    insightaudio: {
        key: 'model',
        nodes: {
            app: [0, 0, 'Streamlit app', 'link or file'],
            audio: [1, 0, 'yt-dlp, FFmpeg', 'audio'],
            split: [2, 0, 'pydub', 'chunks'],
            speech: [3, 0, 'Whisper, Sarvam', 'speech to text'],
            chain: [3, 1, 'LangChain', 'transcript'],
            model: [2, 1, 'Gemini', 'summary, tasks'],
            report: [1, 1, 'Report', 'Markdown, text'],
            store: [3, 2, 'ChromaDB', 'MiniLM vectors'],
            answer: [2, 2, 'RAG search', 'answers'],
        },
        edges: [
            ['app', 'audio'], ['audio', 'split'], ['split', 'speech'], ['speech', 'chain', 'v'], ['chain', 'model'],
            ['model', 'report'], ['chain', 'store', 'v'], ['store', 'answer'], ['report', 'app', 'hv'], ['answer', 'app', 'hv'],
        ],
        narrow: {
            places: { app: [0, 0], audio: [1, 0], split: [1, 1], speech: [1, 2], chain: [1, 3], model: [0, 3], report: [0, 2], store: [1, 4], answer: [0, 4] },
            edges: [
                ['app', 'audio'], ['audio', 'split', 'v'], ['split', 'speech', 'v'], ['speech', 'chain', 'v'], ['chain', 'model'],
                ['model', 'report', 'v'], ['chain', 'store', 'v'], ['store', 'answer'], ['report', 'app', 'v'], ['answer', 'app', 'left'],
            ],
        },
    },
}
