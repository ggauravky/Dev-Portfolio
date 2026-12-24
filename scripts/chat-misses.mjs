// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// `npm run chat:misses [-- --days 30]`: questions the assistant couldn't answer
// (D-244), most asked first. Read-only and local: it uses CHAT_MONGODB_URI from
// .env.local, and there is no page or endpoint for it.
import { MongoClient } from 'mongodb'
import { DB_NAME } from '../lib/chat/config.js'

const uri = process.env.CHAT_MONGODB_URI
if (!uri) {
    console.error('Set CHAT_MONGODB_URI in .env.local first.')
    process.exit(1)
}
const at = process.argv.indexOf('--days')
const days = Math.min(180, Math.max(1, Number(process.argv[at + 1]) || 30))
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 })
try {
    await client.connect()
    const rows = await client.db(DB_NAME).collection('chat_misses').aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - days * 86400000) } } },
        { $group: { _id: { question: { $toLower: '$question' }, page: '$page', type: '$type' }, times: { $sum: 1 }, last: { $max: '$createdAt' } } },
        { $sort: { times: -1, last: -1 } },
        { $limit: 200 },
    ]).toArray()
    console.log(`${rows.length} different unanswered questions in the last ${days} days`)
    for (const { _id, times, last } of rows) console.log(`${String(times).padStart(3)}x  ${last.toISOString().slice(0, 10)}  ${_id.type.padEnd(12)}  ${(_id.page || 'no page').padEnd(34)}  ${_id.question}`)
} finally {
    await client.close()
}
