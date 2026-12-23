// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ThreadItem } from './thread-types'

type Sent = Extract<ThreadItem, { role: 'user' }>

export const yourMessages = (items: readonly ThreadItem[]): Sent[] =>
  items.filter((i): i is Sent => i.role === 'user' && !i.from && !i.answer && !i.nest)
