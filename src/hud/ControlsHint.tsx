const CONTROLS: readonly { keys: readonly string[]; label: string }[] = [
  { keys: ['W', 'A', 'S', 'D'], label: '이동 (방향키도 가능)' },
  { keys: ['Shift'], label: '달리기' },
  { keys: ['Space'], label: '점프' },
  { keys: ['드래그'], label: '시점 회전' },
  { keys: ['휠'], label: '확대 · 축소' },
]

/** Always-visible key guide in the corner. */
export function ControlsHint() {
  return (
    <aside className="rounded-xl border bg-card/80 px-4 py-3 text-xs text-card-foreground shadow-lg backdrop-blur">
      <ul className="flex flex-col gap-1.5">
        {CONTROLS.map((control) => (
          <li key={control.label} className="flex items-center gap-2">
            <span className="flex gap-1">
              {control.keys.map((key) => (
                <kbd key={key} className="rounded-md border bg-secondary px-1.5 py-0.5 font-sans text-[0.7rem] font-semibold">
                  {key}
                </kbd>
              ))}
            </span>
            <span className="text-muted-foreground">{control.label}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}
