// ticks the logbook of this browser when a panel on the page shows a finished lesson: the server names its heading ticked<lesson>
const KEY = 'starling-log'
export default function () {
  const watch = new MutationObserver(() => look())
  const roots = new Set()
  const look = () => {
    for (const root of roots) {
      const lesson = root.querySelector('[data-id^="ticked"]')?.dataset.id.slice(6)
      if (!lesson) continue
      try {
        const v = JSON.parse(localStorage.getItem(KEY)) || []
        if (!v.includes(lesson)) localStorage.setItem(KEY, JSON.stringify([...v, lesson]))
      } catch {}
    }
  }
  const hear = e => {
    const root = e.detail.view && e.detail.el.firstElementChild?.shadowRoot
    if (!root || roots.has(root)) return
    roots.add(root)
    watch.observe(root, { childList: true, subtree: true })
    look()
  }
  document.addEventListener('culm:surface', hear)
  return () => {
    watch.disconnect()
    document.removeEventListener('culm:surface', hear)
  }
}
