// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const CLAUDE_CHROME_GUIDANCE =
  "Two browsers are available here. Use the app's built-in browser (mcp__shanflow-browser tools) by default, for any page: it shows pages to the user beside the conversation. Use Claude in Chrome (mcp__claude-in-chrome tools), which works in the user's own Chrome with their sign-ins and open tabs, only when the task needs the user's own accounts or open tabs, or when the user asks for Chrome. Both have tools with the same names, so the namespace tells them apart; keep one task in one browser. If a Chrome tool reports that no browser is connected, the extension is likely not installed or not signed in; use the built-in browser instead, and mention it to the user only if the task needed their own Chrome."

const ownBrowser = (builtIn: string, yours: string): string =>
  `Two browsers are available here. Use the app's built-in browser (${builtIn}) by default, for any page: it shows pages to the user beside the conversation. Use the user's own browser (${yours}), reached through ShanFlow's extension in Chrome, Edge or Brave with their sign-ins, only when the task needs the user's own accounts, or when the user asks for their browser. Both have tools with the same names, so the namespace tells them apart; keep one task in one browser. If a tool of the user's browser reports that the extension isn't connected, use the built-in browser instead, and mention it to the user only if the task needed their own browser.`

export const CLAUDE_OWN_BROWSER_GUIDANCE = ownBrowser('mcp__shanflow-browser tools', 'mcp__shanflow-chrome tools')

export const CODEX_BROWSER_GUIDANCE =
  "This app has a built-in browser, shown to the user beside the conversation: local pages (localhost and files in this project) open at once, other sites with the user's permission. Its tools are in the mcp__shanflow_browser namespace; find them with tool_search. Use them, not any other browser or browser-automation tool, to open, read, click, type in or screenshot pages."

export const CODEX_OWN_BROWSER_GUIDANCE = `${ownBrowser('mcp__shanflow_browser tools', 'mcp__shanflow_chrome tools')} Find either browser's tools with tool_search. Use them, not any other browser or browser-automation tool, to open, read, click, type in or screenshot pages.`

const ONLY_THESE = 'Use them, not any other browser or browser-automation tool, to open, read, click, type in or screenshot pages.'

const AGY_BOTH = ownBrowser("the shanflow-browser server's tools", "the shanflow-chrome server's tools")

export const AGY_OWN_BROWSER_GUIDANCE = `${AGY_BOTH} ${ONLY_THESE}`

export const AGY_BROWSER_GUIDANCE = `This app has a built-in browser, shown to the user beside the conversation: local pages (localhost and files in this project) open at once, other sites with the user's permission. Its tools are the shanflow-browser server's tools. ${ONLY_THESE}`
