// An act is offered whenever its island shows, and the booker shows to everyone. This one sits in the signed-in block.
export default function (el) {
  el.addEventListener('culm-act', e => {
    if (e.detail.name !== 'bookVisit') return
    // unanswered (the booker has not mounted): leave it unacknowledged, which reads as not-ready
    if (!document.dispatchEvent(new CustomEvent('fernhill-book', { cancelable: true, detail: e.detail }))) e.preventDefault()
  })
}
