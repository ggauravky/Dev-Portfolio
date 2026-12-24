// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Search dialog: what it can find, how it ranks, and that every entry leads somewhere real.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('..', import.meta.url))
const outfile = path.join(root, 'node_modules/.cache/search-test/search.mjs')
mkdirSync(path.dirname(outfile), { recursive: true })
await build({
    stdin: {
        contents: `
            export * from './src/lib/searchMatch'
            export { CATEGORIES, getAllCommands } from './src/data/commandRegistry'
            export { skillGroups } from './src/data/skillsData'
            export { journeyData } from './src/data/journeyData'
            export { projectsData } from './src/data/projectsData'
            export { servicesData } from './src/data/servicesData'
            export { getPublicBlogs } from './src/data/blogsData'`,
        resolveDir: root,
        loader: 'ts',
    },
    outfile, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
    define: { 'import.meta.env': '{}' },
})
const {
    CATEGORIES, getAllCommands, getPublicBlogs, groupEntries, journeyData, matchedPart, oneTypo, projectsData, searchEntries, servicesData, skillGroups,
} = await import(pathToFileURL(outfile).href)

const all = getAllCommands()
const find = (query) => searchEntries(query, all)
const top = (query) => find(query)[0]?.title

test('every entry is unique, in a known group and goes somewhere', () => {
    assert.equal(new Set(all.map((entry) => entry.id)).size, all.length)
    const urls = all.filter((entry) => entry.category === CATEGORIES.PAGES).map((entry) => entry.url)
    assert.equal(new Set(urls).size, urls.length, 'no page is listed twice')
    const app = readFileSync(path.join(root, 'src/App.jsx'), 'utf8')
    for (const entry of all) {
        assert.ok(Object.values(CATEGORIES).includes(entry.category), entry.id)
        if (entry.type === 'action') assert.ok(entry.actionId, entry.id)
        else if (entry.type === 'external') {
            assert.match(entry.url, /^(https:\/\/|mailto:|tel:|\/)/, entry.id)
            if (entry.url.startsWith('/')) assert.ok(existsSync(path.join(root, 'public', entry.url)), entry.url)
        } else if (entry.url.startsWith('/journey#')) assert.ok(journeyData.some((item) => `/journey#${item.id}` === entry.url), entry.url)
        else if (!/^\/(projects|blog)\/./.test(entry.url)) assert.ok(app.includes(`path="${entry.url.replace(/#.*/, '')}"`), entry.url)
    }
})

test('search lists every skill on Home, plus Docker and AWS (kept by the owner)', () => {
    const listed = all.filter((entry) => entry.category === CATEGORIES.SKILLS).map((entry) => entry.title)
    assert.deepEqual(listed.sort(), [...skillGroups.flatMap(({ skills }) => skills), 'Docker', 'AWS'].sort())
})

test('all projects, services and public articles can be found', () => {
    const urls = new Set(all.map((entry) => entry.url))
    for (const project of projectsData) assert.ok(urls.has(`/projects/${project.slug}`), project.slug)
    for (const post of getPublicBlogs()) assert.ok(urls.has(`/blog/${post.slug}`), post.slug)
    const services = all.filter((entry) => entry.category === CATEGORIES.SERVICES)
    assert.deepEqual(services.map((entry) => [entry.title, entry.url]).sort(), servicesData.map((service) => [service.title, service.path]).sort())
})

test('every title finds itself first', () => {
    for (const entry of all) assert.equal(top(entry.title), entry.title)
})

test('words about hiring put the four services first', () => {
    for (const query of ['price', 'pricing', 'book', 'hire', 'cost', 'Hire me']) {
        const results = find(query)
        assert.ok(results.slice(0, 4).every((entry) => entry.category === CATEGORIES.SERVICES), query)
        assert.equal(groupEntries(results)[0].category, CATEGORIES.SERVICES, query)
    }
})

test('a tool name lists every project that uses it', () => {
    for (const tool of ['MongoDB', 'Python', 'Flask']) {
        const using = projectsData.filter((project) => project.techStack?.includes(tool)).map((project) => project.title)
        const found = new Set(find(tool).map((entry) => entry.title))
        assert.ok(using.length > 0)
        for (const title of using) assert.ok(found.has(title), `${tool}: ${title}`)
    }
})

test('one typo is forgiven, and only when nothing matches exactly', () => {
    for (const [typed, wanted] of [
        ['instx', 'InstaX'], ['insightaudoi', 'InsightAudio'], ['projcts', 'Projects'], ['linkdin', 'LinkedIn'],
        ['pyhton', 'Python'], ['emial', 'Send Email'], ['servces', 'Services'], ['reusme', 'Resume'],
    ]) assert.ok(find(typed).slice(0, 3).some((entry) => entry.title.startsWith(wanted)), `${typed}: ${find(typed).slice(0, 3).map((entry) => entry.title)}`)
    assert.ok(oneTypo('abcd', 'abdc') && oneTypo('abcd', 'abd') && oneTypo('abd', 'abcd') && oneTypo('abcd', 'abxd'))
    assert.ok(!oneTypo('abcd', 'badc') && !oneTypo('abcd', 'ab'))
    assert.deepEqual(find('zzzzqq'), [])
    assert.deepEqual(find('   '), [])
})

test('actions, shorthand and combined words work', () => {
    assert.equal(top('dark mode'), 'Change theme')
    assert.equal(top('login'), 'Sign in')
    assert.equal(top('copy email'), 'Copy email address')
    assert.equal(top('cv'), 'Resume')
    assert.equal(top('js'), 'JavaScript')
    assert.ok(find('react projects').length > 1)
    assert.equal(groupEntries(find('react projects'))[0].category, CATEGORIES.PROJECTS)
    assert.deepEqual(find('ai').filter((entry) => /email/i.test(entry.title)), [], '"ai" is not a match inside "email"')
})

test('special characters are plain text', () => {
    for (const query of ['c++', '(', '[a', '\\', '*', '$&', '<b>']) assert.ok(Array.isArray(find(query)), query)
    assert.equal(matchedPart('InstaX', '('), null)
    assert.deepEqual(matchedPart('InstaX', 'sta'), ['In', 'sta', 'X'])
})
