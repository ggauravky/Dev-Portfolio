// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// `npm run licences:sync`: what each of my public repositories' LICENSE file
// says, as GitHub reads it, for the assistant (D-244). Public data, no key.
import { writeFileSync } from 'node:fs'

const repos = {}
for (let page = 1; page <= 5; page += 1) {
    const response = await fetch(`https://api.github.com/users/ggauravky/repos?per_page=100&page=${page}`)
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
    const list = await response.json()
    for (const { name, license } of list) {
        repos[name.toLowerCase()] = !license ? 'none' : license.spdx_id && license.spdx_id !== 'NOASSERTION' ? license.spdx_id : ''
    }
    if (list.length < 100) break
}
const sorted = Object.fromEntries(Object.entries(repos).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(new URL('../lib/chat/licences.json', import.meta.url), `${JSON.stringify({ checked: new Date().toISOString().slice(0, 10), repos: sorted }, null, 4)}\n`)
console.log(`${Object.keys(sorted).length} repositories, ${Object.values(sorted).filter((l) => l && l !== 'none').length} with a licence.`)
