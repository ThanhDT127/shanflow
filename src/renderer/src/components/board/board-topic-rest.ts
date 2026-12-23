// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
function fade(area: HTMLElement, topicId: string | undefined): void {
  for (const card of area.querySelectorAll<HTMLElement>('.bd-card'))
    card.toggleAttribute('data-away', topicId !== undefined && card.dataset['topic'] !== topicId)
}

const rest = (e: React.SyntheticEvent<HTMLElement>): void =>
  fade(e.currentTarget, (e.target as Element).closest('.bd-on')?.closest<HTMLElement>('.bd-card')?.dataset['topic'])

const leave = (e: React.SyntheticEvent<HTMLElement>): void => fade(e.currentTarget, undefined)

export const FADE_OTHER_TOPICS = { onPointerOver: rest, onFocus: rest, onPointerLeave: leave, onBlur: leave }
