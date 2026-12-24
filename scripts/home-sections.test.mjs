// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import assert from 'node:assert/strict'
import test from 'node:test'
import { projectsData } from '../src/data/projectsData.js'
import { homeSkillGroups, projectsUsing } from '../src/lib/skillUsage.js'
import { WEEKS, contributions, dayLabel, heatLevel, heatmap } from '../src/lib/heatmap.js'

test('a skill links only to projects that list it as a tool', () => {
    const groups = homeSkillGroups()
    assert.equal(groups.length, 5)
    for (const { skills } of groups) {
        for (const { projects } of skills) for (const { slug } of projects) assert.ok(projectsData.some((p) => p.slug === slug), slug)
    }
    assert.equal(projectsUsing('React.js').length, projectsData.filter((p) => p.techStack.includes('React')).length)
    assert.deepEqual(projectsUsing('Postman'), [])
    // Every alias still names a tool some project lists.
    for (const skill of ['HTML5 & CSS3', 'Express.js', 'REST APIs', 'Authentication', 'SQL']) assert.ok(projectsUsing(skill).length > 0, skill)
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
