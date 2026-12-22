// Every request that needs the session cookie goes through the site's own
// domain, which forwards it to the API (D-194): api/backend.js on Vercel, the
// Vite proxy in development. Direct calls to the API would arrive signed out.
export const API_BASE = '/backend'
