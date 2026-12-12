// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { FileChange, FileContent } from '@shared/protocol'

interface Read {
  file: FileChange
  content: FileContent
}

export function useFullText(sessionId: string | null, selected: FileChange | undefined, given?: string | null): string | null {
  const [read, setRead] = useState<Read | null>(null)
  const path = selected?.path
  const wants = !!sessionId && !!selected && !selected.binary && selected.changeType !== 'D' && selected.changeType !== 'A' && selected.changeType !== 'N'
  const body = read && read.file === selected ? read.content : undefined
  const fresh = body !== undefined
  useEffect(() => {
    if (!wants || !path || fresh) return
    const file = selected!
    let cancelled = false
    window.api
      .readReviewFile(sessionId!, path)
      .then((c) => !cancelled && setRead({ file, content: c }))
      .catch(() => !cancelled && setRead({ file, content: { kind: 'missing', path } }))
    return () => {
      cancelled = true
    }
  }, [wants, path, sessionId, selected, fresh])
  if (given !== undefined) return given
  return wants && body?.kind === 'text' && body.text != null && !body.truncated && !selected!.truncated ? body.text : null
}
