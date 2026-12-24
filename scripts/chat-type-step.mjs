// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Does the small AI step (lib/chat/typeStep.js, D-244) help? Real Groq calls: 20
// small ones, on the free plan. The written answer is turned off, so a question
// the step doesn't settle counts as missed.
//   node --env-file=.env.local scripts/chat-type-step.mjs
import { GROQ_MODEL } from '../lib/chat/config.js'
import { createMemoryStore } from '../lib/chat/store.js'
import { createQuota } from '../lib/chat/quota.js'
import { loadIndex } from '../lib/chat/handler.js'
import { analyse } from '../lib/chat/router.js'
import { resolvePage } from '../lib/chat/pageContext.js'
import { typeStep } from '../lib/chat/typeStep.js'

// Phrasings no rule knows, about InsightAudio. null: the step should leave it alone.
const CASES = [
    ['whose brainchild is this', 'author'], ['whose handiwork am I looking at', 'author'], ['who put this together', 'author'], ['who came up with this', 'author'],
    ['who should get the credit for this one', 'author'], ['any helpers on this one?', 'author'], ['what era is this from', 'date'], ['is this recent work', 'date'],
    ['did this take ages', 'duration'], ['was it a weekend thing', 'duration'], ['was it expensive to make', 'cost'], ['can visitors try it out themselves', 'status'],
    ['has it shipped', 'status'], ['may I borrow bits of it for my homework', 'licence'], ['am I allowed to resell it', 'licence'], ['what powers it underneath', 'stack'],
    ['which languages went into it', 'stack'], ['what is it good at', null], ['what happens after I paste a link', null], ['what tripped him up while making it', null],
]

const env = { typeStep: true, groqKey: process.env.GROQ_API_KEY || '' }
if (!env.groqKey) throw new Error('GROQ_API_KEY is missing')
const index = loadIndex()
const page = resolvePage(index, '/projects/insightaudio')
const quota = createQuota({ store: createMemoryStore(), now: Date.now, log: () => {}, production: false })
let right = 0
let tokens = 0
let asked = 0
const fetchImpl = async (...args) => {
    const response = await fetch(...args)
    if (response.status === 429) throw new Error('Groq: the free limit is used up, try again later')
    tokens += (await response.clone().json()).usage?.total_tokens || 0
    asked += 1
    return response
}
for (const [question, want] of CASES) {
    const route = analyse({ question, turns: [], index, now: Date.now(), page })
    let problem = ''
    const found = await typeStep({ route, question, page, turns: [], index, now: Date.now(), env, fetchImpl, quota, modelGate: async () => true, onSkip: (_, why) => { problem = why }, signal: AbortSignal.timeout(10000) })
    const got = found?.reason.replace('fact by type step: ', '') || null
    if (got === want && !problem) right += 1
    console.log(got === want && !problem ? 'ok ' : 'BAD', question, '|', problem || got || 'left alone')
    if (/free limit/.test(problem)) break
    // The free plan counts requests per minute.
    await new Promise((resolve) => { setTimeout(resolve, 2200) })
}
console.log(`${GROQ_MODEL}: ${right} of ${CASES.length} right, ${asked ? Math.round(tokens / asked) : 0} tokens a question`)
