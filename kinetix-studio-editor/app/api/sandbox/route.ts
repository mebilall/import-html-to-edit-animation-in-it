import { promises as fs } from 'fs'
import path from 'path'
import { NextRequest, NextResponse } from 'next/server'
import { analyzeHtmlSource, buildSandboxDocument } from '@/lib/html-sync-compiler'

const ALLOWED_SAMPLES = new Set([
  'index.html',
  'index2.html',
  'index3.html',
  'index4.html',
  'index5.html',
  'index6.html',
])

export async function GET(req: NextRequest) {
  const sample = req.nextUrl.searchParams.get('sample') || 'index.html'
  if (!ALLOWED_SAMPLES.has(sample)) {
    return NextResponse.json({ error: 'Invalid sample filename' }, { status: 400 })
  }

  try {
    const samplePath = path.join(process.cwd(), 'public', 'samples', sample)
    const rawHtml = await fs.readFile(samplePath, 'utf8')
    const analysis = analyzeHtmlSource(rawHtml)
    const sandboxHtml = buildSandboxDocument(rawHtml)

    return NextResponse.json({
      filename: sample,
      rawHtml,
      sandboxHtml,
      analysis,
    })
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to load sample HTML file', detail: String(err) },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const rawHtml = typeof body?.html === 'string' ? body.html : ''
    const filename =
      typeof body?.filename === 'string' && body.filename.trim()
        ? body.filename.trim()
        : 'custom-animation.html'

    if (!rawHtml.trim()) {
      return NextResponse.json(
        { error: 'HTML content cannot be empty' },
        { status: 400 }
      )
    }

    const analysis = analyzeHtmlSource(rawHtml)
    const sandboxHtml = buildSandboxDocument(rawHtml)

    return NextResponse.json({
      filename,
      rawHtml,
      sandboxHtml,
      analysis,
    })
  } catch (err) {
    return NextResponse.json(
      { error: 'Sandbox compilation failed', detail: String(err) },
      { status: 500 }
    )
  }
}
