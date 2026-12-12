// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const PLAIN = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const ACCENTED = Array.from('ȧƀƈḓḗƒɠħīĵķŀḿƞǿƥɋřşŧŭṽẇẋẏẑȦƁƇḒḖƑƓĦĪĴĶĿḾȠǾƤɊŘŞŦŬṼẆẊẎẐ')
const PADDING_SHARE = 0.35

const accent = (c: string): string => {
  const at = PLAIN.indexOf(c)
  return at < 0 ? c : (ACCENTED[at] ?? c)
}

export function pseudoLocalize(message: string): string {
  let out = ''
  let i = 0
  const text = (): void => {
    while (i < message.length && message[i] !== '}') {
      const c = message[i] as string
      if (c === '{') argument()
      else if (c === '<') tag()
      else {
        out += accent(c)
        i++
      }
    }
  }
  const tag = (): void => {
    const end = message.indexOf('>', i)
    const stop = end < 0 ? message.length : end + 1
    out += message.slice(i, stop)
    i = stop
  }
  const argument = (): void => {
    out += '{'
    i++
    while (i < message.length) {
      const c = message[i] as string
      out += c
      i++
      if (c === '}') return
      if (c === '{') {
        text()
        if (i < message.length) {
          out += '}'
          i++
        }
      }
    }
  }
  text()
  return `[${out}${'~'.repeat(Math.ceil(message.length * PADDING_SHARE))}]`
}
