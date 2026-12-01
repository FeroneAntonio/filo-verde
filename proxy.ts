import { NextResponse, type NextRequest } from "next/server"

/**
 * Content Security Policy con nonce casuale per ogni richiesta: solo gli script firmati dal server possono girare.
 * In sviluppo il CSS arriva con tag <style> senza nonce, quindi il nonce sugli stili vale solo in produzione.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64")
  const dev = process.env.NODE_ENV === "development"
  const maps = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY)
  const mapHosts = maps ? " https://*.googleapis.com https://*.gstatic.com https://*.google.com" : ""
  const mapStyles = maps ? " https://fonts.googleapis.com" : ""
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    dev ? `style-src 'self' 'unsafe-inline'${mapStyles}` : `style-src 'self' 'nonce-${nonce}'${mapStyles}`,
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' data: blob:${mapHosts}${maps ? " https://*.googleusercontent.com" : ""}`,
    `font-src 'self'${maps ? " https://fonts.gstatic.com" : ""}`,
    `connect-src 'self'${mapHosts}${maps ? " data: blob:" : ""}`,
    ...(maps ? ["worker-src blob:"] : []),
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ")
  const headers = new Headers(request.headers)
  headers.set("x-nonce", nonce)
  headers.set("Content-Security-Policy", csp)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set("Content-Security-Policy", csp)
  if (maps) response.headers.set("Referrer-Policy", "origin")
  return response
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|icon.svg|api/).*)", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] }],
}
