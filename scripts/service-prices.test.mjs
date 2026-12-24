// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { projectsData } from '../src/data/projectsData.js'
import { PRICE_RULE, REFUND_RULE, servicesData } from '../src/data/servicesData.js'
import { REFUND_POLICY } from '../src/data/bookingHelp.js'
import { SUPPORT_NOTE, servicesHead } from '../src/lib/pageHeads.js'
import { priceProblems } from './service-prices.mjs'

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const pricing = JSON.parse(read('backend/data/servicePricing.json'))

test('every shown price is the one checkout charges', () => {
    assert.deepEqual(priceProblems(servicesData, pricing, projectsData), [])
    assert.deepEqual(servicesData.map((s) => s.amount), [1499, 1499, 3499, 499])
})

test('a price that drifts is caught', () => {
    const change = (fields) => [{ ...servicesData[0], ...fields }, ...servicesData.slice(1)]
    for (const fields of [{ amount: 1999 }, { priceLabel: 'Starting at ₹1,999' }, { checkoutLabel: '₹1' }, { exampleSlug: 'none' }]) {
        assert.equal(priceProblems(change(fields), pricing, projectsData).length, 1, JSON.stringify(fields))
    }
    assert.equal(priceProblems(servicesData.slice(1), pricing, projectsData).length, 1)
    assert.equal(priceProblems(servicesData, pricing.map((p) => ({ ...p, enabled: true })), projectsData).length, 4)
})

test('the refund and price rules are the same everywhere', () => {
    for (const service of servicesData) {
        const refund = service.pricingFaq.find((item) => item.question === 'Refund or reschedule?')
        assert.ok(refund.answer.endsWith(REFUND_RULE), service.slug)
        assert.doesNotMatch(JSON.stringify(service), /INR \d+ - |badge/)
    }
    // The Refund page shows REFUND_POLICY (src/data/bookingHelp.js), which carries the rule.
    assert.match(read('src/pages/Refund.tsx'), /REFUND_POLICY\.eligible/)
    assert.ok(REFUND_POLICY.eligible.includes(REFUND_RULE))
    // The owner's own conditions: change them only with the owner's approval (D-208).
    for (const kept of [/Partial refund may be considered/, /Missed sessions without prior notice/, /missing information from the client side/, /within 3 days of payment/, /If I do not deliver, you can ask at any time/]) assert.match(read('src/data/bookingHelp.js'), kept)
    assert.match(REFUND_RULE, /if I do not deliver, with no time limit/)
    for (const page of ['src/pages/Services.jsx', 'src/pages/ServiceDetail.jsx', 'src/components/home/HomeServices.tsx']) assert.match(read(page), /PRICE_RULE/)
    assert.ok(PRICE_RULE.length > 0)
})

test('the Services header agrees with the price list', () => {
    const cheapest = Math.min(...pricing.filter((p) => p.enabled).map((p) => p.amount))
    const { rail, lede } = servicesHead(servicesData, PRICE_RULE)
    assert.equal(rail[1], `starting at ₹${cheapest.toLocaleString('en-IN')}`)
    assert.ok(servicesData.some((s) => s.priceLabel.toLowerCase() === rail[1]))
    assert.ok(lede.includes('starting price') && lede.includes(PRICE_RULE))
    assert.doesNotMatch(lede, /fixed/)
    assert.match(SUPPORT_NOTE, /optional and is not payment for a service/)
})

test('duplicate addresses redirect permanently, and nothing serves them any more (D-209)', () => {
    const { redirects, rewrites } = JSON.parse(read('vercel.json'))
    const wanted = [...servicesData.map((s) => [`/services/${s.slug}`, s.path]), ['/my-supports', '/my-activity']]
    for (const [source, destination] of wanted) {
        assert.deepEqual(redirects.find((r) => r.source === source), { source, destination, permanent: true })
    }
    for (const gone of ['/services/:slug', '/my-supports', '/admin']) assert.ok(!rewrites.some((r) => r.source === gone), gone)
})
