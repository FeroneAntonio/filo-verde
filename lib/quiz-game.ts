import { findSignalSpans, type SignalSpan } from "./ad-check.ts"
import type { QuizItem } from "./content.ts"

export function fragmentSpans(item: QuizItem): readonly (readonly SignalSpan[])[] {
  const spans = findSignalSpans(item.text, item.kind)
  let start = 0
  let next = 0
  const byFragment = item.fragments.map((text) => {
    const end = start + text.length
    const here = []
    while (next < spans.length && spans[next].start < end) {
      const span = spans[next++]
      if (span.start < start || span.end > end) throw new Error(`Segnale diviso tra frammenti: ${item.id} · ${span.id}`)
      here.push(span)
    }
    start = end
    return here
  })
  if (next !== spans.length) throw new Error(`Segnale fuori dai frammenti: ${item.id}`)
  return byFragment
}

export function scoreAd(item: QuizItem, selected: ReadonlySet<number>) {
  const fragments = fragmentSpans(item)
  const all = new Set(fragments.flatMap((spans) => spans.map(({ id }) => id)))
  const found = new Set<string>()
  const extra: number[] = []
  for (const index of selected) {
    const spans = fragments[index] ?? []
    if (!spans.length) extra.push(index)
    for (const { id } of spans) found.add(id)
  }
  const recognized = item.risky ? found.size > 0 : selected.size === 0
  return {
    found: [...found],
    missed: [...all].filter((id) => !found.has(id)),
    extra,
    recognized,
    points: item.risky ? found.size : Number(recognized),
  }
}

export function maxPoints(items: readonly QuizItem[]) {
  return items.reduce((total, item) => total + (item.risky
    ? new Set(findSignalSpans(item.text, item.kind).map(({ id }) => id)).size : 1), 0)
}
