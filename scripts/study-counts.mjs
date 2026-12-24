// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The numbers under "Tested" on /projects/dev-portfolio (D-243): runs the chat
// and payment suites, counts the tests that passed (not their groups, not the
// skipped ones) and the pages the last build checked. Nothing is written when a
// test fails.  npm run build, then npm run study:counts
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { run } from 'node:test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const chatFiles = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).scripts['test:chat'].match(/scripts\/\S+\.test\.mjs/g).map((file) => path.join(root, file))
const backend = path.join(root, 'backend')
const paymentFiles = readdirSync(path.join(backend, 'tests')).filter((name) => /^payment.*\.test\.js$/.test(name)).map((name) => path.join(backend, 'tests', name))

function passed(files, cwd) {
    return new Promise((resolve, reject) => {
        let count = 0
        const failures = []
        const last = new Map()
        // A group is reported right after its own tests, one level up.
        const isGroup = ({ file, nesting }) => {
            const group = last.get(file) === nesting + 1
            last.set(file, nesting)
            return group
        }
        run({ files, cwd, concurrency: 4 })
            .on('test:pass', (data) => {
                const group = isGroup(data)
                if (!group && data.skip === undefined && data.todo === undefined) count += 1
            })
            .on('test:fail', (data) => {
                isGroup(data)
                failures.push(data.name)
            })
            .on('end', () => (failures.length ? reject(new Error(`failed: ${failures.join('; ')}`)) : resolve(count)))
            .resume()
    })
}

const chat = await passed(chatFiles, root)
const payment = await passed(paymentFiles, backend)
const check = spawnSync(process.execPath, [path.join(root, 'scripts', 'seo-check.mjs')], { cwd: root, encoding: 'utf8' })
const pages = Number(check.stdout.match(/(\d+) route documents/)?.[1])
if (check.status !== 0 || !pages || !chat || !payment) throw new Error(`study:counts: nothing written (chat ${chat}, payment ${payment}, pages ${pages}). ${check.stderr}`)

const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
writeFileSync(path.join(root, 'src', 'data', 'studyCounts.json'), `${JSON.stringify({ chat, payment, pages, date }, null, 4)}\n`)
console.log(`study:counts: ${chat} chat tests, ${payment} payment tests, ${pages} pages`)
