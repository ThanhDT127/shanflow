// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentsApi, BridgeFn, CommandsApi, MessagingApi, NestingApi, ScheduleApi } from '@shared/protocol'
import { command } from './command'

type MessagingBridge = CommandsApi & AgentsApi & MessagingApi & NestingApi & ScheduleApi

export const messagingCommands: { [K in keyof MessagingBridge]: BridgeFn<K> } = {
  listCommands: command('listCommands'),
  listAgents: command('listAgents'),
  answerDisambiguation: command('answerDisambiguation'),
  answerSendConfirm: command('answerSendConfirm'),
  retractSend: command('retractSend'),
  setSendTrust: command('setSendTrust'),
  answerStartSessions: command('answerStartSessions'),
  listSchedules: command('listSchedules'),
  saveSchedule: command('saveSchedule'),
  deleteSchedule: command('deleteSchedule'),
  setScheduleEnabled: command('setScheduleEnabled'),
  runScheduleNow: command('runScheduleNow'),
  answerScheduleProposal: command('answerScheduleProposal'),
  detachSession: command('detachSession'),
  deliverInbound: command('deliverInbound'),
  declineInbound: command('declineInbound'),
  setQueuePaused: command('setQueuePaused'),
  removeQueued: command('removeQueued'),
  sendQueuedNow: command('sendQueuedNow'),
  reorderQueue: command('reorderQueue'),
  markRead: command('markRead'),
  getChatHistory: command('getChatHistory'),
  listConversations: command('listConversations')
}
