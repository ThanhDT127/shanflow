// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ipcRenderer } from 'electron'
import { CHANNELS, type PtyData, type PtyInput, type SmartRunApi, type TerminalApi } from '@shared/protocol'
import { command, listen } from './command'

export const terminalBridge: TerminalApi & SmartRunApi = {
  openTerminal: command('openTerminal'),
  closeTerminal: command('closeTerminal'),
  listTerminals: command('listTerminals'),
  renameTerminal: command('renameTerminal'),
  attachTerminal: command('attachTerminal'),
  terminalSnapshot: command('terminalSnapshot'),
  terminalCommand: command('terminalCommand'),
  onPtyData: listen<PtyData>(CHANNELS.ptyData),
  sendPtyInput(msg: PtyInput) {
    ipcRenderer.send(CHANNELS.ptyInput, msg)
  },

  listSmartRuns: command('listSmartRuns'),
  createSmartRun: command('createSmartRun'),
  typeSmartRun: command('typeSmartRun'),
  smartRunFolders: command('smartRunFolders'),
  updateSmartRun: command('updateSmartRun'),
  deleteSmartRun: command('deleteSmartRun'),
  reanalyzeSmartRun: command('reanalyzeSmartRun'),
  runSmartRun: command('runSmartRun'),
  stopSmartRun: command('stopSmartRun'),
  restartSmartRun: command('restartSmartRun'),
  steerSmartRun: command('steerSmartRun'),
  answerSmartRun: command('answerSmartRun')
}
