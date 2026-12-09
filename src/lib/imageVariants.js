// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The responsive variants an image has (D-159). Every source in the variant
// folders has AVIF and WebP files at 480, and at 768 and 1200 while it is
// wider than the tier below; imageTiers.json lists only the sources that stop
// early (scripts/generate-image-variants.js writes it). The 480 tier always
// exists, so previews can rely on it.

import TIERS from './imageTiers.json' with { type: 'json' }

export const VARIANT_WIDTHS = [480, 768, 1200]

/** The variant widths of `src` among `wanted` (default: all three). */
export function variantWidths(src, wanted = VARIANT_WIDTHS) {
    const own = TIERS[src]
    return own ? wanted.filter((width) => own.includes(width)) : wanted
}

/** "base-480.webp 480w, base-768.webp 768w" for the widths `src` has, or ''. */
export function variantSrcSet(src, format, wanted = VARIANT_WIDTHS) {
    const match = typeof src === 'string' && src.startsWith('/') ? src.match(/^(.*)\.(png|jpe?g)$/i) : null
    if (!match) return ''
    return variantWidths(src, wanted).map((width) => `${match[1]}-${width}.${format} ${width}w`).join(', ')
}
