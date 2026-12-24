// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// Part of the build: the price a page shows must be the price checkout charges
// (D-208). Compares src/data/servicesData.js with backend/data/servicePricing.json.
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { servicesData } from '../src/data/servicesData.js'
import { projectsData } from '../src/data/projectsData.js'

export function priceProblems(services, pricing, projects) {
    const problems = []
    const charged = new Map(pricing.filter((p) => p.enabled).map((p) => [p.slug, p]))
    for (const service of services) {
        const server = charged.get(service.slug)
        if (!server) { problems.push(`${service.slug}: checkout does not sell it`); continue }
        const shown = `₹${new Intl.NumberFormat('en-IN').format(server.amount)}`
        if (service.amount !== server.amount) problems.push(`${service.slug}: amount is ${service.amount}, checkout charges ${server.amount}`)
        if (service.priceLabel !== `Starting at ${shown}`) problems.push(`${service.slug}: shows "${service.priceLabel}", not "Starting at ${shown}"`)
        if (service.checkoutLabel !== shown) problems.push(`${service.slug}: the pay button says "${service.checkoutLabel}", not "${shown}"`)
        if (!projects.some((p) => p.slug === service.exampleSlug)) problems.push(`${service.slug}: no example project "${service.exampleSlug}"`)
        charged.delete(service.slug)
    }
    for (const slug of charged.keys()) problems.push(`${slug}: checkout sells it, but no page shows it`)
    return problems
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    const pricing = JSON.parse(fs.readFileSync('backend/data/servicePricing.json', 'utf8'))
    const problems = priceProblems(servicesData, pricing, projectsData)
    if (problems.length) {
        console.error(`service-prices:\n  ${problems.join('\n  ')}`)
        process.exit(1)
    }
    console.log(`service-prices: ${servicesData.length} services match checkout`)
}
