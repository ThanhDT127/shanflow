// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ExternalEngine, OptionOverrides, Session, SessionOptions } from '@shared/protocol'
import { ownRoot, sessionRoot } from '@shared/protocol'
import { resolveSessionOptions } from '@shared/options'
import { sessionEngine } from '@shared/engines'
import { parseProviderModel } from '@shared/providers'
import { usesChrome } from '@shared/browser-levels'
import { deniedMcpTools, quarantinedMcpTools, resolveActiveMcp } from '@shared/mcp'
import type { McpApproval, Ports, ResolvedTurnConfig, TurnConfig } from '../../ports'
import { spawnRejectedMcpjson } from '../../mcp/mcpjson-spawn-gate'

export function resolveEnableWorkflows(dynamicWorkflows: 'on' | 'off' | undefined): boolean | undefined {
  return dynamicWorkflows === 'on' ? true : dynamicWorkflows === 'off' ? false : undefined
}

type TurnConfigResolverPorts = Pick<Ports, 'settings' | 'projectStore' | 'projectConfig' | 'staging' | 'agent' | 'files'> &
  Partial<Pick<Ports, 'chromeExtension' | 'claudeSkills'>>

const sdkSkillName = (n: string): boolean => n !== '' && n.trim() === n && !/[(),\p{Cc}]/u.test(n) && !n.endsWith('*')

export const REVIEW_BLOCKED_TOOLS: readonly string[] = ['Edit', 'Write', 'NotebookEdit', 'MultiEdit']

export interface TurnMcpInputs {
  approvalOf(projectPath: string): McpApproval
}

export class TurnConfigResolver {
  public constructor(
    private ports: TurnConfigResolverPorts,
    private mcp: TurnMcpInputs
  ) {}

  public effectiveOptions(session: Session, perCall: OptionOverrides = {}): SessionOptions {
    const app = this.ports.settings.getSettings()
    const project = this.ports.projectStore.getProject(session.projectId)?.settings
    const resolved = resolveSessionOptions(sessionEngine(session), {
      app: {
        model: app.model,
        permissionMode: app.permissionMode,
        thinking: app.thinking,
        autoCompactIdle: app.autoCompactIdle,
        autoCompactCeiling: app.autoCompactCeiling,
        codexModel: app.codexModel,
        codexThinking: app.codexThinking,
        antigravityModel: app.antigravityModel,
        antigravityThinking: app.antigravityThinking,
        codexCompactAt: app.codexCompactAt,
        antigravityCompactAt: app.antigravityCompactAt,
        outputStyle: app.outputStyle || undefined
      },
      project,
      session: session.options,
      perCall
    })
    const ephemeral = this.ports.settings.getEphemeralEffort(session.id)
    if (ephemeral && perCall.thinking === undefined) resolved.thinking = ephemeral
    if (session.readOnly === 'review') resolved.permissionMode = 'default'
    return resolved
  }

  public resolveTurnConfig(session: Session, perCall: OptionOverrides): ResolvedTurnConfig {
    const options = this.effectiveOptions(session, perCall)
    const engine = sessionEngine(session)
    if (engine !== 'claude') return this.externalTurnConfig(session, engine, options)
    const root = ownRoot(session)
    const servers = this.ports.projectConfig.listMcpServers(root)
    const configuredMcp = [...new Set(servers.map((s) => s.name))]
    const projectServers = servers.filter((s) => s.scope === 'project').map((s) => s.name)
    const rejectedMcpjson = spawnRejectedMcpjson(projectServers, this.mcp.approvalOf(session.projectPath))
    const migrated = this.ports.projectStore.getProject(session.projectId)?.mcpOverridesMigratedAt
    const legacyDisabled = migrated ? [] : this.ports.projectConfig.readMcpOverrides(root)
    const disabled = [...legacyDisabled, ...(options.mcpOff ?? [])]
    const pluginOff = disabled.filter((n) => n.startsWith('plugin:'))
    const disallowedMcpTools = [
      ...deniedMcpTools([...configuredMcp, ...pluginOff], disabled),
      ...quarantinedMcpTools(configuredMcp),
      ...(session.readOnly === 'review' ? REVIEW_BLOCKED_TOOLS : [])
    ]
    const provider = parseProviderModel(options.model).provider ?? 'anthropic'
    return {
      engine: 'claude',
      model: options.model,
      provider,
      permissionMode: options.permissionMode,
      thinking: options.thinking,
      enableWorkflows:
        options.thinking === 'ultra' || options.thinking === 'max'
          ? true
          : resolveEnableWorkflows(this.ports.projectStore.getProject(session.projectId)?.dynamicWorkflows),
      enableFileCheckpointing: true,
      fallbackModel: options.fallbackModel,
      disallowedMcpTools,
      ...(rejectedMcpjson.length ? { rejectedMcpjson } : {}),
      ...(this.ports.settings.getSettings().claudeAiConnectors === false ? { connectorsOff: true as const } : {}),
      ...this.chromeRoute(session, provider),
      ...this.nextSteps(),
      userMcpServers: {},
      cwd: root,
      additionalDirectories: [this.ports.staging.dir(session.id)],
      extraDirs: session.extraDirs,
      ...this.skills(options, root),
      outputStyle: options.outputStyle,
      fastMode: options.fastMode,
      expectedMcpServers: resolveActiveMcp(configuredMcp, [...disabled, ...rejectedMcpjson])
    }
  }

  private skills(options: SessionOptions, root: string): Pick<TurnConfig, 'skills' | 'skillsOff'> {
    if (!options.skillsOff?.length) return { skills: options.skills }
    const off = new Set(options.skillsOff)
    const known = new Set([...this.ports.files.skillNames(root), ...(this.ports.claudeSkills?.engineSkills(root) ?? [])])
    return { skills: [...known].filter((n) => !off.has(n) && sdkSkillName(n)), skillsOff: [...off].sort() }
  }

  private nextSteps(): { nextStepsOff?: true } {
    return this.ports.settings.getSettings().suggestNextSteps === false ? { nextStepsOff: true } : {}
  }

  private chromeRoute(session: Session, provider: string): { chrome?: true; chromeExtension?: true } {
    const ours = this.chromeExtension(session)
    if (ours.chromeExtension) return ours
    return this.chromeEligible(session, provider) ? { chrome: true } : {}
  }

  private chromeExtension(session: Session): { chromeExtension?: true } {
    const on =
      this.usesChrome(session) &&
      session.readOnly !== 'review' &&
      this.ports.chromeExtension?.known() === true
    return on ? { chromeExtension: true } : {}
  }

  private usesChrome(session: Session): boolean {
    return usesChrome(this.ports.projectStore.getProject(session.projectId), this.ports.settings.getSettings())
  }

  private chromeEligible(session: Session, provider: string): boolean {
    return (
      this.usesChrome(session) &&
      provider === 'anthropic' &&
      session.readOnly !== 'review' &&
      this.ports.agent.claudeAiSignedIn?.() === true
    )
  }

  private externalTurnConfig(session: Session, engine: ExternalEngine, options: SessionOptions): ResolvedTurnConfig {
    return {
      engine,
      model: options.model,
      permissionMode: options.permissionMode,
      thinking: options.thinking,
      ...(options.network !== undefined ? { network: options.network } : {}),
      ...this.nextSteps(),
      ...this.chromeExtension(session),
      disallowedMcpTools: [],
      userMcpServers: {},
      cwd: sessionRoot(session),
      additionalDirectories: this.directories(session),
      fastMode: options.fastMode,
      expectedMcpServers: [],
      ...(options.compactAt !== undefined ? { compactAt: options.compactAt } : {}),
      ...(engine === 'codex' && options.codexSkillsOff?.length ? { codexSkillsOff: options.codexSkillsOff } : {})
    }
  }

  private directories(session: Session): string[] {
    return [this.ports.staging.dir(session.id), ...(session.extraDirs ?? [])]
  }
}
