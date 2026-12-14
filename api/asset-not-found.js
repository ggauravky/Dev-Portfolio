// Vercel serves existing files before applying the asset fallback rewrite.
export default function missingAsset(_req, res) {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('CDN-Cache-Control', 'no-store')
    res.setHeader('Vercel-CDN-Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    return res.status(404).send('Asset not found')
}
