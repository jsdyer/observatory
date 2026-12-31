"""Test the built app at a project URL, including archive loss and phone sizes."""
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import shutil
import tempfile
import os
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page, url, screenshots, width, live=False):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(12000)
    if not live:
        # The bundled release is an immutable fixture, so exercise its UTC
        # freshness boundary independently of the date CI happens to run.
        checked=json.loads((ROOT/'web/data/latest.json').read_text())['checked']
        captured=datetime.fromisoformat(checked.replace('Z','+00:00'))
        page.clock.set_fixed_time(captured)
    page.goto(url,wait_until='domcontentloaded')
    loc=page.locator
    expect(loc('#day')).to_be_enabled()
    expect(loc('#notice')).to_be_empty()
    page.screenshot(path=screenshots/f'hero-{width}.png')
    expect(loc('#clock-answer')).to_have_text('UK closer to its peak')
    expect(loc('#clock-GB')).to_contain_text('78.2%')
    expect(loc('[data-hour-index="5"]')).not_to_have_attribute('data-coolcode-action','')
    loc('[data-hour-index="22"]').click()
    expect(loc('#clock-answer')).to_have_text('Canada closer to its peak')
    expect(loc('#clock-CA')).to_contain_text('65.8%')
    expect(loc('#clock-GB')).to_contain_text('03:00 · Dec 25')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    loc('#clock-week').click()
    expect(loc('#reading')).to_contain_text('65.8')
    expect(loc('#same-hour .clocks')).to_contain_text('22:00')
    page.goto(url)
    expect(loc('#day')).to_be_enabled()
    assert 'stocking' not in loc('#resolved').inner_text()
    loc('#slash').click()
    assert 'stocking' in loc('#resolved').inner_text()
    loc('#example').select_option(index=1)
    assert loc('#resolved').inner_text()=='/planetpapers/planets/11-com-b/'
    expect(loc('#replay')).to_contain_text('13 fewer')
    def chapter(value):
        page.evaluate('(s)=>location.hash=s',value)
        expect(loc(value)).to_be_visible()
        expect(loc('#chapter')).to_have_value(value)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,value)
    chapter('#checks')
    loc('#unit').select_option('527')
    expect(loc('#replay')).to_contain_text('6,851')
    loc('.ticks button').nth(1).click()
    expect(loc('#one-run')).to_contain_text('code change')
    loc('#stream').select_option('builds')
    loc('[data-hour="8"]').click()
    expect(loc('#hour')).to_contain_text('08:00')
    chapter('#delivery')
    loc('#rounds').press('End')
    expect(loc('#round-count')).to_contain_text('50 ×')
    loc('#file').select_option(index=1)
    chapter('#robots')
    loc('#job').select_option(index=1)
    expect(loc('#job-chart')).to_contain_text('names')
    chapter('#network')
    expect(loc('#same-hour')).to_contain_text('Halifax')
    expect(loc('#same-hour')).to_contain_text('Did Christmas stand out?')
    expect(loc('.hour-row')).to_have_count(7)
    loc('#busy').click()
    loc('#country').select_option('GB')
    loc('#measure').select_option('ipv6')
    loc('#quiet').click()
    expect(loc('#reading')).to_contain_text('Canada')
    page.screenshot(path=screenshots/f'rhythm-{width}.png')
    chapter('#database')
    loc('#visits').press('End')
    expect(loc('#bill')).to_contain_text('250,000')
    chapter('#attention')
    for action in ['start','long','jump']:
        loc(f'[data-reading-action={action}]').click()
    expect(loc('.rd-answer')).to_contain_text('never appeared')
    loc('[data-reading-action=stop]').click()
    chapter('#changes')
    loc('#query').fill('Care Compass')
    expect(loc('#matches')).to_contain_text('Care Compass')
    expect(loc('#matches a')).to_have_attribute('href', '/updates/#carecompass')
    loc('#query').fill('switchboard')
    expect(loc('#matches a')).to_have_attribute('href', '/updates/#switchboard')
    loc('#query').fill('<img onerror=1>')
    expect(loc('#found')).to_contain_text('No matching tools')
    chapter('#archive')
    expect(loc('#records')).to_contain_text('Monitor runs')
    loc('#metric').select_option('monitor')
    expect(loc('#trend')).to_contain_text('seven days')
    page.goto(url+'?day=2026-12-25#changes')
    expect(loc('#day')).to_have_value('2026-12-25')
    expect(loc('#changes')).to_be_visible()
    assert not errors,errors
    if live: return
    page.clock.set_fixed_time(captured+timedelta(hours=49))
    page.goto(url)
    expect(loc('#notice')).to_have_text('The latest snapshot is more than two days old.')
    page.goto(url+'?day=2026-12-25#changes')
    studies='**/robotwatch/data/studies.json'
    catalog=dict(version=1,airport=dict(date='2026-01-01',listed=40,unlisted=50),cards=24,days=[])
    page.route(studies,lambda r:r.fulfill(json=catalog))
    chapter('#experiments')
    expect(loc('#study-summary')).to_contain_text('first public readings')
    loc('#study-question').select_option(index=5)
    expect(loc('#study-hint')).to_contain_text('Robots.txt')
    loc('#experiments').screenshot(path=screenshots/f'crawler-wait-{width}.png')
    cards=dict(requests=84,distinct=24)
    groups=dict(listed=dict(requests=0,distinct=0),unlisted=cards,links=cards,map=cards,both=cards,
                forward=dict(cards,order=72),reverse=dict(cards,order=None))
    catalog['days']=[dict(day='2026-01-'+str(n).zfill(2),partial=True,sampled=True,edition='2025-12-29',
        bots=[dict(family='Sample',groups=groups),dict(family='Other',groups=dict(unlisted=cards))])
        for n in range(1,15) if n!=4]
    page.reload()
    expect(loc('#study-bars button')).to_have_count(14)
    expect(loc('#study-summary')).to_contain_text('13 of 13 with both counts')
    expect(loc('#study-focus')).to_contain_text('Sampled')
    loc('#study-bars button').nth(3).click()
    expect(loc('#study-focus')).to_contain_text('No study day')
    loc('#study-bars button').nth(3).press('ArrowRight')
    expect(loc('#study-focus')).to_contain_text('48.0%')
    loc('#experiments').screenshot(path=screenshots/f'crawler-{width}.png')
    loc('#study-name').select_option('Other')
    expect(loc('#study-focus')).to_contain_text('No public count')
    loc('#study-name').select_option('Sample')
    loc('#study-question').select_option(index=1)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    loc('#study-question').select_option(index=2)
    expect(loc('#study-focus')).to_contain_text('72% in list order')
    loc('#study-end').select_option('2026-01-02')
    expect(loc('#study-bars button')).to_have_count(2)
    page.unroute(studies)
    page.route(studies,lambda r:r.abort())
    page.reload()
    expect(loc('#study-retry')).to_be_visible()
    # A visitor can explore all six questions before or after the release.
    behaviour='**/data/behaviour.json'
    packet=dict(version=1,caseReady=False,days=[])
    page.route(behaviour,lambda r:r.fulfill(json=packet))
    chapter('#behaviour')
    expect(page.locator('#bh-status')).to_contain_text('first public day')
    expect(page.locator('#bh-case-link[href]')).to_have_count(0)
    page.click('#bh-example')
    expect(page.locator('#bh-example-banner')).to_be_visible()
    expect(page.locator('#bh-values')).to_contain_text('Complete gap')
    page.select_option('#bh-flag',index=2)
    expect(page.locator('#bh-directory')).to_have_value('gamblingregulatorwatch')
    page.select_option('#bh-flag',index=4)
    expect(page.locator('#bh-values')).to_contain_text('Wide gap')
    page.locator('#bh-tabs button[value="return"]').click()
    expect(page.locator('#bh-values')).to_contain_text('1 day 2 hr 23 min')
    page.locator('#bh-tabs button[value="formats"]').click()
    expect(page.locator('#bh-values')).to_contain_text('Downloads')
    for button in page.locator('#bh-tabs button').all():
        button.click()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    expect(page.locator('#bh-values')).to_contain_text('median gap')
    page.locator('#bh-values button').first.press('End')
    expect(page.locator('.bh-clock [aria-live=polite]').first).to_contain_text('23:00 UTC')
    page.click('#bh-example')
    expect(page.locator('#bh-values')).to_be_empty()
    packet['caseReady']=True
    packet['days']=[dict(day='2000-01-01',previous=False,sampled=True,partial=True,races=[],bots=[
        dict(family='Sample',requests=1000,bytes=5000,redirects=None,success=800,formats={},directories={},
             feeds=dict(latest=dict(checks=48,median=30,bins=[None]*24)))])]
    page.reload()
    expect(page.locator('#bh-case-link')).to_be_visible()
    page.locator('#bh-tabs button[value="feeds"]').click()
    expect(page.locator('#bh-values')).to_contain_text('Hourly counts withheld')
    expect(page.locator('#bh-values')).to_contain_text('48 checks')
    page.locator('#bh-tabs button[value="efficiency"]').click()
    expect(page.locator('#bh-values')).to_contain_text('No public count')
    expect(page.locator('#bh-values')).to_contain_text('80.0%')
    sample=packet['days'][0]['bots'][0]
    sample['feeds']['latest']['groups']=[0,12,12,12,12,0]
    sample['redirectBand']=1
    page.reload()
    page.locator('#bh-tabs button[value="feeds"]').click()
    expect(page.locator('#bh-values')).to_contain_text('per 4-hour block')
    expect(page.locator('.bh-hours button')).to_have_count(6)
    page.locator('.bh-hours button').first.press('End')
    expect(page.locator('#bh-values')).to_contain_text('20:00–24:00 UTC')
    page.locator('#bh-tabs button[value="efficiency"]').click()
    expect(page.locator('#bh-values')).to_contain_text('10% to under 20%')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    check_patterns(page.context.browser,url,screenshots,width)
    # Exercise a future feed without manufacturing any published measurements.
    partial=json.loads((ROOT/'web/data/latest.json').read_text())
    partial['partial']=True
    partial.pop('monitor')
    partial['sources']['monitor'].update(status='missing',checked=None)
    partial['robots']['days']=[dict(day='2026-12-25',requests=120,bytes=1400000,ownRequests=60,
        missing=None,large=40,families=3,partial=True,sampled=True)]
    pattern='**/radarscope/data/observatory/archive/*.json'
    page.route(pattern,lambda r:r.fulfill(json=partial))
    page.goto(url+'#robots')
    page.reload()
    expect(loc('#bot-stats')).to_contain_text('50%')
    expect(loc('#bot-stats')).to_contain_text('Watched file requests')
    expect(loc('#notice')).to_contain_text('missing')
    expect(loc('#stream')).to_have_value('builds')
    expect(loc('#starts')).to_contain_text('Seven days ending')
    page.unroute(pattern)
    series='**/radarscope/data/observatory/history.json'
    page.route(series,lambda r:r.fulfill(json=dict(days=[
        dict(day='2026-12-22',tools=537),
        dict(day='2026-12-24',tools=0),
        dict(day='2026-12-25',tools=538)])))
    page.goto(url+'?day=2026-12-25#archive')
    expect(loc('.daily button')).to_have_count(4)
    loc('.daily .unavailable').click()
    expect(loc('#point')).to_contain_text('No capture')
    loc('.daily button').first.click()
    expect(loc('#point a')).to_have_attribute('href','?day=2026-12-22#archive')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.unroute(series)
    page.route('**/radarscope/data/**',lambda r:r.abort())
    page.goto(url+'?day=2026-01-55#delivery')
    expect(loc('#notice')).to_contain_text('bundled')
    expect(loc('#notice')).to_contain_text('unavailable')
    expect(loc('#size')).to_contain_text('smaller')
    assert not errors,errors


def check_patterns(browser, url, screenshots, width):
    page=browser.new_page(viewport={'width':width,'height':940})
    page.set_default_timeout(9000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    feed='**/robotwatch/data/patterns.json'
    packet=dict(version=1,days=[],cases=[])
    item=dict(id='2032-01-13-http-shapbot',day='2032-01-13',family='ShapBot',sampled=True,partial=False,
              requests=4000,missing=1200,redirects=40,peak=1800,bins=[1000,3000]+[0]*94,
              gap=dict(unique=190,paired=45),top=None,reasons=['gap','missing'])
    http=dict(version=1,cases=[item,dict(item, id='2032-01-13-http-googlebot',family='Googlebot',
              gap=None,missing=0,peak=2500,reasons=['burst'])])
    case_requests=[]
    def serve_http(route):
        case_requests.append(route.request.url)
        assert not route.request.header_value('Referer')
        route.fulfill(json=http)
    page.route('**/robotwatch/data/http-cases.json',serve_http)
    opens=dict(version=1,cases=[dict(day='2032-01-13',opens=125,networks=70,
        tools=[dict(tool='demo-one',opens=60),dict(tool='demo-two',opens=45),dict(tool='demo-three',opens=20)],
        bins=[0]*8+[70,40,None]+[0]*13)])
    def serve_opens(route):
        assert not route.request.header_value('Referer')
        route.fulfill(json=opens)
    page.route('**/robotwatch/data/distributed-cases.json',serve_opens)
    requests=[]
    def serve(route):
        requests.append(route.request.url)
        assert not route.request.header_value('Referer')
        route.fulfill(json=packet)
    page.route(feed,serve)
    # Synthetic future dates exercise the release gate without changing public inputs.
    page.clock.set_fixed_time(datetime(2032,1,15,12,tzinfo=timezone.utc))
    page.goto(url+'#robots')
    expect(page.locator('#robots')).to_be_visible()
    assert not requests and not case_requests
    if width<=825:
        page.select_option('#chapter','#patterns')
    else:
        page.click('#menu a[href="#patterns"]')
    loc=page.locator
    expect(loc('#pt-status')).to_contain_text('first released')
    expect(loc('#pt-links a')).to_have_count(0)
    wave=loc('#pt-distributed')
    expect(wave).to_contain_text('125 flagged opens across 70 networks')
    expect(wave).to_contain_text('demo-one')
    expect(wave.locator('#pt-distributed-chart a')).to_have_attribute('href','/robotwatch/cases/2032-01-13-distributed-opens/')
    wave.get_by_role('button',name='By hour').click()
    expect(wave).to_contain_text('08:00')
    expect(wave).to_contain_text('15 opens withheld')
    opens['cases'][0]['day']='2032-01-14'
    page.click('#pt-distributed-retry')
    expect(loc('#pt-distributed-status')).to_contain_text('Keeping')
    expect(wave.locator('a[href*="2032-01-14"]')).to_have_count(0)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    expect(loc('#pt-http figure.http-case')).to_be_visible()
    expect(loc('.http-caption a')).to_have_attribute('href','/robotwatch/cases/2032-01-13-http-shapbot/')
    expect(loc('.hc-result')).to_have_text('/salmonlines/12345-67/')
    loc('#pt-http').get_by_role('button',name='After redirect').press('Enter')
    expect(loc('.hc-result')).to_have_text('/salmonlines/series/12345-67/')
    loc('.hc-time').press('Home')
    expect(loc('.hc-reading')).to_contain_text('1,000 requests')
    loc('#pt-http').get_by_role('button',name='Jump to peak').click()
    expect(loc('.hc-time')).to_have_value('1')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    loc('#pt-http').screenshot(path=screenshots/f'http-cases-{width}.png')
    page.select_option('#http-family','Googlebot')
    expect(loc('#http-choice')).to_have_value('2032-01-13-http-googlebot')
    page.select_option('#http-trigger','gap')
    expect(loc('#http-family')).to_have_value('')
    expect(loc('#http-choice')).to_have_value('2032-01-13-http-shapbot')
    assert len(case_requests)==1
    page.click('#pt-demo')
    expect(loc('#pt-http')).to_be_hidden()
    expect(wave).to_be_hidden()
    expect(loc('#pt-http a[href^="/robotwatch/cases/"]')).to_have_count(0)
    expect(loc('#pt-banner')).to_be_visible()
    expect(loc('#pt-days button')).to_have_count(14)
    page.click('#pt-days .pt-missing')
    expect(loc('#pt-detail')).to_contain_text('No archive')
    page.locator('#pt-days button').nth(4).press('ArrowRight')
    expect(loc('#pt-detail')).to_contain_text('2000-01-06')
    page.select_option('#pt-kind','split')
    page.select_option('#pt-family','Kite')
    expect(loc('#pt-detail')).to_contain_text('Wren and Kite')
    page.locator('#pt-detail button').first.click()
    expect(loc('#pt-detail')).to_contain_text('2000-01-02')
    expect(loc('#pt-days button').nth(1)).to_be_focused()
    page.select_option('#pt-end','2000-01-03')
    expect(loc('#pt-days button')).to_have_count(3)
    for kind,name in [('continuous','Swift'),('pauses','Pipit'),('render','Finch and Finch-render'),
                      ('backoff','Robin'),('batches','Skylark'),('cutoff','Heron'),('redirect','Owl'),
                      ('outside','Osprey'),('clock','Kestrel'),('focus','Merlin'),('self','Example checks')]:
        page.select_option('#pt-kind',kind)
        expect(loc('#pt-detail')).to_contain_text(name)
        expect(loc('#pt-links a')).to_have_count(0)
        expect(loc('#pt-detail a')).to_have_count(0)
    assert len(requests)==1
    page.click('#pt-demo')
    expect(loc('#pt-http figure.http-case')).to_be_visible()
    http['cases'].append(dict(item,day='2032-01-14',id='2032-01-14-http-shapbot'))
    page.click('#pt-http-retry')
    expect(loc('#pt-http-status')).to_contain_text('Keeping')
    expect(loc('#http-choice option')).to_have_count(2)
    expect(loc('#pt-http a[href*="2032-01-14"]')).to_have_count(0)
    expect(loc('#pt-board')).to_be_hidden()
    expect(loc('#pt-detail')).to_be_empty()
    # Each reviewed ID allows one link. Arbitrary destinations and case contents stay out.
    packet['cases']=[dict(id='2026-12-25-shapbot',day='2026-12-25',href='https://example.org',title='<img>')]
    new_files=[('meta-webindexer','continuous','998 of 1,000 observed minutes'),
               ('seranking','pauses','50 and 51 minutes'),('baiduspider','render','70 to under 80 percentage points'),
               ('seranking-errors','backoff','32 min 6 s'),('mj12bot','batches','3 similar bursts'),
               ('ahrefsbot','cutoff','3 passes included'),('keenable-redirects','redirect','80% to under 90%')]
    packet['cases'].extend(dict(id='2026-12-26-'+slug,day='2026-12-26') for slug,_,_ in new_files)
    watch_files=[('2026-12-28-airport-gap','outside','Flight Weather','1,440 of 2,880 unlisted'),
                 ('2026-12-27-ix-ledger','focus','IX Ledger','1,800 HTTP requests'),
                 ('2026-12-28-sitemap-clock','clock','Sitewide','about 180 minutes apart'),
                 ('2026-12-27-browser-tasks','self','Sitewide','15,000 browser task requests')]
    packet['cases'].extend(dict(id=case,day=case[:10]) for case,_,_,_ in watch_files)
    packet['days']=[dict(day='2032-01-0'+str(i),sampled=True,partial=i==1,signals=[
        dict(kind='rhythm',family='ClaudeBot',other=None,tool=None,volume=45,metric=30),
        dict(kind='boundary',family='Bingbot',other=None,tool='lakeprofiles',volume=540,metric=80),
        dict(kind='sitemap',family='Applebot',other=None,tool='flightweather',volume=490,metric=90),
        dict(kind='split',family='Amazonbot',other='Googlebot',tool='importtrail',volume=305,metric=40),
        dict(kind='continuous',family='meta-webindexer',other=None,tool=None,volume=998,metric=1000),
        dict(kind='pauses',family='SERankingBacklinksBot',other=None,tool=None,volume=50,metric=51),
        dict(kind='render',family='Baiduspider',other='Baiduspider-render',tool=None,volume=500,metric=70),
        dict(kind='backoff',family='SERankingBacklinksBot',other=None,tool=None,volume=120,metric=1926),
        dict(kind='batches',family='MJ12bot',other=None,tool=None,volume=240,metric=3),
        dict(kind='cutoff',family='AhrefsBot',other=None,tool=None,volume=340,metric=3),
        dict(kind='redirect',family='KeenableBot',other=None,tool=None,volume=80,metric=80),
        dict(kind='outside',family='SERankingBacklinksBot',other=None,tool='flightweather',volume=1440,metric=50),
        dict(kind='focus',family='GPTBot',other=None,tool='ix-ledger',volume=1800,metric=90),
        dict(kind='clock',family='SeltzSitemapFetcher',other=None,tool=None,volume=4,metric=180),
        dict(kind='self',family='CoolCode checks',other=None,tool=None,volume=15000,metric=50)
    ] if i%2 else []) for i in [1,2,4,5,6,7,8]]
    page.click('#pt-retry')
    expect(loc('#pt-links a')).to_have_count(12)
    expect(loc('#pt-links a').last).to_have_attribute('href','/robotwatch/cases/2026-12-25-shapbot/')
    expect(loc('#pt-links img')).to_have_count(0)
    expect(loc('#pt-detail')).to_contain_text('2032-01-07')
    expect(loc('#pt-detail')).to_contain_text('Sampled')
    expect(loc('.pt-detail')).to_have_count(15)
    expect(loc('#pt-summary')).to_contain_text('3 of 7 published dates')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    loc('#patterns').screenshot(path=screenshots/f'patterns-{width}.png')
    page.click('#pt-jump')
    expect(loc('#pt-kind')).to_be_focused()
    for slug,kind,evidence in new_files:
        link=loc('a[href="/robotwatch/cases/2026-12-26-'+slug+'/"]')
        loc('.pt-file').filter(has=link).locator('button').click()
        expect(loc('#pt-kind')).to_have_value(kind)
        expect(loc('#pt-guide')).to_be_visible()
        expect(loc('.pt-detail')).to_have_count(1)
        expect(loc('#pt-detail')).to_contain_text('Sitewide')
        expect(loc('#pt-detail')).to_contain_text(evidence)
        expect(loc('#pt-detail')).to_contain_text('Same pattern on 3 dates')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for case,kind,scope,evidence in watch_files:
        href='/robotwatch/cases/'+case+'/'
        link=loc('a[href="'+href+'"]')
        loc('.pt-file').filter(has=link).locator('button').click()
        expect(loc('#pt-kind')).to_have_value(kind)
        expect(loc('#pt-guide')).to_be_visible()
        expect(loc('.pt-detail')).to_have_count(1)
        expect(loc('#pt-detail')).to_contain_text(scope)
        expect(loc('#pt-detail')).to_contain_text(evidence)
        expect(loc('#pt-detail')).to_contain_text('Same pattern on 3 dates')
        expect(loc('#pt-detail a')).to_have_attribute('href',href)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    loc('#pt-links button').last.click()
    expect(loc('#pt-kind')).to_have_value('sitemap')
    expect(loc('#pt-detail')).to_contain_text('Flight Weather')
    expect(loc('.pt-detail')).to_have_count(1)
    page.select_option('#pt-kind','rhythm')
    expect(loc('#pt-detail')).to_contain_text('30 minutes')
    page.locator('#pt-days button[aria-pressed=true]').press('End')
    expect(loc('#pt-detail')).to_contain_text('No published match')
    packet['cases'].append(dict(id='unapproved',day='2026-12-26'))
    page.click('#pt-retry')
    expect(loc('#pt-status')).to_contain_text('Keeping')
    expect(loc('#pt-links a')).to_have_count(12)
    page.reload()
    expect(loc('#pt-http-status')).to_contain_text('unavailable')
    expect(loc('#pt-http figure')).to_have_count(0)
    http['cases']=[]
    page.click('#pt-http-retry')
    expect(loc('#pt-http-status')).to_contain_text('first public HTTP case')
    expect(loc('#pt-status')).to_contain_text('unavailable')
    expect(loc('#pt-links a')).to_have_count(0)
    packet['cases'].pop()
    packet['days']=[dict(day='2026-12-26',partial=False,sampled=True,signals=[])]
    page.click('#pt-retry')
    loc('.pt-file').filter(has=loc('a[href$="seranking-errors/"]')).locator('button').click()
    expect(loc('#pt-summary')).to_contain_text('1 before monitoring')
    expect(loc('#pt-guide')).to_contain_text('2026-12-27')
    expect(loc('#pt-detail')).to_contain_text('before the automatic check began')
    loc('.pt-file').filter(has=loc('a[href$="ix-ledger/"]')).locator('button').click()
    expect(loc('#pt-guide')).to_contain_text('2026-12-28')
    expect(loc('#pt-detail')).to_contain_text('before the automatic check began')
    assert not errors,errors
    page.close()


def main():
    shots=ROOT/'browser-checks'
    shots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        shutil.copytree(ROOT/'dist', Path(temp)/'observatory')
        shutil.copytree(ROOT/'dist/data', Path(temp)/'radarscope/data/observatory')
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=temp))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
                for width in [1360,375,320,820]:
                    page=browser.new_page(viewport={'width':width,'height':940})
                    check(page,f'http://127.0.0.1:{server.server_port}/observatory/',shots,width)
                    page.close()
                    print('All sections passed at',width)
                browser.close()
        finally:
            server.shutdown()
            server.server_close()


if __name__=='__main__':
    main()
