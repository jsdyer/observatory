# CoolCode Observatory

[Open the Observatory](https://coolcode.ca/observatory/) · By Jeffrey Dyer

A public field notebook about running CoolCode. Explore the work behind one request, a missing page or a whole catalogue. The examples and the production measurements are deliberately labelled separately.

<!-- coolcode:guide -->
Why would a robot get lost on a working website? Try the same relative link with and without the last slash in the directory address. Then replay 19 monitoring runs to see why CoolCode sent so much traffic to itself.
<!-- /coolcode:guide -->

## Public measurements

Open the dated archive under **Field log**. Daily readings come from [Radar Scope](https://github.com/jsdyer/radarscope), using its existing collection schedule. The bundled launch capture is available if the archive is unreachable. The collector and checks are described in [ARCHIVE.md](ARCHIVE.md). Each source retains its own coverage and time. A missing result is a gap. Later snapshots preserve the previous files. [Robot Watch](https://coolcode.ca/robotwatch/) withholds small groups and holds a closed UTC day another 24 hours. A reported name can be imitated. Public evidence cannot assign identity or intent.

The shared site counter follows [CoolCode’s counting policy](https://coolcode.ca/about/#counting). The exhibits keep choices, the tap grid and the reading exercise in memory on the page. No text entry, IP addresses, individual browser records, private reports, unpublished links or access logs are used as public evidence. Published aggregates come from public releases and the operator’s own checks.

## Expand or customize

Run `python3 -m unittest discover -s tests -v`, `node --test tests/*.test.mjs`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py` with the browser dependencies from tests/browser-requirements.txt. Serve `dist/` with `python3 -m http.server 8000 --directory dist`. The production build works from the checkout. Push a reviewed change to main for the existing Pages checks and release. Never commit dist.

Edit the illustrated experiments in web, including the example inputs in model.mjs. Add a labelled public source and dated scope with each new case. Keep the same evidence available without interaction. Add future observation series to the collector with coverage checks and readable missing states. Run the deployment tests above after changes. CoolCode catalogue edits also require the hub's tool lifecycle checks.

Cloudflare Radar information is adapted under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Normalized series are relative to each country’s own peak. GitHub timing comes from public Actions reports. Data exports are provided for exploration and preserve those source terms.

## Exploring the record

The field log compares up to 14 calendar days ending on the selected snapshot. Missing captures and unavailable sources remain gaps. The counts of workflow starts use overlapping seven-day windows. Use run IDs in a download to count distinct runs. Network clocks convert the selected observation to local time in Vancouver, Toronto, Halifax and London. Each comparison uses the same UTC hour on neighbouring dates. The Christmas example is a single observation window.

To change which public files get a header check, edit the bounded path list in `scripts/sources.json`. Keep it limited to reviewed public CoolCode datasets. Follow [the collector sync and rollout procedure](ARCHIVE.md#maintenance) to publish collection changes. To change the examples, edit the directory and relative link pairs in `web/model.mjs` and their labels in `web/index.html`. Verify the resolved destinations, test the built site as described above and push the reviewed changes to main. The deploy uses GitHub Pages. Verify the live section and the corresponding date in the field log after publication.
