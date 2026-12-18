// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, type ReactNode } from 'react'
import type { PluginPart, PluginView } from '@shared/protocol'
import { getT, useT } from '../../i18n'
import { ExtItem } from '../settings/ext/ExtItem'
import { ALSO, DETAIL_LABEL, bringsLine, countsOf, heldHooksNote, plural } from './plugin-copy'
import { Button, Switch } from '../controls'

export interface PluginRowActions {
  setEnabled(enabled: boolean): void
  uninstall(): void
  trust?: () => void
  openServer?: (server: string) => void
}

interface RowProps {
  p: PluginView
  opened: boolean
  onOpen(): void
  marked: boolean
  scopeTag: boolean
  error?: string | undefined
  acts: PluginRowActions
}

const held = (p: PluginView): boolean => p.hooks === 'untrusted' || p.hooks === 'changed'
const named = (p: PluginView, kind: PluginPart['kind']): PluginPart[] => p.parts.filter((x) => x.kind === kind)
const joined = (nodes: ReactNode[]): ReactNode => nodes.map((n, i) => <Fragment key={i}>{i > 0 && ', '}{n}</Fragment>)

function Parts({ p, acts }: Pick<RowProps, 'p' | 'acts'>) {
  const t = useT()
  const also = countsOf(p.parts).filter((c) => ALSO.has(c.kind))
  const row = (kind: keyof typeof DETAIL_LABEL, render: (x: PluginPart) => ReactNode, tail?: ReactNode) =>
    named(p, kind).length > 0 && (
      <Fragment key={kind}>
        <dt>{DETAIL_LABEL[kind]}</dt>
        <dd>
          {joined(named(p, kind).map(render))}
          {tail}
        </dd>
      </Fragment>
    )
  return (
    <dl className="sx-parts">
      {row('skills', (x) => x.name)}
      {row('mcpServers', (x) =>
        acts.openServer ? (
          <button type="button" className="sx-lnk" data-tip={t('settings.plugins.openInMcp')} onClick={() => acts.openServer?.(x.name)}>
            {x.name}
          </button>
        ) : (
          x.name
        )
      )}
      {row('hooks', (x) => (x.detail ? `${x.name} · ${x.detail}` : x.name), held(p) && <span className="q"> · {t('settings.plugins.notRunning')}</span>)}
      {row('apps', (x) => (x.signInUrl ? `${x.name} (${t('settings.plugins.needsSignIn')})` : x.name))}
      {row('agents', (x) => x.name)}
      {also.length > 0 && (
        <>
          <dt>{t('settings.plugins.also')}</dt>
          <dd>{also.map((c) => plural(c.n, c.kind)).join(', ')}</dd>
        </>
      )}
    </dl>
  )
}

type Line = [string, 'err' | 'ask' | undefined]

function lineOf(p: PluginView, error: string | undefined, trust: boolean, signIn: PluginPart | undefined): Line {
  const t = getT()
  const fault = error ?? (p.failure && `${t('settings.plugins.readFailed', { name: p.name })} ${p.failure}`)
  if (fault) return [fault, 'err']
  if (trust) return [heldHooksNote(p.hooks === 'changed'), 'ask']
  if (signIn) return [t('settings.plugins.appSignIn', { name: signIn.name }), 'ask']
  return [bringsLine(p), undefined]
}

const SCOPE = { project: 'settings.plugins.scope.project', local: 'settings.plugins.scope.local' } as const

export function PluginRow({ p, opened, onOpen, marked, scopeTag, error, acts }: RowProps) {
  const t = useT()
  const signIn = named(p, 'apps').find((a) => a.signInUrl)
  const trust = held(p) ? acts.trust : undefined
  const [detail, tone] = lineOf(p, error, !!trust, signIn)
  return (
    <div className={`sx-plg${marked ? ' landed' : ''}`} data-id={p.id}>
      <ExtItem
        name={p.name}
        inline={scopeTag && p.scope ? t(SCOPE[p.scope]) : undefined}
        detail={detail}
        detailTone={tone}
        state={p.enabled ? undefined : t('settings.off')}
        find={`${p.marketplace} ${p.parts.map((x) => x.name).join(' ')}`}
        menu={[{ label: t('settings.plugins.uninstallMenu'), run: acts.uninstall, danger: true }]}
        open={opened}
        onOpen={onOpen}
      >
        {trust && (
          <Button small tip={t('settings.plugins.trust.tip')} onClick={trust}>
            {t('settings.plugins.trust.go')}
          </Button>
        )}
        {signIn && (
          <a className="btn sm" href={signIn.signInUrl} target="_blank" rel="noreferrer" data-tip={t('settings.opensBrowser')}>
            {t('settings.connectOut')}
          </a>
        )}
        <Switch on={p.enabled} ariaLabel={t(p.enabled ? 'settings.plugins.switchOn' : 'settings.plugins.switchOff', { name: p.name })} onChange={acts.setEnabled} />
      </ExtItem>
      {opened && !p.failure && <Parts p={p} acts={acts} />}
    </div>
  )
}
