const maxBodyBytes = 2048

export async function readCatalogRequest(request: Request): Promise<Record<string, unknown> | null> {
  const reader = request.body?.getReader()
  if (!reader) return null
  const buffer = new Uint8Array(maxBodyBytes)
  let length = 0

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (length + value.byteLength > maxBodyBytes) {
        void reader.cancel().catch(() => undefined)
        return null
      }
      buffer.set(value, length)
      length += value.byteLength
    }
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, length)))
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}
