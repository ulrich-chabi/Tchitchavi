const localDevelopmentOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

function getAllowedOrigins() {
  const configured = Deno.env.get('CORS_ALLOWED_ORIGINS')
  if (!configured?.trim()) return localDevelopmentOrigins

  const origins = configured.split(',').map((value) => value.trim())
  const allowed = new Set<string>()
  for (const origin of origins) {
    try {
      const parsed = new URL(origin)
      const isLocalHttp = parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname)
      if (parsed.origin !== origin || (parsed.protocol !== 'https:' && !isLocalHttp)) return new Set<string>()
      allowed.add(origin)
    } catch {
      return new Set<string>()
    }
  }
  return allowed
}

function corsHeaders(origin: string) {
  return new Headers({
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
  })
}

export function withCors(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    const origin = request.headers.get('Origin')
    const allowedOrigins = getAllowedOrigins()
    if (origin && !allowedOrigins.has(origin)) {
      return new Response(JSON.stringify({ error: 'Origine non autorisée.' }), {
        status: 403,
        headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json', 'Vary': 'Origin' },
      })
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: origin ? corsHeaders(origin) : { 'Cache-Control': 'no-store' },
      })
    }

    const response = await handler(request)
    const headers = new Headers(response.headers)
    headers.delete('Access-Control-Allow-Origin')
    headers.delete('Access-Control-Allow-Credentials')
    if (origin) {
      const cors = corsHeaders(origin)
      for (const [name, value] of cors) headers.set(name, value)
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
}
