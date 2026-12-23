// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { NATIVE_HOST_NAME } from '../extension-ids'

export interface RegistryPort {
  read(key: string): Promise<string | undefined>
  write(key: string, value: string): Promise<void>
  remove(key: string): Promise<void>
}

const REG = 'C:\\Windows\\System32\\reg.exe'
const run = promisify(execFile)
const OUR_KEY_END = `\\NativeMessagingHosts\\${NATIVE_HOST_NAME}`

function hkcu(key: string): string {
  if (!key.startsWith('Software\\') || !key.endsWith(OUR_KEY_END)) throw new Error(`not our native messaging key: ${key}`)
  return `HKCU\\${key}`
}

const reg = async (args: string[]): Promise<string> => (await run(REG, args, { timeout: 5000, windowsHide: true })).stdout

export function systemRegistry(): RegistryPort {
  return {
    read: async (key) => {
      const out = await reg(['query', hkcu(key), '/ve']).catch(() => '')
      return /REG_SZ\s+(.*?)\s*$/m.exec(out)?.[1]
    },
    write: async (key, value) => {
      await reg(['add', hkcu(key), '/ve', '/t', 'REG_SZ', '/d', value, '/f'])
    },
    remove: async (key) => {
      await reg(['delete', hkcu(key), '/f']).catch(() => undefined)
    }
  }
}
