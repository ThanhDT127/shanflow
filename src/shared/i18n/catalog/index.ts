// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Locale } from '../locales'
import enChrome from './en/chrome.json'
import enCommon from './en/common.json'
import enComposer from './en/composer.json'
import enFiles from './en/files.json'
import enMain from './en/main.json'
import enReview from './en/review.json'
import enSchedules from './en/schedules.json'
import enSettings from './en/settings.json'
import enShortcuts from './en/shortcuts.json'
import enThread from './en/thread.json'
import enBoard from './en/board.json'
import enBoardItem from './en/board-item.json'
import enBoardSettings from './en/board-settings.json'
import enBoardPicker from './en/board-picker.json'
import viChrome from './vi/chrome.json'
import viCommon from './vi/common.json'
import viComposer from './vi/composer.json'
import viFiles from './vi/files.json'
import viMain from './vi/main.json'
import viReview from './vi/review.json'
import viSchedules from './vi/schedules.json'
import viSettings from './vi/settings.json'
import viShortcuts from './vi/shortcuts.json'
import viThread from './vi/thread.json'
import viBoard from './vi/board.json'
import viBoardItem from './vi/board-item.json'
import viBoardSettings from './vi/board-settings.json'
import viBoardPicker from './vi/board-picker.json'

const EN = {
  common: enCommon,
  chrome: enChrome,
  thread: enThread,
  composer: enComposer,
  settings: enSettings,
  review: enReview,
  files: enFiles,
  schedules: enSchedules,
  shortcuts: enShortcuts,
  main: enMain,
  board: enBoard,
  'board-item': enBoardItem,
  'board-settings': enBoardSettings,
  'board-picker': enBoardPicker
}

const VI: Record<Namespace, Record<string, string>> = {
  common: viCommon,
  chrome: viChrome,
  thread: viThread,
  composer: viComposer,
  settings: viSettings,
  review: viReview,
  files: viFiles,
  schedules: viSchedules,
  shortcuts: viShortcuts,
  main: viMain,
  board: viBoard,
  'board-item': viBoardItem,
  'board-settings': viBoardSettings,
  'board-picker': viBoardPicker
}

type EnCatalog = typeof EN
export type Namespace = keyof EnCatalog
export type MessageKey = { [N in Namespace]: `${N}.${keyof EnCatalog[N] & string}` }[Namespace]
export type Messages = Readonly<Record<string, string>>
export type Catalogs = Readonly<Record<Locale, Messages>>

export const NAMESPACES = Object.keys(EN) as Namespace[]

function flatten(bundle: Record<Namespace, Record<string, string>>): Messages {
  return Object.fromEntries(
    NAMESPACES.flatMap((ns) => Object.entries(bundle[ns]).map(([key, message]) => [`${ns}.${key}`, message]))
  )
}

export const catalogs: Catalogs = { en: flatten(EN), vi: flatten(VI) }
