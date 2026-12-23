// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } = require('node:fs')
const { join } = require('node:path')

const OUT = join(__dirname, '..', '.cache', 'vc-runtime')
const FILES = ['msvcp140.dll', 'vcruntime140.dll', 'vcruntime140_1.dll']
const OLDEST = '14.40'
const PROGRAMS = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)

const list = (dir) => (existsSync(dir) ? readdirSync(dir).map((name) => join(dir, name)) : [])
const byVersion = (a, b) => a.version.localeCompare(b.version, 'en', { numeric: true })

function runtimes(programs) {
  return programs
    .flatMap((root) => list(join(root, 'Microsoft Visual Studio')))
    .flatMap(list)
    .flatMap((edition) => list(join(edition, 'VC', 'Redist', 'MSVC')))
    .flatMap((dir) => list(join(dir, 'x64')).filter((d) => d.endsWith('.CRT')).map((crt) => ({ crt, version: dir.split(/[\\/]/).at(-1) })))
    .filter(({ crt }) => FILES.every((file) => existsSync(join(crt, file))))
}

function bundleVcRuntime(platform, out = OUT, programs = PROGRAMS) {
  if (platform !== 'win32') return undefined
  const newest = runtimes(programs).filter(({ version }) => byVersion({ version }, { version: OLDEST }) >= 0).sort(byVersion).at(-1)
  if (!newest) throw new Error(`No Visual C++ runtime ${OLDEST} or newer in this machine's Visual Studio: dictation would not start on a new PC`)
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  for (const file of FILES) copyFileSync(join(newest.crt, file), join(out, file))
  console.log(`  • bundled the Visual C++ runtime ${newest.version} into ${out}`)
  return out
}

module.exports = { bundleVcRuntime }
