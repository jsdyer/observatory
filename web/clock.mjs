// A self-contained comparison of two series from the pinned Christmas capture.
const clock = document.querySelector('#traffic-clock')
const hours = JSON.parse(clock.dataset.readings)
const controls = clock.querySelectorAll('[data-hour-index]')
const slider = clock.querySelector('input')
const link = clock.querySelector('#clock-week')
const url = new URL(link.href)
function show(index) {
  const hour = hours[index]
  const lead = Number(hour.GB.pct) - Number(hour.CA.pct)
  clock.querySelector('#clock-answer').textContent = lead === 0 ? 'Equally close to peak' :
    (lead > 0 ? 'UK' : 'Canada') + ' closer to its peak'
  for (const country of ['CA', 'GB']) {
    const row = clock.querySelector('#clock-' + country)
    const {pct, clock: stamp} = hour[country]
    row.querySelector('strong').textContent = pct + '%'
    row.querySelector('span').textContent = stamp
    row.querySelector('i').style.width = pct + '%'
  }
  for (const button of controls) {
    const active = Number(button.dataset.hourIndex) === index
    button.setAttribute('aria-pressed', String(active))
    button.toggleAttribute('data-coolcode-action', !active)
  }
  const when = hour.CA.clock.slice(0,5)
  clock.querySelector('output').value = when
  slider.value = index
  slider.setAttribute('aria-valuetext', when + ' Toronto time')
  url.searchParams.set('hour', hour.at)
  link.href = url.href
}
slider.oninput = () => show(slider.valueAsNumber)
for (const button of controls) button.onclick = () => show(Number(button.dataset.hourIndex))
show(5)
clock.querySelector('label').hidden = clock.querySelector('#clock-switch').hidden = false
