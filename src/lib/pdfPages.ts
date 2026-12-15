const MAX_PAGES = 80
const MAX_PDF_BYTES = 50 * 1024 * 1024
const MAX_TOTAL_PAGE_BYTES = 80 * 1024 * 1024
type Language = 'fr' | 'en'

function canvasToFile(canvas: HTMLCanvasElement, name: string, language: Language): Promise<File> {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (!blob) { reject(new Error(language === 'en' ? 'A PDF page could not be converted to an image.' : 'Une page PDF n’a pas pu être convertie en image.')); return }
    resolve(new File([blob], name, { type: blob.type || 'image/webp', lastModified: Date.now() }))
  }, 'image/webp', 0.82))
}

async function convertPdf(file: File, remainingPages: number, language: Language): Promise<File[]> {
  if (file.size > MAX_PDF_BYTES) throw new Error(language === 'en' ? 'Each PDF must be no larger than 50 MB.' : 'Chaque PDF doit peser 50 Mo maximum.')
  const [{ getDocument, GlobalWorkerOptions }, { default: pdfWorkerUrl }] = await Promise.all([
    import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  const loading = getDocument({ data: await file.arrayBuffer(), enableXfa: false })
  const document = await loading.promise
  if (document.numPages > remainingPages) {
    await loading.destroy()
    throw new Error(language === 'en' ? `A chapter can contain up to ${MAX_PAGES} pages in total.` : `Un chapitre peut contenir jusqu’à ${MAX_PAGES} pages au total.`)
  }
  const output: File[] = []
  const base = file.name.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 48) || 'document'
  try {
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number)
      const initial = page.getViewport({ scale: 1 })
      const scale = Math.min(1.65, 1600 / initial.width, 2400 / initial.height)
      const viewport = page.getViewport({ scale })
      const canvas = window.document.createElement('canvas')
      canvas.width = Math.max(1, Math.ceil(viewport.width)); canvas.height = Math.max(1, Math.ceil(viewport.height))
      const context = canvas.getContext('2d', { alpha: false })
      if (!context) throw new Error(language === 'en' ? 'This browser cannot prepare pages from this PDF.' : 'Le navigateur ne peut pas préparer les pages de ce PDF.')
      await page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' }).promise
      const image = await canvasToFile(canvas, `${base}-page-${String(number).padStart(3, '0')}.webp`, language)
      canvas.width = 0; canvas.height = 0; page.cleanup()
      output.push(image)
      if (output.reduce((total, item) => total + item.size, 0) > MAX_TOTAL_PAGE_BYTES) throw new Error(language === 'en' ? 'The converted pages exceed 80 MB total. Reduce the document size.' : 'Les pages converties dépassent 80 Mo au total. Réduisez la taille du document.')
    }
  } finally { await loading.destroy() }
  return output
}

export async function prepareCreatorPages(selection: FileList | File[], language: Language = 'fr'): Promise<File[]> {
  const output: File[] = []
  for (const file of Array.from(selection)) {
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) output.push(...await convertPdf(file, MAX_PAGES - output.length, language))
    else if (['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) output.push(file)
    else throw new Error(language === 'en' ? 'Choose JPEG, PNG, WebP or AVIF images, or a PDF.' : 'Choisissez des images JPEG, PNG, WebP, AVIF ou un fichier PDF.')
    if (output.length > MAX_PAGES) throw new Error(language === 'en' ? `A chapter can contain up to ${MAX_PAGES} pages in total.` : `Un chapitre peut contenir jusqu’à ${MAX_PAGES} pages au total.`)
    if (output.some((page) => page.size > 15 * 1024 * 1024) || output.reduce((total, page) => total + page.size, 0) > MAX_TOTAL_PAGE_BYTES) {
      throw new Error(language === 'en' ? 'Images must be no larger than 15 MB each or 80 MB in total.' : 'Les images ne doivent pas dépasser 15 Mo chacune ni 80 Mo au total.')
    }
  }
  if (!output.length) throw new Error(language === 'en' ? 'No usable pages were found.' : 'Aucune page exploitable n’a été trouvée.')
  return output
}
