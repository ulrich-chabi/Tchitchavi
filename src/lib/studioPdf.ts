// Minimal, zero-dependency, 100% commercial-safe PDF 1.4 exporter embedding real JPEG comic plates.

type JpegPage = {
  bytes: Uint8Array
  width: number
  height: number
}

async function imageUrlToJpegBytes(src: string, maxWidth = 1000): Promise<JpegPage> {
  // Fetch remote URLs as Blob first to avoid browser image-cache CORS taint on signed Supabase URLs
  let loadSrc = src
  let revokeAfter = false
  if (src.startsWith('http://') || src.startsWith('https://')) {
    const resp = await fetch(src, { mode: 'cors' })
    if (!resp.ok) throw new Error('Impossible de télécharger une planche pour l’export PDF.')
    const blob = await resp.blob()
    loadSrc = URL.createObjectURL(blob)
    revokeAfter = true
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Impossible de lire une planche pour l’export PDF.'))
      el.src = loadSrc
    })

    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1
    const width = Math.max(1, Math.round(img.naturalWidth * scale))
    const height = Math.max(1, Math.round(img.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Contexte graphique indisponible.')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88)
    canvas.width = 0
    canvas.height = 0
    const base64 = dataUrl.split(',')[1] ?? ''
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    return { bytes, width, height }
  } finally {
    if (revokeAfter) URL.revokeObjectURL(loadSrc)
  }
}

function encodeAscii(text: string): Uint8Array {
  const out = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i += 1) {
    out[i] = text.charCodeAt(i) & 0xff
  }
  return out
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0)
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.length
  }
  return merged
}

export async function exportPlatesToPdf(filename: string, plateSources: string[]): Promise<void> {
  if (plateSources.length === 0) return

  const pages: JpegPage[] = []
  for (const src of plateSources) {
    pages.push(await imageUrlToJpegBytes(src))
  }

  // PDF object IDs:
  // 1 = Catalog, 2 = Pages, then for each page i (0-based):
  //   pageObjId = 3 + i * 3
  //   imgObjId  = 4 + i * 3
  //   cntObjId  = 5 + i * 3
  const chunks: Uint8Array[] = []
  const offsets: number[] = [0]
  let currentOffset = 0

  const pushChunk = (data: Uint8Array) => {
    chunks.push(data)
    currentOffset += data.length
  }

  const pushObj = (id: number, body: Uint8Array[]) => {
    offsets[id] = currentOffset
    pushChunk(encodeAscii(`${id} 0 obj\n`))
    for (const part of body) pushChunk(part)
    pushChunk(encodeAscii('\nendobj\n'))
  }

  pushChunk(encodeAscii('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n'))

  const pageIds = pages.map((_, i) => 3 + i * 3)
  pushObj(1, [encodeAscii('<< /Type /Catalog /Pages 2 0 R >>')])
  pushObj(2, [
    encodeAscii(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`),
  ])

  const pageWidthPt = 595.28 // Standard A4 width in points

  pages.forEach((page, i) => {
    const pageObjId = 3 + i * 3
    const imgObjId = 4 + i * 3
    const cntObjId = 5 + i * 3
    const pageHeightPt = Math.round(((page.height / Math.max(page.width, 1)) * pageWidthPt) * 100) / 100

    pushObj(pageObjId, [
      encodeAscii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${cntObjId} 0 R >>`,
      ),
    ])

    pushObj(imgObjId, [
      encodeAscii(
        `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`,
      ),
      page.bytes,
      encodeAscii('\nendstream'),
    ])

    const streamStr = `q\n${pageWidthPt} 0 0 ${pageHeightPt} 0 0 cm\n/Im0 Do\nQ`
    const streamBytes = encodeAscii(streamStr)
    pushObj(cntObjId, [
      encodeAscii(`<< /Length ${streamBytes.length} >>\nstream\n`),
      streamBytes,
      encodeAscii('\nendstream'),
    ])
  })

  const xrefOffset = currentOffset
  const totalObjs = 2 + pages.length * 3 + 1
  const xrefLines = [`xref\n0 ${totalObjs}\n0000000000 65535 f \n`]
  for (let id = 1; id < totalObjs; id += 1) {
    xrefLines.push(`${String(offsets[id] ?? 0).padStart(10, '0')} 00000 n \n`)
  }
  xrefLines.push(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`)
  pushChunk(encodeAscii(xrefLines.join('')))

  const pdfBytes = concatBytes(chunks)
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}
