import { randomUUID } from 'node:crypto'
import { PostHog } from 'posthog-node'
import { allowed } from '../catalog.js'

const { POSTHOG_HOST, POSTHOG_PROJECT_TOKEN } = process.env
const client = POSTHOG_HOST && POSTHOG_PROJECT_TOKEN
  ? new PostHog(POSTHOG_PROJECT_TOKEN, {
      host: POSTHOG_HOST, disableGeoip: true, flushAt: 250, flushInterval: 0,
      fetchRetryCount: 0, requestTimeout: 3500,
    })
  : null

if (!client && process.env.NODE_ENV !== 'production')
  console.warn('POSTHOG_HOST or POSTHOG_PROJECT_TOKEN missing. Analytics is disabled.')

export function events(payload) {
  if (!Array.isArray(payload) || payload.length !== 2) return
  const [source, rows] = payload
  if (!['web', 'ios', 'test'].includes(source) || !Array.isArray(rows) || !rows.length || rows.length > 96) return
  const result = []
  const seen = new Set()
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 4 || !allowed(...row)) return
    const [group, action, level, action_count] = row
    const key = JSON.stringify([group, action, level])
    if (seen.has(key)) return
    seen.add(key)
    // A fresh ID per counter, never supplied by the player or reused for another row.
    result.push({
      distinctId: randomUUID(), event: 'eat_everything_' + group, disableGeoip: true,
      properties: { action, level, action_count, source, $geoip_disable: true, $process_person_profile: false },
    })
  }
  return result
}

// Bound work per warm instance without storing IP addresses or setting cookies.
let windowStart = Date.now(), remaining = 12000
export default async function counts(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).end()
  if (!/^text\/plain(;|$)/i.test(req.headers['content-type'] || '')) return res.status(415).end()
  if (Number(req.headers['content-length']) > 8192) return res.status(413).end()
  let rows
  try {
    const raw = req.body
    if (typeof raw !== 'string' || raw.length > 8192) return res.status(400).end()
    rows = events(JSON.parse(raw))
  } catch {}
  if (!rows) return res.status(400).end()
  if (!client) return res.status(503).end()
  if (Date.now() - windowStart >= 60000) {
    windowStart = Date.now()
    remaining = 12000
  }
  if (remaining < rows.length) return res.status(429).end()
  remaining -= rows.length
  try {
    for (const row of rows) client.capture(row)
    await client.flush()
    return res.status(204).end()
  } catch {
    return res.status(502).end()
  }
}
