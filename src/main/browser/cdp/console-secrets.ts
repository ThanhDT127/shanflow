// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { SECRET_NAME, redactUrl } from '@shared/redact-url'

const SECRET = `${SECRET_NAME.source}|cookie`
const PAIR = new RegExp(
  `(["']?)((?=[\\w$.-]*?(?:${SECRET}))[A-Za-z_$][\\w$.-]*)\\1(\\s*[:=]\\s*)((?:Bearer|Basic|Token)\\s+[^\\s,;&}\\])]+|"(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|[^\\s,;&}\\])]+)`,
  'gi'
)
const AUTH = /\b(Bearer|Basic|Token)\s+[A-Za-z0-9._~+/=-]{8,}/gi
const JWT = /\beyJ[\w-]{4,}\.[\w-]{4,}\.[\w-]*/g
const HIDDEN = '(hidden)'

export function hideSecrets(text: string): string {
  return redactUrl(text)
    .replace(PAIR, (...match: string[]) => pairShown(match))
    .replace(AUTH, (_all, scheme: string) => `${scheme} ${HIDDEN}`)
    .replace(JWT, HIDDEN)
}

function pairShown([all = '', quote = '', name = '', sep = '', value = '']: string[]): string {
  return value !== '…' ? `${quote}${name}${quote}${sep}${HIDDEN}` : all
}
