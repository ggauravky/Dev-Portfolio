// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Browsers inside other apps say they support passkeys, but the prompt fails or
// saves to nowhere. There the button is hidden and Google stays (D-256).

const IN_APP = /\bFB(?:AN|AV|_IAB)|Instagram|\bLine\/|LinkedInApp|Snapchat|Twitter|TikTok|musical_ly|Bytedance|MicroMessenger|WhatsApp|GSA\/|; wv\)/i

export function isUnsupportedBrowser({ userAgent = navigator.userAgent, secure = window.isSecureContext, hasApi = 'PublicKeyCredential' in window } = {}) {
    if (!secure || !hasApi || IN_APP.test(userAgent)) return true
    // An iPhone or iPad web view leaves out the word Safari.
    return /iPhone|iPad|iPod/.test(userAgent) && !/Safari\//.test(userAgent)
}

const BROWSERS = [[/Edg/, 'Edge'], [/OPR\/|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]
const DEVICES = [[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac'], [/CrOS/, 'ChromeOS'], [/Linux/, 'Linux']]

/** A first name for a new passkey, which the person can change. */
export function suggestPasskeyName(userAgent = navigator.userAgent) {
    const find = (list) => list.find(([pattern]) => pattern.test(userAgent))?.[1]
    const browser = find(BROWSERS)
    const device = find(DEVICES)
    return browser && device ? `${browser} on ${device}` : 'My passkey'
}
