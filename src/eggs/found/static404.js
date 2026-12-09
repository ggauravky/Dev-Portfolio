// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Entry for the static public/404.html (D-164), the page Vercel serves with a
// real 404 status. Built separately by scripts/build-404-egg.mjs (no React) and
// linked into dist/404.html only; the page itself is unchanged.

import { mountFound } from './index.js'
import { registerUnlock } from '../../lib/easterEggs/console.js'

mountFound({ rail: document.querySelector('.rail') })
registerUnlock()
