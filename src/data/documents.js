// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Certificates and letters, keyed by their original file (what Download saves).
// `view` is the light copy the popup shows and `thumb` the small picture; files
// in images/journey have generated copies, so they only need a label.

import { variantWidths } from '../lib/imageVariants.js'

const ABOUT = '/images/about/'
const JOURNEY = '/images/journey/'
const COPIES = '/images/documents/'

export const DOCUMENTS = {
    [`${ABOUT}ashok_offer_letter.png`]: { label: 'Offer letter', title: 'Offer letter, Ashoksoft Technologies', view: `${ABOUT}ashok_offer_letter.webp`, thumb: `${COPIES}ashoksoft-offer-letter-thumb.webp`, size: [445, 627] },
    [`${ABOUT}ashok_completion_cert.png`]: { label: 'Completion certificate', title: 'Completion certificate, Ashoksoft Technologies', view: `${ABOUT}ashok_completion_cert.webp`, thumb: `${COPIES}ashoksoft-certificate-thumb.webp`, size: [1200, 843] },
    [`${ABOUT}mandi_cert.png`]: { label: 'Admission certificate', view: `${ABOUT}mandi_cert.webp`, size: [377, 501] },
    // The original was scanned sideways; its copies are upright.
    [`${JOURNEY}samarthcert.jpeg`]: { label: 'Completion certificate', view: `${COPIES}samarth-certificate.webp`, thumb: `${COPIES}samarth-certificate-thumb.webp`, size: [1280, 868] },
    [`${JOURNEY}lorsamarth.png`]: { label: 'Recommendation letter' },
    [`${JOURNEY}samarthoffer.png`]: { label: 'Acceptance letter' },
    [`${JOURNEY}iitmandiAI.jpg`]: { label: 'Admission certificate' },
    [`${JOURNEY}cert-data-sc.png`]: { label: 'Course certificate' },
    [`${JOURNEY}cwhpython.png`]: { label: 'Course certificate' },
    [`${JOURNEY}cwhmern.png`]: { label: 'Course certificate' },
    [`${JOURNEY}MERNStackInternship.png`]: { label: 'Internship certificate' },
    [`${JOURNEY}certand.png`]: { label: 'Participation certificate' },
    [`${JOURNEY}Kalpathon2025.png`]: { label: 'Participation certificate' },
    [`${JOURNEY}launchpad2026.png`]: { label: 'Participation certificate' },
    [`${JOURNEY}iitmassai-h.jpg`]: { label: 'Participation certificate' },
    [`${JOURNEY}techx1.jpg`]: { label: 'Participation certificate' },
    [`${JOURNEY}lenhack8.JPG`]: { label: 'Participation certificate' },
}

const variant = (src, width) => src.replace(/\.(png|jpe?g)$/i, `-${width}.webp`)

/** { label?, title?, view, thumb, size? } for a picture: a listed document, or any other Journey photo. */
export function documentOf(src) {
    const known = DOCUMENTS[src] ?? {}
    return {
        ...known,
        view: known.view ?? variant(src, Math.max(...variantWidths(src))),
        thumb: known.thumb ?? variant(src, 480),
    }
}
