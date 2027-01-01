// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Local headless Chrome over the DevTools protocol, with Node's built-in
// WebSocket (no extra dependency). Shared by the build-time checks and tools
// that need a real browser: scripts/seo-rendered.mjs and scripts/og-cards.mjs.
// Chrome: CHROME_PATH, else the usual install paths.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function findChrome(tool = 'chrome') {
    const candidates = [
        process.env.CHROME_PATH,
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
    ].filter(Boolean)
    const found = candidates.find((c) => fs.existsSync(c))
    if (!found) throw new Error(`${tool}: no Chrome found; set CHROME_PATH`)
    return found
}

export async function waitFor(fn, ms, what, tool = 'chrome') {
    const end = Date.now() + ms
    while (Date.now() < end) {
        try { const v = await fn(); if (v) return v } catch { /* retry */ }
        await sleep(200)
    }
    throw new Error(`${tool}: timed out waiting for ${what}`)
}

/** Minimal DevTools-protocol client over one page target. */
async function openPage(debug) {
    const targets = await waitFor(async () => (await fetch(`${debug}/json/list`)).json(), 20000, 'Chrome')
    const page = targets.find((t) => t.type === 'page')
    const ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
    let id = 0
    const pending = new Map()
    const listeners = new Set()
    ws.onmessage = ({ data }) => {
        const msg = JSON.parse(data)
        if (msg.id && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id)
            pending.delete(msg.id)
            msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
        } else if (msg.method) listeners.forEach((l) => l(msg))
    }
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const n = ++id
        pending.set(n, { resolve, reject })
        ws.send(JSON.stringify({ id: n, method, params }))
    })
    const once = (method, ms) => new Promise((resolve, reject) => {
        const timer = setTimeout(() => { listeners.delete(l); reject(new Error(`timed out waiting for ${method}`)) }, ms)
        const l = (msg) => { if (msg.method === method) { clearTimeout(timer); listeners.delete(l); resolve(msg.params) } }
        listeners.add(l)
    })
    await send('Page.enable')
    await send('Runtime.enable')
    const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value
    const on = (method, listener) => listeners.add((msg) => { if (msg.method === method) listener(msg.params) })
    return { send, once, on, evaluate, close: () => ws.close() }
}

/**
 * Starts headless Chrome on a throwaway profile and opens its page.
 * Returns { page, close }; always call close().
 */
export async function launchChrome({ tool = 'chrome', windowSize = '1280,900', args = [] } = {}) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), `${tool}-`))
    const chrome = spawn(findChrome(tool), [
        '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
        '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${windowSize}`, ...args, 'about:blank',
    ], { stdio: 'ignore' })
    // Chrome picks a free DevTools port (--remote-debugging-port=0) and writes it
    // to <profile>/DevToolsActivePort. It may listen on ::1 only, so use the name.
    let debug = ''
    let page
    const close = async () => {
        page?.close()
        if (debug) {
            // Ask Chrome to quit over the protocol (kill() leaves child processes on Windows).
            try {
                const { webSocketDebuggerUrl } = await (await fetch(`${debug}/json/version`)).json()
                const ws = new WebSocket(webSocketDebuggerUrl)
                await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
                ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }))
                await sleep(500)
            } catch { /* already gone */ }
        }
        chrome.kill()
        // Windows keeps Chrome's profile locked for a moment after exit.
        for (let i = 0; i < 10; i += 1) {
            await sleep(300)
            try { fs.rmSync(profile, { recursive: true, force: true }); break } catch { /* still locked */ }
        }
    }
    try {
        const portFile = path.join(profile, 'DevToolsActivePort')
        const port = await waitFor(() => fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').split(/\s+/)[0], 20000, 'Chrome to start', tool)
        debug = `http://localhost:${port}`
        page = await openPage(debug)
    } catch (error) {
        await close()
        throw error
    }
    return { page, close }
}
