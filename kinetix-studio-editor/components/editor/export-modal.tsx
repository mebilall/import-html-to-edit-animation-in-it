'use client'

import React, { useMemo, useState } from 'react'
import { Check, Copy, Download, FileCode2, Upload, X } from 'lucide-react'
import { compileSyncedHtml } from '@/lib/html-sync-compiler'
import type { ElementModification } from '@/lib/types'
import { TriggerRingBadge } from './studio-controls'

interface ExportModalProps {
  open: boolean
  onClose: () => void
  filename: string
  rawHtml: string
  modifications: Record<string, ElementModification>
  cssVarOverrides: Record<string, string>
}

export function ExportModal({
  open,
  onClose,
  filename,
  rawHtml,
  modifications,
  cssVarOverrides,
}: ExportModalProps) {
  const [copied, setCopied] = useState(false)

  const syncedHtml = useMemo(
    () => compileSyncedHtml(rawHtml, modifications, cssVarOverrides),
    [rawHtml, modifications, cssVarOverrides]
  )

  if (!open) return null

  const modList = Object.values(modifications)
  const varCount = Object.keys(cssVarOverrides).length
  const exportFilename = filename.endsWith('.html')
    ? filename.replace(/\.html$/i, '-edited.html')
    : `${filename}-edited.html`

  const handleDownload = () => {
    const blob = new Blob([syncedHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = exportFilename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(syncedHtml)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export Synced Single HTML File"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/25 p-4 backdrop-blur-xs"
    >
      <div className="studio-shadow-panel flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-border bg-card">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-studio-accent-soft text-studio-accent">
              <FileCode2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight text-foreground">
                Synced Single-File HTML Export
              </h2>
              <p className="text-[12.5px] text-muted-foreground">
                {exportFilename} · {(syncedHtml.length / 1024).toFixed(1)} KB ·
                Zero external build dependencies
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close export modal"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-track text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">
          {/* Sync Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-track px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-badge-scroll-fg" />
              <span className="text-[13px] font-medium text-foreground">
                Live Canvas Synced ({modList.length} element{' '}
                {modList.length === 1 ? 'animation' : 'animations'}
                {varCount > 0 ? ` + ${varCount} CSS vars` : ''})
              </span>
            </div>
            <span className="font-mono text-[11.5px] text-muted-foreground">
              {syncedHtml.split(/\r?\n/).length.toLocaleString()} lines
            </span>
          </div>

          {modList.length > 0 && (
            <div className="flex flex-col rounded-2xl border border-border bg-card px-4 py-1.5">
              {modList.map((m, idx) => (
                <div
                  key={m.selector}
                  className={`flex items-center justify-between gap-3 py-2 ${
                    idx > 0 ? 'border-t border-dashed border-border' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <TriggerRingBadge trigger={m.spec.trigger} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {m.spec.name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {m.selector}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-track px-2.5 py-0.5 font-mono text-[11px] text-foreground">
                    {m.spec.duration}ms · {m.spec.trigger}
                    {m.spec.enabled3D ? ' · 3D' : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Code Preview */}
          <div className="flex flex-col gap-1.5">
            <span className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              Compiled Self-Contained HTML Preview
            </span>
            <pre className="max-h-64 overflow-auto rounded-2xl border border-border bg-track p-4 font-mono text-[11.5px] leading-relaxed text-foreground">
              {syncedHtml.slice(0, 3200)}
              {syncedHtml.length > 3200
                ? `\n\n/* ... +${(syncedHtml.length - 3200).toLocaleString()} characters including compiled Kinetix runtime ... */\n\n` +
                  syncedHtml.slice(-1400)
                : ''}
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-border bg-background/60 px-6 py-4">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-track"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-badge-scroll-fg" />
                Copied Full HTML
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Self-Contained HTML
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-studio-accent px-5 text-[13px] font-medium text-studio-accent-foreground shadow-xs transition-opacity hover:opacity-92"
          >
            <Download className="h-4 w-4" />
            Download {exportFilename}
          </button>
        </div>
      </div>
    </div>
  )
}

interface ImportHtmlModalProps {
  open: boolean
  onClose: () => void
  onImport: (filename: string, html: string) => void
}

export function ImportHtmlModal({
  open,
  onClose,
  onImport,
}: ImportHtmlModalProps) {
  const [pastedHtml, setPastedHtml] = useState('')
  const [customName, setCustomName] = useState('custom-motion.html')

  if (!open) return null

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || '')
      if (content.trim()) {
        onImport(file.name, content)
        onClose()
      }
    }
    reader.readAsText(file)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import Self-Contained HTML File"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/25 p-4 backdrop-blur-xs"
    >
      <div className="studio-shadow-panel flex w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 className="text-[16px] font-semibold tracking-tight text-foreground">
              Import Single HTML Animation
            </h2>
            <p className="text-[12.5px] text-muted-foreground">
              CSS, GSAP, ScrollTrigger, Framer Motion / WAAPI &amp; Three.js
              dependencies are auto-resolved in the backend sandbox.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close import modal"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-track text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-6">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-track/60 py-7 text-center transition-colors hover:border-studio-accent/50 hover:bg-track">
            <Upload className="mb-2 h-5 w-5 text-studio-accent" />
            <span className="text-[13.5px] font-medium text-foreground">
              Drop or choose a single .html file
            </span>
            <span className="mt-0.5 text-[12px] text-muted-foreground">
              Self-contained HTML with inline CSS, GSAP, or JS motion
            </span>
            <input
              type="file"
              accept=".html,.htm"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="custom-html-name"
                className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase"
              >
                Or Paste Raw HTML Source
              </label>
              <input
                id="custom-html-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="rounded-lg border border-border bg-track px-2.5 py-1 font-mono text-[11.5px] text-foreground outline-none"
              />
            </div>
            <textarea
              rows={6}
              value={pastedHtml}
              onChange={(e) => setPastedHtml(e.target.value)}
              placeholder="<!DOCTYPE html><html>...</html>"
              className="w-full rounded-2xl border border-border bg-track p-3.5 font-mono text-[12px] text-foreground outline-none focus:ring-2 focus:ring-studio-accent/35"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-background/60 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl px-4 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!pastedHtml.trim()}
            onClick={() => {
              onImport(customName || 'custom-motion.html', pastedHtml)
              setPastedHtml('')
              onClose()
            }}
            className="h-9 rounded-xl bg-primary px-4 text-[13px] font-medium text-primary-foreground disabled:opacity-40"
          >
            Load in Sandbox
          </button>
        </div>
      </div>
    </div>
  )
}
