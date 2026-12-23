// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { newQuickJSWASMModuleFromVariant, type QuickJSContext, type QuickJSDeferredPromise, type QuickJSHandle, type QuickJSRuntime, type QuickJSWASMModule } from 'quickjs-emscripten-core'
import variant from '@jitl/quickjs-singlefile-cjs-release-sync'

import type { ScriptHost, ScriptResult } from '../../ports/workflow-script'
export type { ScriptHost, ScriptResult } from '../../ports/workflow-script'

const SLICE_MS = 2000
const MEMORY_BYTES = 64 * 1024 * 1024
const STOPPED = 'Stopped.'

const PRELUDE = `
const agent = async (prompt, opts) => {
  const json = JSON.stringify(opts ?? {})
  if (!json || json[0] !== '{') throw new TypeError('Agent options must be a JSON object.')
  return JSON.parse(await __agent(String(prompt), json))
}
const log = (message) => __log(String(message))
const phase = (title) => __phase(String(title))
const parallel = (thunks) => Promise.all(thunks.map(async (t) => { try { return await t() } catch { return null } }))
const pipeline = (items, ...stages) => Promise.all(items.map(async (item, i) => {
  let prev = item
  for (const stage of stages) { try { prev = await stage(prev, item, i) } catch { return null } }
  return prev
}))
`

let module: Promise<QuickJSWASMModule> | undefined
const quickJs = (): Promise<QuickJSWASMModule> => (module ??= newQuickJSWASMModuleFromVariant(variant))

const wrap = (script: string): string => `${PRELUDE};\n(async () => {\n${script.replace(/export\s+const\s+meta\s*=/, 'const meta =')}\n})()`

export async function scriptError(script: string): Promise<string | undefined> {
  if (script.length > 128_000) return 'The script exceeds 128,000 characters'
  const vm = (await quickJs()).newContext()
  vm.runtime.setMemoryLimit(MEMORY_BYTES)
  try {
    const r = vm.evalCode(wrap(script), 'workflow.js', { compileOnly: true })
    if (!r.error) {
      r.value.dispose()
      return undefined
    }
    const e = r.error.consume((h) => vm.dump(h)) as { name?: string; message?: string }
    return `${e.name ?? 'Error'}: ${e.message ?? String(e)}`
  } finally {
    vm.dispose()
  }
}

export async function runWorkflowScript(script: string, args: unknown, host: ScriptHost, signal: AbortSignal): Promise<ScriptResult> {
  const rt = (await quickJs()).newRuntime()
  rt.setMemoryLimit(MEMORY_BYTES)
  const vm = rt.newContext()
  try {
    return await new Sandbox(rt, vm, host, signal).run(wrap(script), args)
  } finally {
    vm.dispose()
    rt.dispose()
  }
}

class Sandbox {
  private deadline = 0
  private readonly open = new Set<QuickJSDeferredPromise>()

  public constructor(
    private readonly rt: QuickJSRuntime,
    private readonly vm: QuickJSContext,
    private readonly host: ScriptHost,
    private readonly signal: AbortSignal
  ) {
    rt.setInterruptHandler(() => Date.now() > this.deadline)
  }

  public async run(code: string, args: unknown): Promise<ScriptResult> {
    const { vm } = this
    this.define()
    this.deadline = Date.now() + SLICE_MS
    vm.newString(JSON.stringify(args ?? null)).consume((h) => vm.setProp(vm.global, 'args', h))
    vm.unwrapResult(vm.evalCode('globalThis.args = JSON.parse(globalThis.args)')).dispose()
    const started = vm.evalCode(code)
    if (started.error) return this.fail(started.error)
    try {
      return await this.wait(started.value)
    } finally {
      this.release()
      started.value.dispose()
    }
  }

  private async wait(promise: QuickJSHandle): Promise<ScriptResult> {
    for (;;) {
      const job = this.rt.executePendingJobs(128)
      if (job.error) return this.fail(job.error)
      if (Date.now() > this.deadline) return { ok: false, error: 'Script interrupted.' }
      if (this.rt.hasPendingJob()) continue
      const state = this.vm.getPromiseState(promise)
      if (state.type === 'rejected') return this.fail(state.error)
      if (state.type === 'fulfilled') return { ok: true, value: state.value.consume((h) => this.vm.dump(h)) }
      if (!this.open.size) return { ok: false, error: 'The script is pending without an agent to wait for.' }
      await Promise.race([...this.open].map((d) => d.settled))
      this.deadline = Date.now() + SLICE_MS
    }
  }

  private release(): void {
    for (const d of this.open) d.dispose()
    this.open.clear()
  }

  private define(): void {
    const { vm } = this
    const fn = (name: string, body: (...a: QuickJSHandle[]) => QuickJSHandle | undefined): void =>
      vm.newFunction(name, body).consume((h) => vm.setProp(vm.global, name, h))
    fn('__agent', (p, o) => this.agent(vm.getString(p), JSON.parse(vm.getString(o)) as Record<string, unknown>))
    fn('__log', (m) => void this.host.log(vm.getString(m)))
    fn('__phase', (t) => void this.host.phase(vm.getString(t)))
  }

  private agent(prompt: string, opts: Record<string, unknown>): QuickJSHandle {
    const { vm } = this
    const d = vm.newPromise()
    this.open.add(d)
    const answer = this.signal.aborted ? Promise.reject(new Error(STOPPED)) : this.host.agent(prompt, opts)
    answer.then(
      (v) => this.open.has(d) && vm.newString(JSON.stringify(v ?? null)).consume((h) => d.resolve(h)),
      (err: unknown) => this.open.has(d) && vm.newError(err instanceof Error ? err.message : String(err)).consume((e) => d.reject(e))
    )
    void d.settled.then(() => {
      this.open.delete(d)
      d.dispose()
    })
    return d.handle
  }

  private fail(handle: QuickJSHandle): ScriptResult {
    this.release()
    return { ok: false, error: this.errorText(handle) }
  }

  private errorText(handle: QuickJSHandle): string {
    const e = handle.consume((h) => this.vm.dump(h)) as unknown
    if (e && typeof e === 'object' && 'message' in e) {
      const { name, message } = e as { name?: string; message: string }
      return `${name ?? 'Error'}: ${message}`
    }
    return String(e)
  }
}
