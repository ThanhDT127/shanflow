// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { execFile } from 'child_process'
import { promisify } from 'util'
import { assertGit } from './git-available'

const exec = promisify(execFile)

export async function git(cwd: string, args: string[]): Promise<string> {
  assertGit()
  const { stdout } = await exec('git', args, { cwd, maxBuffer: 64 * 1024 * 1024 })
  return stdout
}
