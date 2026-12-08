// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Minimal headless-Chrome driver for the Medium export tools (local only, never
// imported by src/). Same approach as scripts/seo-rendered.mjs: launch the local
// Chrome with --remote-debugging-port=0 and speak the DevTools protocol over
// Node's built-in WebSocket, so no browser-automation dependency is needed.
// Chrome: CHROME_PATH, else the usual install paths.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function findChrome() {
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
    if (!found) throw new Error('medium-export: no Chrome found; set CHROME_PATH')
    return found
}

async function waitFor(fn, ms, what) {
    const end = Date.now() + ms
    while (Date.now() < end) {
        try { const v = await fn(); if (v) return v } catch { /* retry */ }
        await sleep(150)
    }
    throw new Error(`medium-export: timed out waiting for ${what}`)
}

/**
 * Starts headless Chrome and returns { page, close }. `page.send(method, params)`
 * sends one protocol command to the first page target; `page.on(event, fn)`
 * listens for an event.
 */
export async function launchChrome() {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'medium-export-chrome-'))
    const chrome = spawn(findChrome(), [
        '--headless=new',
        '--remote-debugging-port=0',
        `--user-data-dir=${profile}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--allow-file-access-from-files',
        '--hide-scrollbars',
        '--force-color-profile=srgb',
        'about:blank',
    ], { stdio: 'ignore' })

    const portFile = path.join(profile, 'DevToolsActivePort')
    const port = await waitFor(() => fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').split('\n')[0].trim(), 20000, 'Chrome to start')
    const debug = `http://localhost:${port}`
    const targets = await waitFor(async () => {
        const list = await (await fetch(`${debug}/json/list`)).json()
        return list.some((t) => t.type === 'page') ? list : null
    }, 20000, 'a page target')
    const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })

    let nextId = 1
    const pending = new Map()
    const listeners = new Map()
    ws.onmessage = (event) => {
        const msg = JSON.parse(event.data)
        if (msg.id && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id)
            pending.delete(msg.id)
            if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`))
            else resolve(msg.result)
        } else if (msg.method && listeners.has(msg.method)) {
            for (const fn of listeners.get(msg.method)) fn(msg.params)
        }
    }

    const page = {
        send(method, params = {}) {
            const id = nextId++
            ws.send(JSON.stringify({ id, method, params }))
            return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
        },
        on(method, fn) {
            if (!listeners.has(method)) listeners.set(method, new Set())
            listeners.get(method).add(fn)
            return () => listeners.get(method).delete(fn)
        },
        /** Navigates and resolves once the load event fires. */
        async goto(url) {
            const loaded = new Promise((resolve) => { const off = page.on('Page.loadEventFired', () => { off(); resolve() }) })
            await page.send('Page.navigate', { url })
            await Promise.race([loaded, sleep(20000).then(() => { throw new Error(`medium-export: load timed out: ${url}`) })])
        },
        async evaluate(expression) {
            const { result, exceptionDetails } = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
            if (exceptionDetails) throw new Error(`medium-export: page script failed: ${exceptionDetails.exception?.description || exceptionDetails.text}`)
            return result.value
        },
    }
    await page.send('Page.enable')
    await page.send('Runtime.enable')

    const close = async () => {
        try {
            const { webSocketDebuggerUrl } = await (await fetch(`${debug}/json/version`)).json()
            const bws = new WebSocket(webSocketDebuggerUrl)
            await new Promise((resolve, reject) => { bws.onopen = resolve; bws.onerror = reject })
            bws.send(JSON.stringify({ id: 1, method: 'Browser.close' }))
            await sleep(400)
        } catch { /* already gone */ }
        try { ws.close() } catch { /* ignore */ }
        if (chrome.exitCode === null) chrome.kill()
        await sleep(300)
        try { fs.rmSync(profile, { recursive: true, force: true }) } catch { /* Chrome may still hold a file on Windows */ }
    }
    return { page, close }
}

/**
 * Screenshots the top-left `width` x `height` CSS pixels of the current page at
 * `scale` device pixels per CSS pixel and returns a PNG buffer.
 */
export async function capture(page, { width, height, scale }) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false })
    const { data } = await page.send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: 0, width, height, scale: 1 },
        captureBeyondViewport: true,
    })
    return Buffer.from(data, 'base64')
}
