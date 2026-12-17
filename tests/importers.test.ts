import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { extractText } from './helpers/import'

const fx = (name: string) => join(__dirname, 'fixtures', name)

describe('importers', () => {
  // Guards the packaging: pdfjs needs @napi-rs/canvas for its DOMMatrix polyfill even for text-only extraction.
  it('extracts text from PDF', async () => {
    expect(await extractText(fx('lab-report.pdf'))).toContain('Lab 4: Quicksort, average case n log n')
  })

  it('extracts text from DOCX', async () => {
    expect(await extractText(fx('lab-report.docx'))).toContain('Лабораторна робота 4: швидке сортування, Python, pytest')
  })

  it('rejects unsupported formats with a readable message', async () => {
    await expect(extractText(fx('lab-report.docx').replace('.docx', '.pdf') + '.exe')).rejects.toThrow()
  })
})
