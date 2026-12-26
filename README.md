# CoolCode Observatory

[Open the Observatory](https://coolcode.ca/observatory/) · By Jeffrey Dyer

A public field notebook about running CoolCode. Explore the work behind one request, a missing page or a whole catalogue. The examples and the production measurements are deliberately labelled separately.

<!-- coolcode:guide -->
Did a crawler come back after the site changed? Trace one reported name across UTC days, compare weekly and fixed cards, or see which parts of an airport directory it reached.
<!-- /coolcode:guide -->

## Public measurements

Open the dated archive under **Field log**. Daily readings come from [Radar Scope](https://github.com/jsdyer/radarscope), using its existing collection schedule. The bundled launch capture is available if the archive is unreachable. The collector and checks are described in [ARCHIVE.md](ARCHIVE.md). Each source retains its own coverage and time. A missing result is a gap. Later snapshots preserve the previous files. [Robot Watch](https://coolcode.ca/robotwatch/) withholds small groups and holds a closed UTC day another 24 hours. A reported name can be imitated. Public evidence cannot assign identity or intent.

The shared site counter follows [CoolCode’s counting policy](https://coolcode.ca/about/#counting). The exhibits keep choices, the tap grid and the reading exercise in memory on the page. No text entry, IP addresses, individual browser records, private reports, unpublished links or access logs are used as public evidence. Published aggregates come from public releases and the operator’s own checks.

## Crawler experiments

[Follow one name over time](https://coolcode.ca/observatory/#experiments). This chapter reads [Robot Watch’s delayed public study](https://coolcode.ca/robotwatch/data/studies.json) only when opened. It has its own UTC date control because a study day can close and publish later than the field log snapshot. Selections stay in this tab. [Robot Watch](https://coolcode.ca/robotwatch/#experiments) compares names within a day. The [public cards](https://coolcode.ca/crawl-study/) show the material crawlers can find.

Compare the share of different airport pages reached inside and outside a dated sitemap, or explore discovery routes, list order, revisits after a weekly change, file formats and robots.txt exclusions. Daily coverage counts a page once per group and name, even if it was requested repeatedly. The same page can count again tomorrow. Requests can be sampled. Omitted groups and gaps differ from observed zeros. A reported name alone cannot establish identity or tell us where a crawler found a link.

## Expand or customize

Edit the group definitions and daily comparisons in `web/experiments.mjs` alongside Robot Watch’s study model. Preserve missing dates and the distinction between sampled, partial and complete days. Run the tests and build below, publish to main and check the live chapter against the corresponding Robot Watch release. No separate Observatory collection job is required.

Run `python3 -m unittest discover -s tests -v`, `node --test tests/*.test.mjs`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py` with the browser dependencies from tests/browser-requirements.txt. Serve `dist/` with `python3 -m http.server 8000 --directory dist`. The production build works from the checkout. Push a reviewed change to main for the existing Pages checks and release. Never commit dist.

Edit the illustrated experiments in web, including the example inputs in model.mjs. Add a labelled public source and dated scope with each new case. Keep the same evidence available without interaction. Add future observation series to the collector with coverage checks and readable missing states. Run the deployment tests above after changes. CoolCode catalogue edits also require the hub's tool lifecycle checks.

Cloudflare Radar information is adapted under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Normalized series are relative to each country’s own peak. GitHub timing comes from public Actions reports. Data exports are provided for exploration and preserve those source terms.

## Exploring the record

The field log compares up to 14 calendar days ending on the selected snapshot. Missing captures and unavailable sources remain gaps. The counts of workflow starts use overlapping seven-day windows. Use run IDs in a download to count distinct runs. Network clocks convert the selected observation to local time in Vancouver, Toronto, Halifax and London. Each comparison uses the same UTC hour on neighbouring dates. The Christmas example is a single observation window.

To change which public files get a header check, edit the bounded path list in `scripts/sources.json`. Keep it limited to reviewed public CoolCode datasets. Follow [the collector sync and rollout procedure](ARCHIVE.md#maintenance) to publish collection changes. To change the examples, edit the directory and relative link pairs in `web/model.mjs` and their labels in `web/index.html`. Verify the resolved destinations, test the built site as described above and push the reviewed changes to main. The deploy uses GitHub Pages. Verify the live section and the corresponding date in the field log after publication.
