// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Display formats for numbers in the site data (unslop audit V-1, D-119).
// Display only: the backend sets every charged amount (servicePricing.json),
// and the data strings stay as written.

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

/** 1499 → "1,499". */
export const formatAmount = (amount) => inr.format(amount)

/** Number ranges in running text use an en dash: "3-5 days" → "3–5 days". */
export const displayRanges = (text) => (text ? text.replace(/(\d)\s*-\s*(\d)/g, '$1–$2') : text)
