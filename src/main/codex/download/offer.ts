// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { releaseKeySigned } from '../../updates/update-signature'
import type { CodexPackage } from './pin'

export const codexSignatureMessage = (version: string, target: string, integrity: string): string =>
  `shanflow-codex-v1:${version}:${target}:${integrity}`

export type CodexOffer = { kind: 'signed'; pkg: CodexPackage } | { kind: 'refused'; version: string }

const VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/
const SHA512 = /^sha512-[A-Za-z0-9+/]+=*$/

const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined

export function codexOfferOf(manifest: unknown, target: string, publicKey: string): CodexOffer | undefined {
  const codex = record(record(manifest)?.['codex'])
  const version = codex?.['version']
  const entry = record(record(codex?.['packages'])?.[target])
  if (typeof version !== 'string' || !entry) return undefined
  const { integrity, bytes, signature } = entry
  const wellFormed = VERSION.test(version) && typeof integrity === 'string' && SHA512.test(integrity) && Number.isSafeInteger(bytes) && Number(bytes) > 0
  if (!wellFormed || !releaseKeySigned(codexSignatureMessage(version, target, integrity), signature, publicKey)) return { kind: 'refused', version }
  const name = `${version}-${target}`
  const url = `https://registry.npmjs.org/@openai/codex/-/codex-${name}.tgz`
  return { kind: 'signed', pkg: { version, name, url, integrity, bytes: Number(bytes) } }
}
