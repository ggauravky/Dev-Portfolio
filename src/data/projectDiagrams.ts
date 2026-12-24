// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// How eight projects fit together. Every part was checked against the code on
// GitHub (December 2026), which wins over `diagrams.system` in projectsData.js.
// A node is [column, row, name, role]; an edge is [from, to]
// and leaves sideways, unless its third value says otherwise.

export type DiagramNode = readonly [column: number, row: number, name: string, role: string]
/**
 * v: straight up or down. hv: sideways, then into the top or bottom. vh: down,
 * then into the side. left, right: around the outside of the drawing.
 */
export type DiagramEdge = readonly [from: string, to: string, route?: 'v' | 'hv' | 'vh' | 'left' | 'right']

export type Diagram = {
    /** The part that makes the project what it is: filled with the accent. */
    key: string
    nodes: Readonly<Record<string, DiagramNode>>
    edges: readonly DiagramEdge[]
    /** 'from-to' of the dashed arrows. Without it they are the key part's own. */
    dashed?: readonly string[]
    /** The same parts and arrows in two columns, for phones. */
    narrow?: { places: Readonly<Record<string, readonly [column: 0 | 1, row: number]>>; edges: readonly DiagramEdge[] }
    /** The whole drawing in plain sentences, for screen readers and AI tools. */
    text?: string
}

export const projectDiagrams: Readonly<Record<string, Diagram>> = {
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
    },
}
