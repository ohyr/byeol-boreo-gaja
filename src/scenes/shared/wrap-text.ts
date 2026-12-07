/**
 * Breaks text into lines no wider than `maxWidth`, as measured by `measure`: between words where
 * it can, and inside a word when the word alone is wider than a line (Korean chat often has few
 * spaces). Past `maxLines` the last line kept ends in an ellipsis.
 */
export function wrapText(text: string, measure: (line: string) => number, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = []
  let line = ''
  const breakLine = () => {
    lines.push(line)
    line = ''
  }

  for (const word of text.trim().split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word
    if (measure(joined) <= maxWidth) {
      line = joined
      continue
    }
    if (line) breakLine()
    if (measure(word) <= maxWidth) {
      line = word
      continue
    }
    // for...of walks code points, so an emoji is never cut in half.
    for (const char of word) {
      if (line && measure(line + char) > maxWidth) breakLine()
      line += char
    }
  }
  if (line || lines.length === 0) breakLine()
  if (lines.length <= maxLines) return lines

  const kept = lines.slice(0, maxLines)
  let last = kept[maxLines - 1] ?? ''
  while (last && measure(`${last}…`) > maxWidth) last = Array.from(last).slice(0, -1).join('')
  kept[maxLines - 1] = `${last}…`
  return kept
}
