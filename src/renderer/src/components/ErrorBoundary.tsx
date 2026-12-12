// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { trace } from './lib/trace'
import { getT } from '../i18n'

const log = trace('app')

export class ErrorBoundary extends Component<
  { children: ReactNode; onReset?: () => void },
  { error: Error | null }
> {
  public override state: { error: Error | null } = { error: null }

  public static getDerivedStateFromError(error: Error) {
    return { error }
  }

  public override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('thread render fault:', error, info.componentStack)
    log.error('render-fault', error?.message ?? String(error))
  }

  private reset = () => {
    this.props.onReset?.()
    this.setState({ error: null })
  }

  public override render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="render-fault">
        <p>{getT()('chrome.error.view')}</p>
        <button onClick={this.reset}>{getT()('chrome.error.tryAgain')}</button>
      </div>
    )
  }
}
