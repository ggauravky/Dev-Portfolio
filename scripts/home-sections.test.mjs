// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { journeyData } from '../src/data/journeyData.js'
import { projectsData } from '../src/data/projectsData.js'
import { ALSO_IN, findSkill, homeSkillGroups, projectsUsing } from '../src/lib/skillUsage.js'
import { WEEKS, contributions, dayLabel, heatLevel, heatmap } from '../src/lib/heatmap.js'

test('a skill links only to projects that list it as a tool', () => {
    const groups = homeSkillGroups()
    assert.equal(groups.length, 7)
    for (const { skills } of groups) {
        for (const { name, count } of skills) {
            assert.equal(count, projectsUsing(name).length, name)
            assert.equal(findSkill(name), name)
        }
    }
    const names = groups.flatMap(({ skills }) => skills.map(({ name }) => name))
    assert.equal(new Set(names).size, names.length, 'no skill is listed twice')
    assert.equal(findSkill('Rust'), null)
    assert.equal(findSkill(null), null)
    assert.equal(projectsUsing('React.js').length, projectsData.filter((p) => p.techStack.includes('React')).length)
    assert.deepEqual(projectsUsing('Postman'), [])
    // Every alias still names a tool some project lists.
    for (const skill of ['HTML5 & CSS3', 'Express.js', 'REST APIs', 'JWT & OAuth', 'Socket.io', 'LLM Integration', 'Gemini API', 'Whisper', 'Payment Integration', 'SQL', 'Scikit-learn']) assert.ok(projectsUsing(skill).length > 0, skill)
})

test('a project linked to a skill by hand exists, and a host is named in its own text', () => {
    for (const [skill, slugs] of Object.entries(ALSO_IN)) {
        assert.ok(findSkill(skill), skill)
        for (const slug of slugs) {
            const project = projectsData.find((item) => item.slug === slug)
            assert.ok(project, `${skill}: ${slug}`)
            const text = [project.demo, project.description, project.howItWorks, project.limitations].flat().join(' ')
            if (skill === 'Vercel') assert.match(text, /vercel/i, slug)
            if (skill === 'Render') assert.match(text, /onrender\.com|Render\b/, slug)
        }
    }
})

test('Home is the only place for skills: /skills redirects for good', () => {
    const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    const vercel = JSON.parse(read('vercel.json'))
    assert.deepEqual(vercel.redirects.find(({ source }) => source === '/skills'), { source: '/skills', destination: '/#skills', permanent: true })
    assert.ok(!vercel.rewrites.some(({ source }) => source === '/skills'))
    assert.ok(!existsSync(new URL('../src/pages/Skills.tsx', import.meta.url)))
    for (const file of ['index.html', 'public/404.html', 'public/llms.txt', 'public/llms-full.txt', 'public/sitemap.xml', 'lib/chat/corpus-index.json',
        'src/components/layout/Footer.tsx', 'src/data/commandRegistry.js', 'src/lib/pageList.js', 'src/pages/NotFound.tsx']) {
        assert.doesNotMatch(read(file), /["'(]\/skills\b|vercel\.app\/skills\b/, file)
    }
})

test('the graph puts each day in its own weekday row and ends on the last day', () => {
    // 2026-12-23 is a Wednesday.
    const { cells, months } = heatmap(Array.from({ length: 371 }, (_, i) => i % 5), '2026-12-23')
    const last = cells.at(-1)
    assert.deepEqual([last.week, last.row, last.date], [WEEKS - 1, 3, '2026-12-23'])
    assert.deepEqual([cells[0].week, cells[0].row], [0, 0])
    for (const cell of cells) assert.equal(cell.row, new Date(`${cell.date}T00:00:00Z`).getUTCDay())
    assert.equal(new Set(cells.map((c) => `${c.week}-${c.row}`)).size, cells.length)
    for (let i = 1; i < months.length; i++) assert.ok(months[i].week - months[i - 1].week >= 3)
    assert.equal(months.at(-1).label, 'Dec')
})

test('short histories sit at the right edge, and an empty year has no colour', () => {
    assert.deepEqual(heatmap([4], '2026-12-23').cells.map((c) => [c.week, c.row, c.level]), [[WEEKS - 1, 3, 4]])
    assert.ok(heatmap([0, 0, 0], '2026-12-23').cells.every((c) => c.level === 0))
    assert.deepEqual([0, 1, 5, 10, 99].map((n) => heatLevel(n, 10)), [0, 1, 2, 4, 4])
})

test('labels', () => {
    assert.equal(dayLabel('2026-11-04'), 'Nov 4, 2026')
    assert.deepEqual([1, 0, 1999].map(contributions), ['1 contribution', '0 contributions', '1,999 contributions'])
})

test('every journey link on Home opens an entry that exists', () => {
    const read = (file) => readFileSync(new URL(`../src/components/home/${file}`, import.meta.url), 'utf8')
    const ids = new Set(journeyData.map(({ id }) => id))
    const role = read('homeData.ts').match(/LATEST_ROLE = '([^']+)'/)?.[1]
    assert.ok(ids.has(role), `${role} is not in journeyData`)
    assert.match(read('HomeHero.tsx'), /href=\{journeyHref\(ROLE\.id\)\}/)
    assert.match(read('HomeJourney.tsx'), /to=\{journeyHref\(entry\.id\)\}/)
    // The build's own copy of Home, when there is one.
    const built = new URL('../dist/index.html', import.meta.url)
    const links = existsSync(built) ? [...readFileSync(built, 'utf8').matchAll(/href="\/journey#([^"]+)"/g)] : []
    for (const [, id] of links) assert.ok(ids.has(id), id)
})

test('GitHub activity sits between About and Selected work', () => {
    const top = readFileSync(new URL('../src/components/home/HomeTop.tsx', import.meta.url), 'utf8')
    assert.match(top, /<HomeAbout \/>\s*<HomeActivity \/>\s*<SelectedWork \/>\s*<HomeServices \/>/)
})
