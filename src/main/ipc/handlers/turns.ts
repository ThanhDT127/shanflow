// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { StopOptions } from '@shared/protocol'
import type { HandlerContext, HandlersFor } from '../handler-context'

export function turnHandlers(
  ctx: HandlerContext
): HandlersFor<
  | 'sendPrompt'
  | 'runCommand'
  | 'interrupt'
  | 'stopTask'
  | 'getTaskOutput'
  | 'retractSteer'
  | 'sendSteersNow'
  | 'listCommands'
  | 'listAgents'
> {
  return {
    sendPrompt: (sessionId: string, prompt: string, params) =>
      ctx.manager.engine.sendPrompt(sessionId, prompt, params?.overrides, {
        attachments: params?.attachments,
        mention: params?.mention,
        clientMsgId: params?.clientMsgId,
        delivery: params?.steer ? 'steer' : 'queue'
      }),
    runCommand: (sessionId: string, command) => ctx.manager.engine.runCommand(sessionId, command),
    interrupt: (sessionId: string, opts?: StopOptions) => ctx.manager.engine.interrupt(sessionId, opts),
    stopTask: (sessionId: string, taskId: string, endAll?: boolean) => ctx.manager.engine.stopTask(sessionId, taskId, endAll),
    getTaskOutput: (sessionId: string, taskId: string) => ctx.manager.engine.taskOutput(sessionId, taskId),
    retractSteer: async (sessionId: string, clientMsgId: string) => {
      const result = await ctx.manager.engine.retractSteer(sessionId, clientMsgId)
      if (result.outcome === 'dropped') ctx.phone.observe({ type: 'steer.returned', sessionId, clientMsgId })
      return result
    },
    sendSteersNow: async (sessionId: string) => {
      await ctx.manager.engine.sendSteersNow(sessionId)
    },
    listCommands: (sessionId: string) => ctx.manager.composerReads.listCommands(sessionId),
    listAgents: (sessionId: string) => ctx.manager.composerReads.listAgents(sessionId)
  }
}
