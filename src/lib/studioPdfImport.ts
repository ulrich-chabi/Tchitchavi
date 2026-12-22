// Real client-side PDF-to-plates converter powered by pdfjs-dist (Apache 2.0).
// Handles landscape double-page auto-splitting, uniform width normalization,
// corrupted/password PDF errors, blank-page hints, and memory cleanup.

export type ExtractedPdfPlate = {
  id: string
  src: string
  name: string
  width: number
  height: number
  fromDoubleSpread?: boolean
  maybeBlank?: boolean
}

export type PdfExtractSummary = {
  plates: ExtractedPdfPlate[]
  sourcePages: number
  splitSpreads: number
  blankHints: number
  truncatedByLimit: boolean
}

const MAX_PDF_BYTES = 30 * 1024 * 1024 // 30 MB
const MAX_PDF_PAGES = 40
const TARGET_PLATE_WIDTH = 720

function isCanvasMostlyBlank(canvas: HTMLCanvasElement): boolean {
  const sampleW = 24
  const sampleH = 32
  const probe = document.createElement('canvas')
  probe.width = sampleW
  probe.height = sampleH
  const pCtx = probe.getContext('2d', { willReadFrequently: true })
  if (!pCtx) return false
  pCtx.drawImage(canvas, 0, 0, sampleW, sampleH)
  const { data } = pCtx.getImageData(0, 0, sampleW, sampleH)

  let nonUniformPixels = 0
  const baseR = data[0] ?? 255
  const baseG = data[1] ?? 255
  const baseB = data[2] ?? 255

  for (let i = 0; i < data.length; i += 4) {
    const diff =
      Math.abs((data[i] ?? 255) - baseR) +
      Math.abs((data[i + 1] ?? 255) - baseG) +
      Math.abs((data[i + 2] ?? 255) - baseB)
    if (diff > 28) nonUniformPixels += 1
  }

  probe.width = 0
  probe.height = 0
  return nonUniformPixels / (sampleW * sampleH) < 0.025
}

function sliceCanvasToDataUrl(
  source: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxWidth = TARGET_PLATE_WIDTH,
  quality = 0.8,
): { src: string; width: number; height: number; maybeBlank: boolean } {
  const scale = sw > maxWidth ? maxWidth / sw : 1
  const outW = Math.max(1, Math.round(sw * scale))
  const outH = Math.max(1, Math.round(sh * scale))

  const out = document.createElement('canvas')
  out.width = outW
  out.height = outH
  const ctx = out.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Le navigateur ne peut pas convertir cette page PDF.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, outW, outH)
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, outW, outH)

  const maybeBlank = isCanvasMostlyBlank(out)
  const src = out.toDataURL('image/jpeg', quality)
  out.width = 0
  out.height = 0
  return { src, width: outW, height: outH, maybeBlank }
}

export async function extractPdfToPlates(
  file: File,
  options: {
    splitDoubleSpreads?: boolean
    remainingSlots?: number
    onProgress?: (current: number, total: number) => void
  } = {},
): Promise<PdfExtractSummary> {
  const { splitDoubleSpreads = true, remainingSlots = MAX_PDF_PAGES, onProgress } = options

  if (file.size === 0) {
    throw new Error('Ce fichier PDF est vide.')
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('Ce PDF dépasse 30 Mo. Compressez-le ou découpez-le par chapitre avant import.')
  }

  const [{ getDocument, GlobalWorkerOptions }, { default: pdfWorkerUrl }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  GlobalWorkerOptions.workerSrc = pdfWorkerUrl

  const loadingTask = getDocument({ data: await file.arrayBuffer(), enableXfa: false })
  let pdfDoc: Awaited<typeof loadingTask.promise>
  try {
    pdfDoc = await loadingTask.promise
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (/password/i.test(msg)) {
      throw new Error('Ce PDF est protégé par un mot de passe. Retirez la protection avant de l’importer.')
    }
    throw new Error('Impossible d’ouvrir ce PDF (fichier corrompu ou non standard).')
  }

  const totalPages = pdfDoc.numPages
  if (totalPages <= 0) {
    await loadingTask.destroy()
    throw new Error('Ce PDF ne contient aucune page exploitable.')
  }
  if (totalPages > remainingSlots) {
    await loadingTask.destroy()
    throw new Error(
      `Ce PDF contient ${totalPages} pages, ce qui dépasse la limite de ${remainingSlots} planches restantes pour ce chapitre.`,
    )
  }

  const baseName = file.name.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 32) || 'pdf'
  const plates: ExtractedPdfPlate[] = []
  let splitSpreads = 0
  let blankHints = 0
  let truncatedByLimit = false

  try {
    for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
      if (plates.length >= remainingSlots) {
        truncatedByLimit = true
        break
      }
      onProgress?.(pageNum, totalPages)
      const page = await pdfDoc.getPage(pageNum)
      const baseViewport = page.getViewport({ scale: 1 })
      const isDoubleSpread = splitDoubleSpreads && baseViewport.width > baseViewport.height * 1.28
      const desiredWidth = isDoubleSpread ? TARGET_PLATE_WIDTH * 2 : TARGET_PLATE_WIDTH
      const renderScale = Math.min(2.2, Math.max(0.8, desiredWidth / Math.max(baseViewport.width, 1)))
      const viewport = page.getViewport({ scale: renderScale })

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.ceil(viewport.width))
      canvas.height = Math.max(1, Math.ceil(viewport.height))
      const ctx = canvas.getContext('2d', { alpha: false })
      if (!ctx) throw new Error('Contexte graphique indisponible pour lire ce PDF.')

      await page.render({ canvas, canvasContext: ctx, viewport, background: '#ffffff' }).promise

      const pad = String(pageNum).padStart(2, '0')
      const stamp = `${Date.now()}-${pageNum}`

      if (isDoubleSpread) {
        splitSpreads += 1
        const halfW = Math.floor(canvas.width / 2)
        const left = sliceCanvasToDataUrl(canvas, 0, 0, halfW, canvas.height)
        const right = sliceCanvasToDataUrl(canvas, halfW, 0, canvas.width - halfW, canvas.height)
        if (left.maybeBlank) blankHints += 1
        if (right.maybeBlank) blankHints += 1

        if (plates.length < remainingSlots) {
          plates.push({
            id: `pdf-${stamp}-a`,
            src: left.src,
            name: `${baseName}-p${pad}-gauche.jpg`,
            width: left.width,
            height: left.height,
            fromDoubleSpread: true,
            maybeBlank: left.maybeBlank,
          })
        }
        if (plates.length < remainingSlots) {
          plates.push({
            id: `pdf-${stamp}-b`,
            src: right.src,
            name: `${baseName}-p${pad}-droite.jpg`,
            width: right.width,
            height: right.height,
            fromDoubleSpread: true,
            maybeBlank: right.maybeBlank,
          })
        } else {
          truncatedByLimit = true
        }
      } else {
        const single = sliceCanvasToDataUrl(canvas, 0, 0, canvas.width, canvas.height)
        if (single.maybeBlank) blankHints += 1
        plates.push({
          id: `pdf-${stamp}`,
          src: single.src,
          name: `${baseName}-p${pad}.jpg`,
          width: single.width,
          height: single.height,
          maybeBlank: single.maybeBlank,
        })
      }

      canvas.width = 0
      canvas.height = 0
      page.cleanup()
    }
  } finally {
    await loadingTask.destroy()
  }

  return {
    plates,
    sourcePages: totalPages,
    splitSpreads,
    blankHints,
    truncatedByLimit,
  }
}
