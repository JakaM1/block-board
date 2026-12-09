import { setDefaultResultOrder } from 'node:dns'
import { CookieJar } from 'tough-cookie'

export function createApi(env) {
  const email = env.BLOCKBOARD_MCP_EMAIL?.trim().toLowerCase()
  const password = env.BLOCKBOARD_MCP_PASSWORD
  if (!email || !password) throw new Error('Nastavi BLOCKBOARD_MCP_EMAIL in BLOCKBOARD_MCP_PASSWORD.')

  const base = new URL(env.BLOCKBOARD_API_URL || 'http://localhost:8000')
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
  if ((base.protocol !== 'https:' && !(base.protocol === 'http:' && loopback)) ||
      base.username || base.password || base.pathname !== '/' || base.search || base.hash) {
    throw new Error('BLOCKBOARD_API_URL mora biti izvor HTTPS ali lokalni HTTP brez poti in poverilnic.')
  }
  const origin = new URL(env.BLOCKBOARD_APP_ORIGIN || (loopback ? `http://${base.hostname}:5173` : base.origin)).origin
  // Docker Desktop lahko lokalni API izpostavi prek počasneje odzivnega posrednika IPv6.
  if (base.hostname === 'localhost') setDefaultResultOrder('ipv4first')

  let cookies = new CookieJar()
  let signedIn = false
  let pending = Promise.resolve()

  async function send(path, method = 'GET', body) {
    const url = new URL(path, base)
    const headers = {
      Accept: 'application/json',
      Origin: origin,
      'X-Requested-With': 'XMLHttpRequest',
      Cookie: await cookies.getCookieString(url.href),
    }
    if (method === 'POST') {
      const xsrf = (await cookies.getCookies(url.href)).find((cookie) => cookie.key === 'XSRF-TOKEN')
      if (!xsrf) throw new Error('BlockBoard ni vrnil žetona CSRF.')
      headers['X-XSRF-TOKEN'] = decodeURIComponent(xsrf.value)
      if (body !== undefined) headers['Content-Type'] = 'application/json'
    }

    let response
    try {
      response = await fetch(url, {
        method, headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(20_000),
      })
    } catch (error) {
      throw new Error(`Povezava z API-jem BlockBoard ni uspela (${error.cause?.code ?? error.name}).`)
    }
    for (const cookie of response.headers.getSetCookie()) await cookies.setCookie(cookie, url.href)
    return response
  }

  async function requireSuccess(response, action) {
    if (response.ok) return
    await response.body?.cancel()
    throw new Error(`${action} ni uspelo (HTTP ${response.status}).`)
  }

  async function login() {
    cookies = new CookieJar()
    await requireSuccess(await send('/sanctum/csrf-cookie'), 'Pridobivanje žetona CSRF')
    const response = await send('/login', 'POST', { email, password })
    await requireSuccess(response, 'Prijava računa MCP')
    await response.body?.cancel()
    signedIn = true
  }

  async function request(path, method) {
    if (!signedIn) await login()
    let response = await send(path, method)
    if (response.status === 401 || response.status === 419) {
      signedIn = false
      await response.body?.cancel()
      await login()
      response = await send(path, method)
      if (response.status === 401 || response.status === 419) signedIn = false
    }
    await requireSuccess(response, 'Klic API-ja BlockBoard')
    const result = await response.json()
    if (result?.data === undefined) throw new Error('API BlockBoard ni vrnil pričakovanih podatkov.')
    return result.data
  }

  return (path, method) => {
    // Zaporedne zahteve ohranijo skladne piškotke tudi med obnovitvijo seje.
    const result = pending.then(() => request(path, method))
    pending = result.catch(() => {})
    return result
  }
}
