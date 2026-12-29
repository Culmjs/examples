// A live row cannot say which row was pressed, so this passes the pressed shipment's number to the page.
export default (el, s, ctx) => {
  addEventListener('click', (e) => {
    const b = e.target.closest('td button')
    if (b) ctx.set('shipment', b.textContent)
  })
}
