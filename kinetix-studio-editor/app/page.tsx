import { promises as fs } from 'fs'
import path from 'path'
import {
  KinetixWorkspace,
  type SandboxPayload,
} from '@/components/editor/kinetix-workspace'
import {
  analyzeHtmlSource,
  buildSandboxDocument,
} from '@/lib/html-sync-compiler'

export default async function HomePage() {
  const defaultSamplePath = path.join(
    process.cwd(),
    'public',
    'samples',
    'index.html'
  )
  const rawHtml = await fs.readFile(defaultSamplePath, 'utf8')
  const analysis = analyzeHtmlSource(rawHtml)
  const sandboxHtml = buildSandboxDocument(rawHtml)

  const initialPayload: SandboxPayload = {
    filename: 'index.html',
    rawHtml,
    sandboxHtml,
    analysis,
  }

  return <KinetixWorkspace initialPayload={initialPayload} />
}
