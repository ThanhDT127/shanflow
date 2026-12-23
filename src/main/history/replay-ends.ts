// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard, HistoryItem, WakeTask } from '@shared/protocol'
import { permissionRowId } from '@shared/protocol'
import { extractText, isToolDenial } from '../tool-format'
import { isTaskNotification, wakeTasksFromText } from '../transcript'
import { claudeCard } from '../session/gates/claude-card'
import { requestOf } from '../session/gates/permission-decision'
import type { FrameContentBlock, TranscriptFrame } from './transcript-frame'

const STOP_CUT = 'Correction to the text above: this call was stopped while running'
const NO_CARD = new Set(['AskUserQuestion', 'ExitPlanMode'])

const isAsyncLaunch = (toolUseResult: unknown): boolean =>
  typeof toolUseResult === 'object' && toolUseResult !== null && (toolUseResult as { status?: unknown }).status === 'async_launched'

function stop(card: ActionCard): void {
  card.status = 'error'
  card.resultLabel = 'interrupted'
}

function settle(card: ActionCard, status: 'done' | 'error'): void {
  card.status = status
  if (card.resultLabel === 'interrupted') delete card.resultLabel
}

export class ReplayEnds {
  private readonly inputs = new Map<string, { name: string; input: Record<string, unknown> }>()
  private readonly background = new Map<string, ActionCard>()
  private stopCut = false

  public onToolUse(name: string, id: string, input: Record<string, unknown> | undefined): void {
    if (!NO_CARD.has(name)) this.inputs.set(id, { name, input: input ?? {} })
  }

  public onToolResult(block: FrameContentBlock, toolUseResult: unknown, card: ActionCard | undefined): HistoryItem | undefined {
    if (card && isAsyncLaunch(toolUseResult)) {
      card.background = true
      this.background.set(card.id, card)
    }
    if (!isToolDenial(toolUseResult)) return undefined
    const cut = extractText(block.content).includes(STOP_CUT)
    this.stopCut ||= cut
    if (cut && card) card.resultLabel = 'interrupted'
    const use = this.inputs.get(block.tool_use_id ?? '')
    if (cut || !use) return undefined
    const toolUseId = block.tool_use_id ?? ''
    const request = requestOf('', { ...claudeCard(use.name, use.input), toolName: use.name, input: use.input, toolUseId, sessionId: '', projectPath: '' })
    const id = permissionRowId(request)
    return { kind: 'denied', id, request: { ...request, id } }
  }

  public onWake(tasks: WakeTask[]): void {
    for (const t of tasks) {
      const card = t.toolUseId ? this.background.get(t.toolUseId) : undefined
      if (!card) continue
      this.background.delete(card.id)
      if (t.status === 'stopped') stop(card)
      else settle(card, t.status === 'failed' ? 'error' : 'done')
    }
  }

  public onQueued(content: unknown): void {
    if (typeof content === 'string' && isTaskNotification(content)) this.onWake(wakeTasksFromText(content))
  }

  public onAttachment(frame: TranscriptFrame): void {
    const att = frame.attachment
    const text = att?.type === 'queued_command' ? extractText(att.prompt) : ''
    if (isTaskNotification(text)) this.onWake(wakeTasksFromText(text))
  }

  public onInterrupt(afterToolCall: boolean): boolean {
    const stopped = !afterToolCall || this.stopCut
    this.stopCut = false
    if (!stopped) return false
    for (const card of this.background.values()) stop(card)
    return true
  }
}
