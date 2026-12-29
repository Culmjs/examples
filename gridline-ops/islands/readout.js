// Shows each slider's number beside its label, because a range field has no reading of its own.
export default function mount(el) {
  for (const range of el.querySelectorAll('input[type=range]')) {
    const out = range.closest('div').querySelector('p')
    const show = () => (out.textContent = range.value + '%')
    range.addEventListener('input', show)
    show()
  }
}
