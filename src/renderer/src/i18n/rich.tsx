// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, type ReactNode } from 'react'
import type { MessageKey, MessageParams } from '@shared/i18n'
import type { T } from './index'

const MARK = '\u2063'
const SPLIT = new RegExp(`${MARK}(\\d+)${MARK}`)

export function richFormat(format: (marks: Record<string, string>) => string, nodes: Record<string, ReactNode>): ReactNode[] {
  const names = Object.keys(nodes)
  const marks = Object.fromEntries(names.map((n, i) => [n, `${MARK}${i}${MARK}`]))
  return format(marks)
    .split(SPLIT)
    .map((part, i) => (i % 2 ? <Fragment key={i}>{nodes[names[Number(part)]!]}</Fragment> : part))
}

export function richT(t: T, key: MessageKey, nodes: Record<string, ReactNode>, params: MessageParams = {}): ReactNode[] {
  return richFormat((marks) => t(key, { ...params, ...marks }), nodes)
}

export const NODE = ['\u0001', '\u0002', '\u0003'] as const

export function withNodes(text: string, ...nodes: ReactNode[]): ReactNode {
  return text.split(/([\u0001-\u0003])/).map((part, i) => {
    const at = (NODE as readonly string[]).indexOf(part)
    return at < 0 ? part : <Fragment key={i}>{nodes[at]}</Fragment>
  })
}
