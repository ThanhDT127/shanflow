// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BridgeFn, DictationApi } from '@shared/protocol'
import { command } from './command'

export const dictationCommands: { [K in keyof DictationApi]: BridgeFn<K> } = {
  getDictationModel: command('getDictationModel'),
  downloadDictationModel: command('downloadDictationModel'),
  cancelDictationDownload: command('cancelDictationDownload'),
  removeDictationModel: command('removeDictationModel'),
  askMicrophone: command('askMicrophone'),
  openMicrophoneSettings: command('openMicrophoneSettings'),
  startDictation: command('startDictation'),
  dictationAudio: command('dictationAudio'),
  stopDictation: command('stopDictation'),
  cancelDictation: command('cancelDictation')
}
