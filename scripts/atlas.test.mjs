import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { ATLAS_PICKS, getAtlas, noteImage } from '../src/lib/atlas.js'
import { projectsData } from '../src/data/projectsData.js'
import { getPublishedBlogs } from '../src/data/blogsData.js'

const slugs = new Set(projectsData.map((p) => p.slug))
const atlas = getAtlas()

test('every curated pick resolves to a real project in its own category', () => {
  for (const [id, picks] of Object.entries(ATLAS_PICKS)) {
    const category = id === 'ai' ? 'AI/ML' : 'Full Stack'
    for (const slug of picks) {
      assert.ok(slugs.has(slug), `${slug} exists`)
      assert.ok(projectsData.find((p) => p.slug === slug).categories.includes(category), `${slug} is ${category}`)
    }
  }
})

test('three collections, in order, each with 1-3 items', () => {
  assert.deepEqual(atlas.collections.map((c) => c.id), ['ai', 'full', 'notes'])
  for (const c of atlas.collections) assert.ok(c.items.length >= 1 && c.items.length <= 3, c.id)
})

test('routes point at real detail pages', () => {
  const published = new Set(getPublishedBlogs().map((b) => b.slug))
  for (const item of atlas.collections.flatMap((c) => c.items).concat(atlas.bridges)) {
    if (item.kind === 'project') {
      assert.equal(item.href, `/projects/${item.slug}`)
      assert.ok(slugs.has(item.slug))
    } else {
      assert.equal(item.href, `/blog/${item.slug}`)
      assert.ok(published.has(item.slug), `${item.slug} is published`)
    }
    assert.ok(item.title && item.summary, `${item.slug} has title and summary`)
  }
})

test('bridges are only projects that list both AI/ML and Full Stack', () => {
  assert.ok(atlas.bridges.length >= 1)
  for (const b of atlas.bridges) {
    const p = projectsData.find((x) => x.slug === b.slug)
    assert.ok(p.categories.includes('AI/ML') && p.categories.includes('Full Stack'), b.slug)
  }
})

test('atlas.js holds no copied project copy', () => {
  const src = fs.readFileSync(new URL('../src/lib/atlas.js', import.meta.url), 'utf8')
  for (const p of projectsData) {
    assert.ok(!src.includes(p.description.slice(0, 40)), `${p.slug} description not duplicated`)
  }
})

test('InstaX leads the full-stack collection (owner, D-180)', () => {
  const full = atlas.collections.find((c) => c.id === 'full')
  assert.equal(full.items[0].slug, 'instax')
})

test('every item has a real image file or none (no placeholder requests)', () => {
  const items = [...atlas.collections.flatMap((c) => c.items), ...atlas.bridges]
  for (const item of items) {
    if (!item.image) continue
    assert.ok(fs.existsSync(new URL(`../public${item.image}`, import.meta.url)), `${item.key}: ${item.image} exists`)
  }
})

test('every item with an image has its small atlas thumbnail (D-181)', () => {
  const items = [...atlas.collections.flatMap((c) => c.items), ...atlas.bridges]
  for (const item of items) {
    if (!item.image) { assert.equal(item.thumb, undefined, `${item.key}: no thumb without an image`); continue }
    assert.match(item.thumb, /^\/images\/atlas\/[a-z0-9-]+\.webp$/i, `${item.key}: thumb path`)
    assert.ok(fs.existsSync(new URL(`../public${item.thumb}`, import.meta.url)), `${item.key}: ${item.thumb} exists (run node scripts/atlas-thumbs.mjs)`)
  }
})

test('noteImage: small variants for JPEG covers, others as they are, junk dropped', () => {
  assert.equal(noteImage('/images/blogs/irctc-tatkal/cover.jpg'), '/images/blogs/irctc-tatkal/cover-480.webp')
  assert.equal(noteImage('/images/blogs/mcp/cover.png'), '/images/blogs/mcp/cover.png')
  assert.equal(noteImage('https://example.com/x.png'), null)
  assert.equal(noteImage(undefined), null)
})
