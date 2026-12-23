// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const OTHER_ROUTES = [
  'ANTHROPIC_API_KEY',
  'ANTHROPIC_UNIX_SOCKET',
  'CLAUDE_CODE_OAUTH_TOKEN',
  'CLAUDE_CODE_RUNNER_MODEL_SOCKET',
  'CLAUDE_CODE_USE_BEDROCK',
  'CLAUDE_CODE_USE_MANTLE',
  'CLAUDE_CODE_USE_VERTEX',
  'CLAUDE_CODE_USE_FOUNDRY',
  'CLAUDE_CODE_USE_ANTHROPIC_AWS',
  'CLAUDE_CODE_USE_GATEWAY'
] as const

const LOOPBACK = '127.0.0.1'
const NO_PROXY = ['NO_PROXY', 'no_proxy'] as const

export function onlyProxyLogin(env: NodeJS.ProcessEnv): void {
  for (const name of OTHER_ROUTES) delete env[name]
  for (const name of NO_PROXY) env[name] = [env[name], LOOPBACK].filter(Boolean).join(',')
}

export function proxyFlagEnv(spawnEnv: Record<string, string> | undefined, env: NodeJS.ProcessEnv): { env?: Record<string, string> } {
  const url = spawnEnv?.ANTHROPIC_BASE_URL
  if (!url) return {}
  const off = Object.fromEntries(OTHER_ROUTES.map((name) => [name, '']))
  const past = Object.fromEntries(NO_PROXY.map((name) => [name, env[name] ?? LOOPBACK]))
  return { env: { ...off, ...past, ANTHROPIC_BASE_URL: url } }
}
