// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import {
  CHANNELS,
  type ChangesApi,
  type ReviewApi,
  type ReviewChanges,
  type TimeMachineApi,
  type TimelinePush,
  type VcsApi
} from '@shared/protocol'
import { command, listen } from './command'

export const changesBridge: ChangesApi & VcsApi & ReviewApi & TimeMachineApi = {
  getChanges: command('getChanges'),
  gitBranch: command('gitBranch'),
  listBranches: command('listBranches'),
  getBranchChanges: command('getBranchChanges'),
  getBranchTipChanges: command('getBranchTipChanges'),
  recapChanges: command('recapChanges'),
  watchChanges: command('watchChanges'),
  unwatchChanges: command('unwatchChanges'),
  gitLog: command('gitLog'),
  gitCommitChanges: command('gitCommitChanges'),
  gitFileLog: command('gitFileLog'),
  listBranchesAt: command('listBranchesAt'),
  diffFileWithBranch: command('diffFileWithBranch'),
  readFileAtRef: command('readFileAtRef'),

  openReviewWindow: command('openReviewWindow'),
  reviewWindowReady: command('reviewWindowReady'),
  readReviewFile: command('readReviewFile'),
  saveReviewViewPrefs: command('saveReviewViewPrefs'),
  onReviewChanges: listen<ReviewChanges>(CHANNELS.reviewChanges),

  probeVcsCapabilities: command('probeVcsCapabilities'),
  draftCommitMessage: command('draftCommitMessage'),
  trackFiles: command('trackFiles'),
  ignoreFiles: command('ignoreFiles'),
  commitChanges: command('commitChanges'),
  pushBranch: command('pushBranch'),
  runPushFix: command('runPushFix'),
  createPr: command('createPr'),
  draftPr: command('draftPr'),
  listPrParticipants: command('listPrParticipants'),

  enterTimeMachine: command('enterTimeMachine'),
  leaveTimeMachine: command('leaveTimeMachine'),
  readTimelinePointDiff: command('readTimelinePointDiff'),
  readTimelineFile: command('readTimelineFile'),
  requestPointGloss: command('requestPointGloss'),
  onTimeline: listen<TimelinePush>(CHANNELS.timeline)
}
