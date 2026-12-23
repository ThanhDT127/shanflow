// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
/// <reference types="electron-vite/node" />
import { utilityProcess } from 'electron'
import entry from './script-process?modulePath'
import type { ScriptResult, WorkflowScript } from '../ports/workflow-script'
import type { ScriptInput, ScriptOutput } from './messages'

export const executeWorkflow: WorkflowScript = (script, args, host, signal) => new Promise((resolve) => {
  const child = utilityProcess.fork(entry, [], { serviceName: 'Workflow' })
  let ended = false
  function finish(result: ScriptResult): void {
    if (ended) return
    ended = true
    signal.removeEventListener('abort', stop)
    child.kill()
    resolve(result)
  }
  const stop = (): void => finish({ ok: false, error: 'Stopped.' })
  const send = (message: ScriptInput): void => {
    if (!ended) child.postMessage(message)
  }
  child.once('exit', (code) => finish({ ok: false, error: 'Workflow process exited (' + code + ').' }))
  child.on('message', (message: ScriptOutput) => {
    if (ended) return
    if (message.type === 'end') return finish(message.result)
    if (message.type !== 'agent') return host[message.type](message.text)
    const { id, prompt, opts } = message
    void host.agent(prompt, opts).then(
      (value) => send({ type: 'answer', id, result: { ok: true, value } }),
      (err: unknown) => send({ type: 'answer', id, result: { ok: false, error: err instanceof Error ? err.message : String(err) } })
    )
  })
  if (signal.aborted) return stop()
  signal.addEventListener('abort', stop, { once: true })
  child.once('spawn', () => send({ type: 'start', script, args }))
})

if (process.env.E2E_HEADLESS === '1') Object.assign(globalThis, { __e2eWorkflow: executeWorkflow })
