"""Render a local-day comparison using the Observatory's archived Radar capture."""
from datetime import datetime, timedelta, timezone
from html import escape
import json
from zoneinfo import ZoneInfo

CAPTURE = '2026-12-25'
LOCAL_DAY = '2026-12-24'
ZONES = {'CA': 'America/Toronto', 'GB': 'Europe/London'}


def clock_rows(countries):
    # Match actual instants, not array offsets. Missing hours must never read as zero.
    series = {c['country']: {p['at']: p.get('traffic') for p in c['hours']} for c in countries}
    start = datetime.fromisoformat(LOCAL_DAY).replace(tzinfo=ZoneInfo(ZONES['CA']))
    rows = []
    for h in range(24):
        moment = (start + timedelta(hours=h)).astimezone(timezone.utc)
        at = moment.strftime('%Y-%m-%dT%H:00:00Z')
        row = {'at': at}
        for code, zone in ZONES.items():
            value = series.get(code, {}).get(at)
            if type(value) not in (float, int) or not 0 <= value <= 100:
                break
            local = moment.astimezone(ZoneInfo(zone))
            row[code] = {'pct': f'{value:.1f}', 'clock': f'{local:%H:%M} · Dec {local.day}'}
        else:
            rows.append(row)
    return rows


def render_clock(web):
    sample = json.loads((web / 'data/archive' / (CAPTURE + '.json')).read_text())
    rows = clock_rows(sample['network']['countries'])
    if sample.get('day') != CAPTURE or len(rows) != 24:
        raise ValueError('Check the pinned 24-hour traffic comparison against the opening capture')
    start = rows[5]
    bars = []
    for code, label in [('CA', 'Canada'), ('GB', 'UK')]:
        reading = start[code]
        bars.append(f'<div id="clock-{code}"><div><b>{label}</b><span>{reading["clock"]}</span>'
                    f'<strong>{reading["pct"]}%</strong></div>'
                    f'<div class="clock-track"><i style="width:{reading["pct"]}%"></i></div></div>')
    winner = 'UK' if float(start['GB']['pct']) > float(start['CA']['pct']) else 'Canada'
    return f'''<section id="traffic-clock" aria-label="Christmas Eve internet traffic"
 data-readings="{escape(json.dumps(rows, separators=(',', ':'), ensure_ascii=False))}">
  <div class="clock-chart">
    <p class="eyebrow">Internet traffic · 24 Dec 2026 in Toronto</p>
    <div aria-live="polite" aria-atomic="true">
      <h2 id="clock-answer">{winner} closer to its peak</h2>
      {''.join(bars)}
    </div>
  </div>
  <div class="clock-controls">
    <div id="clock-switch" role="group" aria-label="Toronto time" hidden>
      <button type="button" data-hour-index="5" aria-pressed="true">5 am Toronto</button>
      <button type="button" data-hour-index="22" aria-pressed="false">10 pm Toronto</button>
    </div>
    <label hidden>Toronto time <output for="clock-slider">05:00</output>
      <input id="clock-slider" type="range" min="0" max="23" value="5" step="1">
    </label>
    <p>100% is each country’s own weekly high. Times are local to Toronto and London.</p>
    <a id="clock-week" href="?day={CAPTURE}&amp;hour={start['at']}#network">See this hour on the weekly chart ↓</a>
    <small>Adapted from <a href="https://radar.cloudflare.com/">Cloudflare Radar</a> ·
      <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a> ·
      <a href="./data/archive/{CAPTURE}.json">Snapshot</a></small>
  </div>
</section>'''
