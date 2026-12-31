# CoolCode Observatory

[Open the Observatory](https://coolcode.ca/observatory/) · By Jeffrey Dyer

A public field notebook about running CoolCode. Explore the work behind one request, a missing page or a whole catalogue. The examples and the production measurements are deliberately labelled separately.

<!-- coolcode:guide -->
At 5 am in Toronto on Christmas Eve 2026, Canadian web traffic was at 34.9% of its weekly peak and the UK was at 78.2% of its own. Select 10 pm to see the lead reverse. Drag the clock through the day or follow the selected hour to the weekly chart. Each country has its own scale.
Choose Crawler case files to see which patterns returned across 14 UTC days. Select a day to inspect the reported names and follow a published case to its interactive replay.
Compare distributed opens by tool or UTC hour to see why CoolCode set them aside when measuring growth.
<!-- /coolcode:guide -->

## Distributed tool opens

In [Crawler case files](https://coolcode.ca/observatory/#patterns), choose a case date and compare the flagged opens by tool or UTC hour. The [distributed case archive](https://coolcode.ca/robotwatch/data/distributed-cases.json) updates with Robot Watch’s six-hour import. Choose **Check for distributed opens** to try again. Older cases stay available. A network can serve many readers, and missing interaction reports or a shared link could produce this pattern. The [method](ARCHIVE.md#distributed-tool-opens) explains the counts.

For schema changes, update the [Robot Watch importer](https://github.com/jsdyer/robotwatch/blob/main/scripts/distributed_cases.py) and keep `web/distributed-case.mjs` and its CSS identical across Robot Watch, Observatory and Admin. Test the delayed all-or-nothing validation and the case link using the commands below. Publish by pushing main and compare the first released date with the permanent Robot Watch page. This view uses the static public file and needs no new schedule or credentials.

## Christmas Eve traffic clock

The builder matches Canada and the UK at each UTC hour of December 24 in Toronto. It uses the bundled December 25 Cloudflare Radar capture, independent of the changing field log. All 24 pairs must be present. The clock shows Toronto and London dates and rounds to one decimal place before comparing. Each percentage uses that country’s own seven-day maximum. These are relative HTTP traffic levels, neither visitor counts nor CoolCode traffic. For a new example, review the archived file and local day in scripts/traffic_clock.py, labels, test observations and one-tap hours in web/clock.mjs. Rebuild and verify the linked week at both hours before publishing.

## Crawler case files

[Explore automatic HTTP cases](https://coolcode.ca/observatory/#patterns). Pick a trigger and a reported name, then select a UTC date. Try **URL missing /series/** when available. Change the starting address to see how a redirect can change where a relative link leads. Select a bar to inspect a quarter hour or use **Jump to peak**. Where only daily totals survive, try the hypothetical request rates. Each file links to its permanent Robot Watch page.

The viewer reads [released HTTP cases](https://coolcode.ca/robotwatch/data/http-cases.json) independently of the calendar when you open the chapter or choose **Check for new cases**. Results wait at least 24 hours after the UTC day closes. The [case rules](ARCHIVE.md#automatic-http-cases) explain how a name can trigger several checks in one day. Choices stay local. The fictional calendar hides the case viewer.

[Open the calendar](https://coolcode.ca/observatory/#patterns). Choose a reported name, a pattern and the last UTC date to compare up to fourteen calendar days. A number counts matching combinations on a date. A ring marks a date with no published match under those filters. A dash marks a missing date. Select a tile for the evidence and use the date buttons on a repeated pattern to move between sightings. The local example uses fictional names, shows a missing date and never mixes its results with real ones.

The chapter reads [Robot Watch’s public archive](https://coolcode.ca/robotwatch/data/patterns.json) only when opened or refreshed. Selections stay in the tab. The source publishes dates after a full UTC day of delay following close, on its existing six-hour checks. An available case links to its interactive permanent page in Robot Watch. Reviewed cases have an independent release check and can combine observations across dates. The calendar only compares automated daily matches. One can appear without the other. No Observatory collection, credentials or extra archive copy are needed.

[Collection and interpretation](ARCHIVE.md#recurring-crawler-patterns) describes all 15 checks. Try **Near-continuous activity** to compare how many minutes a reported name appeared. **Paired pauses** compares gaps between observations. **Pages and files** compares what two related names requested. These three checks look across the site. Select **Compare** under a published case to reset the name filter and see recent matches for its rule. The example uses a fictional pair for the pages and files comparison.

Try **Pause after an error** to see how long a reported name went quiet, or **Similar bursts** to compare request counts across bursts. **Same stopping point** looks for the same child sitemap in the final second of each pass. We cannot order requests within that second. **Redirect pairs** measures how often a redirected path is followed by the same path with a slash. These checks began partway through December 27, 2026 UTC. Selecting one removes earlier dates from the denominator, even when a reviewed case covers an earlier date. The fictional calendar lets you try every rule before any real matches have been released.

**Outside the sitemap** compares unlisted records with the full set of unlisted pages. **One-tool concentration** shows when one tool received most of a reported name’s requests. **Sitemap clock** checks the time between passes. **Browser task share** separates requests for automated browser tests from other CoolCode checks. These four checks start on December 28, 2026 UTC. The two traffic-share checks cover only part of that first day. Select a match and follow its replay link when that pattern has a released case. A replay shows a reviewed example, which can involve a different name or tool.

A match can result from normal indexing. It cannot identify an operator or establish intent.

## Following a crawler over time

[Open Crawler behaviour](https://coolcode.ca/observatory/#behaviour). Choose a name and the last UTC day to chart up to two weeks. Switch between sitemap gaps, return visits, discovery races, page and file formats, redirects and feed checks. Discovery races compare all qualifying first visits through the selected day. A clock starts when the catalogue check first observes a new tool. The original inventory has no launch times. The example is fictional and never enters the archive.

Try a flagged gap, then look at the same name in another directory. A complete gap means at least 100 different pages appeared outside the frozen sitemap and none inside. A wide gap means some listed pages appeared, at least 100 unlisted pages appeared and coverage outside exceeded coverage inside by at least 30 percentage points. Same-day repeats count extra requests. Overlap with yesterday counts distinct records. A missing observation cannot establish that a crawler stayed away. Cloudflare may sample the traffic, a name can be imitated and the first catalogue check can lag a deployment. A daily feed total may be public while its small hourly counts remain private.

This panel reads the [permanent Robot Watch archive](https://coolcode.ca/robotwatch/data/behaviour.json) on demand. The archive refreshes every six hours after a closed day waits another 24 hours. There is no second collector or separate expiry here. The directory replay link appears only after its approved case is published. Selection changes run locally. A link to [Robot Watch](https://coolcode.ca/robotwatch/#behaviour) can carry your chosen day, crawler and group. The [archive definitions](https://github.com/jsdyer/robotwatch#six-more-questions-about-crawler-behaviour) explain the counts and thresholds. Update both tools’ `web/behaviour-model.mjs`, `web/behaviour.mjs` and tests together when definitions change. Use the normal build and publication steps below.

The typical return time uses one interval per record from the most recent prior day observed in a continuous archive to its first appearance today. Without an earlier sighting it uses the first two different minutes today. Ten different records must contribute. A missing day breaks the comparison. Very sparse feed checks can use four-hour columns. High-volume redirects can show a range when publishing a precise value would expose a small count. Documents, spreadsheets, compressed archives and database files have their own download group from the second collection onward. The first day includes them under Other.

## Public measurements

Open the dated archive under **Field log**. Daily readings come from [Radar Scope](https://github.com/jsdyer/radarscope), using its existing collection schedule. The bundled launch capture is available if the archive is unreachable. The collector and checks are described in [ARCHIVE.md](ARCHIVE.md). Each source retains its own coverage and time. A missing result is a gap. Later snapshots preserve the previous files. [Robot Watch](https://coolcode.ca/robotwatch/) withholds small groups and holds a closed UTC day another 24 hours. A reported name can be imitated. Public evidence cannot assign identity or intent.

The shared site counter follows [CoolCode’s counting policy](https://coolcode.ca/about/#counting). The exhibits keep choices, the tap grid and the reading exercise in memory on the page. No text entry, IP addresses, individual browser records, private reports, unpublished links or access logs are used as public evidence. Published aggregates come from public releases and the operator’s own checks.

## Crawler experiments

[Follow one name over time](https://coolcode.ca/observatory/#experiments). This chapter reads [Robot Watch’s delayed public study](https://coolcode.ca/robotwatch/data/studies.json) only when opened. It has its own UTC date control because a study day can close and publish later than the field log snapshot. Selections stay in this tab. [Robot Watch](https://coolcode.ca/robotwatch/#experiments) compares names within a day. The [public cards](https://coolcode.ca/crawl-study/) show the material crawlers can find.

Compare the share of different airport pages reached inside and outside a dated sitemap, or explore discovery routes, list order, revisits after a weekly change, file formats and robots.txt exclusions. Daily coverage counts a page once per group and name, even if it was requested repeatedly. The same page can count again tomorrow. Requests can be sampled. Omitted groups and gaps differ from observed zeros. A reported name alone cannot establish identity or tell us where a crawler found a link.

## Expand or customize

Automatic HTTP cases need no list of reviewed IDs. Keep the allowed names, thresholds and suppression checks in `web/http-case-model.mjs` aligned with the collector and Robot Watch before accepting a new field or trigger. Update labels and controls in `web/http-case-picker.mjs` and the shared chart in `web/http-case.mjs` and `web/http-case.css`. Keep the UTC release check, the fixed Robot Watch path and the tests for rejected cases. Run the tests and build below, publish to main and verify a released case in the chapter against its Robot Watch page. New data appears when the public archive updates without rebuilding Observatory.

For crawler case files, update `web/pattern-model.mjs` alongside the [Robot Watch validator](https://github.com/jsdyer/robotwatch/blob/main/scripts/patterns.py). Add a reviewed ID to `files` with its final observation date. Keep the release check and host fixed. For a new pattern, add a rule to `patterns`, its exact allowed names, bounds and matching fields to `checkSignal`, and a fictional example to `example`. Keep the extra names in `rhythmNames` and `studyNames` limited to their approved checks. Set the first eligible UTC date in `from` for additions to the latest group. Display the units and denominator in `web/patterns.mjs`. Test repeat combinations, date gaps, bad records, empty and delayed releases in `tests/patterns.test.mjs` and `tests/browser_smoke.py`. Use the build and publication steps below and verify the chapter against the released Robot Watch file.

Edit the group definitions and daily comparisons in `web/experiments.mjs` alongside Robot Watch’s study model. Preserve missing dates and the distinction between sampled, partial and complete days. Run the tests and build below, publish to main and check the live chapter against the corresponding Robot Watch release. No separate Observatory collection job is required.

Run `python3 -m unittest discover -s tests -v`, `node --test tests/*.test.mjs`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py` with the browser dependencies from tests/browser-requirements.txt. Serve `dist/` with `python3 -m http.server 8000 --directory dist`. The production build works from the checkout. Push a reviewed change to main for the existing Pages checks and release. Never commit dist.

Edit the illustrated experiments in web, including the example inputs in model.mjs. Add a labelled public source and dated scope with each new case. Keep the same evidence available without interaction. Add future observation series to the collector with coverage checks and readable missing states. Run the deployment tests above after changes. CoolCode catalogue edits also require the hub's tool lifecycle checks.

Cloudflare Radar information is adapted under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Normalized series are relative to each country’s own peak. GitHub timing comes from public Actions reports. Data exports are provided for exploration and preserve those source terms.

## Exploring the record

The field log compares up to 14 calendar days ending on the selected snapshot. Missing captures and unavailable sources remain gaps. The counts of workflow starts use overlapping seven-day windows. Use run IDs in a download to count distinct runs. Network clocks convert the selected observation to local time in Vancouver, Toronto, Halifax and London. Each comparison uses the same UTC hour on neighbouring dates. The Christmas example is a single observation window.

To change which public files get a header check, edit the bounded path list in `scripts/sources.json`. Keep it limited to reviewed public CoolCode datasets. Follow [the collector sync and rollout procedure](ARCHIVE.md#maintenance) to publish collection changes. To change the examples, edit the directory and relative link pairs in `web/model.mjs` and their labels in `web/index.html`. Verify the resolved destinations, test the built site as described above and push the reviewed changes to main. The deploy uses GitHub Pages. Verify the live section and the corresponding date in the field log after publication.
