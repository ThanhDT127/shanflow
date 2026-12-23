// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpCatalogEntry } from '@shared/protocol'

interface RegistryInput {
  name?: string
  description?: string
  isRequired?: boolean
  isSecret?: boolean
  value?: string
  default?: string
  variables?: Record<string, unknown>
  type?: string
  valueHint?: string
}

interface RegistryRemote {
  type: string
  url: string
  headers?: RegistryInput[]
}

interface RegistryPackage {
  registryType: string
  identifier: string
  version?: string
  transport?: { type?: string }
  runtimeArguments?: RegistryInput[]
  packageArguments?: RegistryInput[]
  environmentVariables?: RegistryInput[]
}

export interface RegistryServer {
  name: string
  title?: string
  description?: string
  version?: string
  websiteUrl?: string
  repository?: { url?: string }
  remotes?: RegistryRemote[]
  packages?: RegistryPackage[]
}

export interface RegistryItem {
  server: RegistryServer
  _meta?: Record<string, { status?: string } | undefined>
}

const OFFICIAL = 'io.modelcontextprotocol.registry/official'

export const isActive = (item: RegistryItem): boolean => item._meta?.[OFFICIAL]?.status === 'active'

export function publisherLabel(name: string): string {
  const ns = name.split('/')[0] ?? name
  if (ns.startsWith('io.github.')) return `github.com/${ns.slice('io.github.'.length)}`
  return ns.split('.').reverse().join('.')
}

const GENERIC = /^(mcp|server|mcp-server)$/i

export function displayName(s: RegistryServer): string {
  if (s.title?.trim()) return s.title.trim()
  const [ns = '', last = ns] = s.name.split('/')
  if (!GENERIC.test(last)) return last
  const labels = ns.split('.')
  const org = (ns.startsWith('io.github.') ? labels[2] : labels[1]) ?? ''
  return org ? org.charAt(0).toUpperCase() + org.slice(1) : last
}

export function serverKey(display: string): string {
  const slug = display
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const short = slug.replace(/^mcp-/, '').replace(/(-mcp)?(-server)?$/, '')
  return short || slug || 'server'
}

function staticArgs(list: RegistryInput[] = []): { args: string[]; dropped: boolean } {
  const args: string[] = []
  let dropped = false
  for (const a of list) {
    const value = a.value
    if (value === undefined || a.variables || value.includes('{')) {
      dropped ||= !!a.isRequired
      continue
    }
    if (a.type === 'named' && a.name) args.push(a.name, value)
    else args.push(value)
  }
  return { args, dropped }
}

const asked = (list: RegistryInput[] = []): string[] =>
  list.flatMap((v) => (v.name && (v.isSecret || v.isRequired) && !v.value && v.default === undefined ? [v.name] : []))

type Runnable = Pick<McpCatalogEntry, 'transport' | 'url' | 'command' | 'args' | 'inputs' | 'needsInput'>

function fromRemote(remotes: RegistryRemote[] = [], type: 'streamable-http' | 'sse'): Runnable | null {
  const r = remotes.find((x) => x.type === type)
  if (!r) return null
  const inputs = (r.headers ?? []).flatMap((h) => (h.name && h.isSecret ? [h.name] : []))
  return { transport: r.type === 'sse' ? 'sse' : 'http', url: r.url, inputs, needsInput: inputs.length > 0 || r.url.includes('{') }
}

function launcher(p: RegistryPackage, runtime: string[], env: string[]): { command: string; args: string[] } | null {
  const at = (sep: string): string => (p.version ? `${p.identifier}${sep}${p.version}` : p.identifier)
  if (p.registryType === 'npm') return { command: 'npx', args: ['-y', at('@')] }
  if (p.registryType === 'pypi') return { command: 'uvx', args: [at('==')] }
  const pass = env.flatMap((name) => ['-e', name])
  if (p.registryType === 'oci') return { command: 'docker', args: ['run', '-i', '--rm', ...pass, ...runtime, p.identifier] }
  return null
}

function fromPackage(packages: RegistryPackage[] = []): Runnable | null {
  for (const p of packages) {
    if ((p.transport?.type ?? 'stdio') !== 'stdio') continue
    const runtime = p.registryType === 'oci' ? staticArgs(p.runtimeArguments) : { args: [], dropped: false }
    const inputs = asked(p.environmentVariables)
    const run = launcher(p, runtime.args, inputs)
    if (!run) continue
    const pkg = staticArgs(p.packageArguments)
    const needsInput = inputs.length > 0 || runtime.dropped || pkg.dropped
    return { transport: 'stdio', command: run.command, args: [...run.args, ...pkg.args], inputs, needsInput }
  }
  return null
}

export function toCatalogEntry(s: RegistryServer): McpCatalogEntry | null {
  const run = fromRemote(s.remotes, 'streamable-http') ?? fromPackage(s.packages) ?? fromRemote(s.remotes, 'sse')
  if (!run) return null
  const name = displayName(s)
  const link = s.websiteUrl || s.repository?.url
  return {
    id: s.name,
    key: serverKey(name),
    name,
    publisher: publisherLabel(s.name),
    desc: s.description ?? '',
    version: s.version ?? '',
    ...(link ? { link } : {}),
    ...run
  }
}
