// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const BOARD_TOPIC_SYMBOLS = [
  'smartphone', 'tablet', 'laptop', 'monitor', 'tv', 'watch', 'keyboard', 'mouse', 'printer', 'camera', 'headphones',
  'mic', 'volume-2', 'wifi', 'bluetooth', 'battery-charging', 'plug', 'cpu', 'hard-drive', 'usb',
  'code', 'terminal', 'braces', 'file-code', 'git-branch', 'git-merge', 'database', 'server', 'cloud', 'webhook',
  'container', 'package', 'blocks', 'puzzle', 'workflow', 'network', 'variable', 'app-window', 'bot', 'brain',
  'file-text', 'folder', 'book-open', 'notebook-pen', 'pencil', 'highlighter', 'type', 'languages', 'quote',
  'list-checks', 'clipboard-list', 'paperclip', 'archive', 'bookmark', 'newspaper', 'signature',
  'palette', 'paintbrush', 'image', 'layout-dashboard', 'panels-top-left', 'sun', 'moon', 'sparkles', 'shapes',
  'ruler', 'crop', 'wand-sparkles', 'scan', 'component', 'layers', 'square-dashed',
  'user', 'users', 'message-square', 'messages-square', 'mail', 'bell', 'megaphone', 'phone', 'hand', 'handshake',
  'heart', 'star', 'thumbs-up', 'accessibility', 'baby',
  'chart-column', 'chart-line', 'trending-up', 'table', 'calculator', 'gauge', 'activity', 'sigma', 'percent',
  'chart-gantt', 'kanban', 'list-ordered',
  'shield', 'lock', 'key-round', 'fingerprint', 'scan-face', 'siren', 'file-lock', 'user-check',
  'rocket', 'flag', 'map', 'route', 'milestone', 'hammer', 'wrench', 'sliders-horizontal', 'flask-conical',
  'microscope', 'lightbulb', 'briefcase', 'calendar', 'hourglass', 'trophy', 'gift', 'graduation-cap', 'scale',
  'construction', 'recycle',
  'zap', 'refresh-cw', 'download', 'upload', 'search', 'link', 'trash-2', 'brush-cleaning', 'arrow-left-right',
  'maximize', 'move', 'replace', 'split', 'merge',
  'credit-card', 'wallet', 'receipt', 'shopping-cart', 'store', 'coins', 'banknote', 'tag', 'ticket', 'landmark',
  'house', 'building-2', 'plane', 'car', 'truck', 'train-front', 'leaf', 'tree-pine', 'flower', 'mountain', 'waves',
  'umbrella', 'flame', 'snowflake', 'coffee', 'utensils', 'dumbbell', 'music', 'film', 'gamepad-2', 'dice-5',
  'paw-print', 'stethoscope', 'pill'
] as const

export type BoardTopicSymbol = (typeof BOARD_TOPIC_SYMBOLS)[number]

export const BOARD_TOPIC_FALLBACK_SYMBOL: BoardTopicSymbol = 'tag'

export const isBoardTopicSymbol = (name: string): name is BoardTopicSymbol =>
  (BOARD_TOPIC_SYMBOLS as readonly string[]).includes(name)

export const boardTopicSymbol = (name: string | undefined): BoardTopicSymbol =>
  name !== undefined && isBoardTopicSymbol(name) ? name : BOARD_TOPIC_FALLBACK_SYMBOL
