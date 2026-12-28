export async function inflateRaw(bytes: Uint8Array, limit: number): Promise<Uint8Array | null> {
    const reader = new Blob([bytes as BlobPart])
        .stream()
        .pipeThrough(new DecompressionStream('deflate-raw'))
        .getReader()

    const chunks: Uint8Array[] = []
    let total = 0

    try {
        for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            if (!value) continue

            total += value.length
            if (total > limit) {
                await reader.cancel()
                return null
            }
            chunks.push(value)
        }
    } finally {
        reader.releaseLock()
    }

    const out = new Uint8Array(total)
    let at = 0
    for (const chunk of chunks) {
        out.set(chunk, at)
        at += chunk.length
    }
    return out
}

export async function deflateRaw(bytes: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
    const stream = new Blob([bytes as BlobPart])
        .stream()
        .pipeThrough(new CompressionStream('deflate-raw'))
    return new Uint8Array(await new Response(stream).arrayBuffer())
}
