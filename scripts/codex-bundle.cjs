// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const { createHash } = require('node:crypto')
const { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync } = require('node:fs')
const { homedir } = require('node:os')
const { join } = require('node:path')
const { Readable } = require('node:stream')
const { pipeline } = require('node:stream/promises')
const { extract } = require('tar')
const pins = require('../src/main/codex/download/pins.json')

const BUNDLES = join(__dirname, '..', '.cache', 'codex-bundle')
const CACHE = process.env.SHANFLOW_CODEX_CACHE || join(homedir(), '.cache', 'shanflow', 'codex')
const VENDOR = /^package\/vendor\/[^/]+\//
const SHA512 = 'sha512-'

function codexPackage(platform, arch) {
  const key = `${platform}-${arch}`
  const pin = pins.packages[key]
  if (!pin) return undefined
  const name = `${pins.version}-${key}`
  return { ...pin, key, name, version: pins.version, url: `https://registry.npmjs.org/@openai/codex/-/codex-${name}.tgz` }
}

async function bundleCodex(platform, arch) {
  const pkg = codexPackage(platform, arch)
  if (!pkg) return undefined
  const dir = join(BUNDLES, pkg.key)
  const archive = await tarball(pkg)
  const staging = `${dir}.staging`
  rmSync(staging, { recursive: true, force: true })
  mkdirSync(staging, { recursive: true })
  await extract({ file: archive, cwd: staging, strip: 3, filter: (path) => VENDOR.test(path) })
  if (bundledVersion(staging) !== pkg.version) throw new Error(`Codex ${pkg.name}: the package has no codex-package.json for ${pkg.version}`)
  rmSync(dir, { recursive: true, force: true })
  renameSync(staging, dir)
  console.log(`  • bundled Codex ${pkg.name} into ${dir}`)
  return dir
}

function bundledVersion(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, 'codex-package.json'), 'utf8')).version
  } catch {
    return undefined
  }
}

async function tarball(pkg) {
  const file = join(CACHE, `codex-${pkg.name}.tgz`)
  if (await matchesPin(file, pkg)) return file
  mkdirSync(CACHE, { recursive: true })
  const part = `${file}.part`
  console.log(`  • downloading ${pkg.url}`)
  const res = await fetch(pkg.url)
  if (!res.ok || !res.body) throw new Error(`Codex ${pkg.name}: ${res.status} from ${pkg.url}`)
  await pipeline(Readable.fromWeb(res.body), createWriteStream(part))
  if (!(await matchesPin(part, pkg))) {
    rmSync(part, { force: true })
    throw new Error(`Codex ${pkg.name}: the download does not match its pin in pins.json`)
  }
  renameSync(part, file)
  return file
}

async function matchesPin(file, pkg) {
  if (!existsSync(file) || statSync(file).size !== pkg.bytes) return false
  const hash = createHash('sha512')
  for await (const chunk of createReadStream(file)) hash.update(chunk)
  return hash.digest('base64') === pkg.integrity.slice(SHA512.length)
}

async function main(argv) {
  const targets = argv[0] === '--all'
    ? Object.keys(pins.packages).map((key) => key.split('-'))
    : [[argv[0] || process.platform, argv[1] || process.arch]]
  for (const [platform, arch] of targets) {
    const dir = await bundleCodex(platform, arch)
    if (!dir) throw new Error(`No Codex pin for ${platform}-${arch}`)
    console.log(`${platform}-${arch}: ${dir}`)
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err instanceof Error ? err.message : err)
    process.exit(1)
  })
}

module.exports = { bundleCodex, codexPackage }
