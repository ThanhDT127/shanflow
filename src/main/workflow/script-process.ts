// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { runWorkflowScript } from '../session/workflows/script-sandbox'
import { AGENT_LIMIT, MAX_AGENTS, type ScriptHost, type ScriptResult } from '../ports/workflow-script'
import type { ScriptInput, ScriptOutput } from './messages'

const send = (message: ScriptOutput): void => process.parentPort.postMessage(message)
const pending = new Map<number, (answer: ScriptResult) => void>()
let next = 0
let lines = 0
const host: ScriptHost = {
  agent: (prompt, opts) => new Promise((resolve, reject) => {
    const id = ++next
    if (id > MAX_AGENTS) return reject(new Error(AGENT_LIMIT))
    pending.set(id, (answer) => answer.ok ? resolve(answer.value) : reject(new Error(answer.error)))
    send({ type: 'agent', id, prompt, opts })
  }),
  phase: (text) => { if (++lines <= 500) send({ type: 'phase', text: text.slice(0, 200) }) },
  log: (text) => { if (++lines <= 500) send({ type: 'log', text: text.slice(0, 2000) }) }
}

process.parentPort.on('message', ({ data }: { data: ScriptInput }) => {
  if (data.type === 'answer') {
    pending.get(data.id)?.(data.result)
    pending.delete(data.id)
    return
  }
  void runWorkflowScript(data.script, data.args, host, new AbortController().signal).then(
    (result) => send({ type: 'end', result }),
    (err: unknown) => send({ type: 'end', result: { ok: false, error: String(err) } })
  )
})
