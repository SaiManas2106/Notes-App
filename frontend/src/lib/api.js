// Adjust base when not behind Nginx gateway (dev only).
// In Kubernetes, the web server hosts the SPA and proxies /api/*.
const API_BASE = ''

export async function api(path, { method='GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  })
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}))
    throw new Error(msg.error || `HTTP ${res.status}`)
  }
  return res.json().catch(() => ({}))
}
