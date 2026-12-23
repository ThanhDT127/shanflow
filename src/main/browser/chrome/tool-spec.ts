// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { z, type ZodRawShape } from 'zod'
import type { AppToolImage, ScriptAnswer, ScriptAsk, UploadAnswer, UploadAsk } from '../../ports'
import type { ChromeTabs, TabOp } from './chrome-tabs'
import type { ChromeToolName } from './descriptions'
import { chromeError } from './errors'

export type Input<S extends ZodRawShape> = z.infer<z.ZodObject<S>>

export interface Out {
  text: string
  image?: AppToolImage | undefined
}

export interface Call {
  sessionId: string
  tool: string
  signal: AbortSignal
  bypass: boolean
  askScript(ask: ScriptAsk): Promise<ScriptAnswer>
  askUpload(ask: UploadAsk): Promise<UploadAnswer>
}

export interface ChromeToolSpec<S extends ZodRawShape = ZodRawShape> {
  name: ChromeToolName
  title: string
  readOnly: boolean
  shape: S
  planSafe(input: Input<S>): boolean
  run(tabs: ChromeTabs, call: Call, input: Input<S>): Promise<Out>
}

export const spec = <S extends ZodRawShape>(s: ChromeToolSpec<S>): ChromeToolSpec<S> => s

export const tabId = z.union([z.number().int(), z.string()]).describe("The tab's id, from tabs_context or tabs_create")

export const tabNumber = (id: number | string): number => {
  const n = Number(id)
  if (!Number.isInteger(n)) throw chromeError.notTheirs(String(id))
  return n
}

export const op = (tabs: ChromeTabs, call: Call, id: number | string): Promise<TabOp> =>
  tabs.op(call.sessionId, tabNumber(id), call.tool, call.signal)
