# Observatory field recordings

The [daily index](https://coolcode.ca/radarscope/data/observatory/history.json) lists UTC dates in ascending order. [Latest snapshot](https://coolcode.ca/radarscope/data/observatory/latest.json) contains the measurements and source links. Replace `latest.json` with `archive/YYYY-MM-DD.json` to retrieve one selected day, including [the launch recording](https://coolcode.ca/radarscope/data/observatory/archive/2026-12-25.json). Observatory bundles its launch copy under `web/data/` for fallback. The continuing archive lives in Radar Scope.

## How to read the evidence

Each capture has a UTC `day`, `checked` collection time, `version`, `partial` flag and a `sources` entry per section. A source's own observation time takes precedence when available. An `ok` reading means the collector received and validated a published result. That result can itself describe an earlier period. A `retained` reading keeps the prior successful values and time after a failure. A `missing` reading has no usable baseline. The index leaves affected fields null. A skipped day has no row. Treat nulls as unknown and zeroes as measured zeroes.

| Section | Measurement and limitations |
| --- | --- |
| `monitor`, `builds` | GitHub Actions runs created on the public catalogue's main branch in the trailing seven days. Run IDs allow deduplication across overlapping snapshots. The service monitor aims for minute 37 of each UTC hour. Pushes and manual dispatches also start runs. A dispatch from the watchdog app is marked separately. Other dispatches may be human or automated. Duration is elapsed time from reported run start to final update, including waits. A failed or cancelled build does not establish a public outage. |
| `transfer` | Successful metadata documents parsed in a monitor pass, with compressed or uncompressed body bytes as received and decoded bytes. Excludes headers, failed downloads, HTML and browser checks. History reflects the monitor's own retained observations. Integrity counts describe checked tools and tools with at least one issue. Workflow freshness and page delivery are independent evidence. |
| `services` | Latest published test names, elapsed milliseconds and outcomes. Results concern the configured examples. Detail text and addresses are dropped. |
| `catalogue` | Counts and latest date labels from public tool probes. The first comparison uses the most recent catalogue commit before that UTC day when available. Further changes compare with the previous good capture. Each short fingerprint covers reported labels, values and counts in stable order. These signals can change without an underlying dataset changing. Tools without usable probes have no fingerprint. |
| `cache` | Two public datasets get a HEAD request each, followed by conditional HEAD when an ETag is available. A 304 means the supplied validator still matched. The archive keeps a short digest of the validator, response status, age, cache mode and advertised max-age in seconds. This samples one location and can warm an edge cache. No file body is downloaded by this probe. |
| `radar` | Counts of listed bot names, categories and patterns in the Radar Scope directory. First observation establishes a baseline. Adds, changes to existing records and removals use the directory's own daily timestamps. A listing alone cannot verify traffic. |
| `network` | Hourly Cloudflare Radar HTTP traffic scaled to each country's own seven-day maximum, and hourly IPv6 percentages. Compare shapes within each window. Each country and window uses a different denominator. Outages count Canadian annotations over 30 days when coverage is complete. Source and attribution are [Cloudflare Radar](https://radar.cloudflare.com/) via [Radar Scope](https://coolcode.ca/radarscope/) under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Changes include UTC alignment, rescaling, rounding and summaries. |
| `robots` | Up to 90 released days per snapshot from [Robot Watch](https://coolcode.ca/robotwatch/), subject to the upstream hold and suppression rules. Request totals sum published name groups, including CoolCode checks when available. Missing-page and large-request totals stay null if a component is withheld. Verification categories, response groups and firewall events have separate coverage and sampling. Never add them to the name totals. A name can be imitated. |

Robot Watch's first eligible day is December 25, 2026. A closed day waits another 24 hours, then must reach the public feed before the next successful Observatory capture. The launch archive records the resulting empty series explicitly. Future snapshots also save counts for the released check jobs, verification categories, response types and firewall groups. Only known labels are retained. Nonzero groups under ten are rejected.

## Daily collection and retention

Radar Scope's existing Pages job runs at a scheduled 09:37 UTC, on manual dispatch and on pushes. A reviewed local copy of this collector runs in an isolated Python process with only PATH in its environment, a 150-second deadline, no account credentials and no external packages. It reads Radar Scope's public data files directly on that runner, public GitHub API responses and CoolCode's published Robot Watch feed. The configured HEAD requests use the CoolCode checks name. There is no additional Worker, per-visitor event or D1 write. The archive stores no raw visitor log, IP address, user-agent string, query, referrer, authentication header or response identifier.

The first successful capture for a UTC date writes a full snapshot and updates both index files. A retry on a partial day only repairs missing or retained sections. A complete day short-circuits later runs. Earlier days remain available indefinitely with no scheduled pruning. All-source failure leaves the previous capture intact. The enclosing Radar Scope job must still complete the normal build, checks, archive commit and deployment. Check the published dates and [workflow history](https://github.com/jsdyer/radarscope/actions/workflows/pages.yml) after any gap.

The collector refuses redirects, bounds each wire and decoded input to 12 MB, limits simultaneous reads to three, and validates workflow pagination up to 1,000 runs per workflow. The initial JSON snapshot is roughly 180 kB before transfer compression. A year's daily files of that size would occupy about 66 MB. Load the small index first, then the selected day. Monitor growth as further series arrive.

## Maintenance

Use Python 3.12 and the standard library. To collect independently in a scratch directory and verify the archive boundary, run from the Observatory checkout.

```sh
python3 -m unittest discover -s tests -p test_collect.py -v
python3 scripts/collect.py --output "$(mktemp -d)"
```

With sibling Observatory and Radar Scope checkouts, review and sync both files together. Keep the historical data directories untouched. The scheduled job never executes remotely fetched code.

```sh
cp scripts/collect.py scripts/sources.json ../radarscope/scripts/observatory/
cd ../radarscope
python3 -m unittest discover -s tests -v
node --test tests/*.test.mjs
python3 scripts/build.py
python3 tests/browser_smoke.py
```

The embedded command uses `--radar-input data --output data/observatory` from the Radar Scope checkout. After publishing, compare the UTC timestamps in the public daily index and latest file. Add new fields only from reviewed public aggregates with bounds, coverage notes, null handling and offline tests. Preserve the meaning of earlier versions.

## Automatic HTTP cases

The [case viewer](https://coolcode.ca/observatory/#patterns) uses the [public Robot Watch case archive](https://coolcode.ca/robotwatch/data/http-cases.json). Each permanent file covers one reported crawler name and one UTC date. A date becomes eligible 24 hours after it closes. The viewer checks the release date, recognised name, case ID, counts and triggers before drawing or linking a file. If an update fails validation or drops a file, the last successful reading in the tab remains visible.

One qualifying result is enough. The volume checks use at least 2,000 requests in five consecutive minutes, 50,000 requests in a day, 1,000 responses with status 404, 5,000 redirects or 5,000 requests for a single tool. Requests include files. Sampling can affect the totals. The chart uses fixed quarter hours, so the tallest bar may cover a different interval than the busiest five minutes. Hidden or unavailable values remain gaps. The rate control on dates without a usable chart uses hypothetical rates.

From December 30, 2026 the address check looks for at least 100 distinct Salmon Lines record IDs from that day’s reference sitemap with a 404 at a path missing `/series/`. The overlap counts how many of those IDs also had a GET returning 200 or 304 at the listed path under the same name that UTC day. Neither the order of requests nor a shared sender can be inferred. The redirect experiment uses a made-up ID and resolves the link in memory. It demonstrates one possible explanation without fetching any record.

## Recurring crawler patterns

The [case calendar](https://coolcode.ca/observatory/#patterns) reads [Robot Watch’s delayed archive](https://coolcode.ca/robotwatch/data/patterns.json) directly when opened. It is independent of the Radar Scope snapshot date and schedule. Robot Watch stores released dates in Git. A closed UTC day waits another 24 hours before release. Reviewed case links require an approved ID in the feed, its matching final observation date and the same delay. The Observatory ignores the case payload and uses its own approved link text and local destinations. The calendar works even if no case has been published.

For a selected day, find `days[].day` and compare `signals[]` on `kind`, `family`, `other` and `tool`. A recurring combination keeps all four, including the order of a pair. The total above the calendar counts dates with any match among published dates in the window. Missing dates stay outside that denominator. A date with no match does not prove a crawler stayed away. Sampled and partial days are marked when selected. Never add the volumes across checks.

* **Province boundary** uses the December 25, 2026 Lake Profiles directory. At least 80% of 594 Manitoba stocking records and at most 5% of 2,125 Ontario records must appear under the same name. The volume is the combined distinct record count. The metric compares the shares reached in each province.
* **Sitemap match** requires at least 90% of listed records and at most 5% outside the frozen sitemap. The denominators for listed and outside records respectively are 489 and 2,880 at Flight Weather, 186 and 4,217 at Gambling Regulator Watch, and 2,527 and 192 at Lake Profiles. The volume counts distinct records in both parts. The metric compares the shares.
* **Regular rules checks** count distinct active UTC minutes with a GET or HEAD for robots.txt. There must be at least ten such minutes and a median gap of at least five minutes. At least two thirds of the gaps must lie within 10% of the median or two minutes, whichever is greater. The metric gives the rounded median interval in minutes.
* **Different routes** compares two reported names within a fixed 15-minute UTC block. For each, the denominator is its successful GETs to the chosen tool homepage and record pages, at least 50 requests. The first name sends at least 90% to the homepage. The second sends at most 60% there and reaches at least ten distinct record paths. The metric compares homepage shares and the volume is the combined request estimate from the busiest qualifying block for that pair and tool on that day. Query strings are omitted. This also covers Planet Papers, Import Trail and Lightkeeper.

* **Near-continuous activity** counts minutes with any observed request under one name. The volume is the number of active minutes, at least 720. The metric is the number of observed minutes, up to 1,440. At least 99% must be active.
* **Paired pauses** measures two gaps between observed requests under one name. The volume and metric are the first and second gap lengths in minutes. Each lasts 45 to 120 minutes, and they differ by at most five minutes. At least 30 active minutes must occur before, between and after them. The second gap ends on the date of the match.
* **Pages and files** compares Baiduspider and Baiduspider-render for the UTC day. Each name must have at least 20 requests across all response codes. At least 80% of the first name’s requests target paths ending in a slash or `.html`. At least 80% of the second name’s requests target JSON or JavaScript files. The volume estimates requests across both names. The metric compares the share of page requests for each name. A script request does not prove that JavaScript ran.

* **Pause after an error** uses the longest gap between a 4xx or 5xx response and the next request under the same name, attributed to the UTC day the requests resume. Require 15 minutes to six hours of silence. The metric is elapsed seconds. The volume counts requests in the 15 minutes ending at the error, at least 20. No cause is inferred.
* **Similar bursts** uses at least three completed bursts of 40 or more requests each, separated by more than 120 seconds of silence. The largest may exceed the smallest by at most 10%. Select the group with the most bursts, breaking ties by combined volume. The metric counts bursts. The volume counts requests across them.
* **Same stopping point** looks for successful GETs of the root sitemap followed by successful GETs for at least 20 distinct child sitemaps per pass. A pass finishes after more than 120 seconds without a sitemap request. At least two passes must include the same child sitemap in their final second. The order of requests within a second is unknown. The metric counts those passes. The volume sums the number of distinct children per pass, so the same child can contribute once per pass.
* **Redirect pairs** counts observed GET redirects of tool paths without a trailing slash, using codes 301, 302, 303, 307 and 308. The volume is at least 50 such observations. Pair each at most once with a 200 GET of the same path plus a slash under the same name within zero to two seconds. The metric is the paired share, at least 80%, rounded down in ten percentage point bands. A value of 100 is exact. We count grouped observations before sample weighting. A match cannot establish that one client followed the redirect.

Those four checks began partway through December 27, 2026 UTC. When a single one is selected, the calendar marks earlier dates as before monitoring and leaves them out of the denominator. A replay can predate the automatic check. The local example uses invented dates independent of that rollout.

From December 28, 2026 UTC the calendar also checks four patterns. The directory and clock comparisons cover that date from midnight. The two traffic-share checks begin partway through it. Earlier dates stay outside their denominators even when an original comparison spans multiple dates.

* **Outside the sitemap** needs at least 100 distinct successful record GETs outside one of the three reference sitemaps and zero inside. The volume is distinct unlisted records and the metric is the share of all unlisted records reached, rounded down to a ten-point band. This cannot show which links were followed.
* **One-tool concentration** counts HTTP requests to one registered tool under one name. The volume is at least 1,000. The metric is that tool’s share of all requests under that name on the same day, at least 80% and rounded down to a ten-point band. This includes files. A path can represent different searches. An unfamiliar tool ID stays a text label.
* **Sitemap clock** requires at least three consecutive completed passes, as defined for Same stopping point, on one UTC day. The metric is the whole-minute interval from 5 to 720 minutes that fits each gap between starts within 60 seconds. The volume counts passes.
* **Browser task share** counts requests labelled as browser tasks among all requests attributed to CoolCode checks. Require at least 10,000 such requests and a share of 40% or more, rounded down to a ten-point band. One browser test can make many requests. The share uses the site’s checks as its denominator. Public and owner views use the same request definitions.

Near-continuous activity and paired pauses look back up to 24 hours from the check. The calendar uses the final check at UTC day close. A replay may show a different interval, and a provisional match may have disappeared by then.

Coverage, homepage and page share differences are in percentage points rounded down to ten-point bands. A value of 100 is exact. Directory coverage uses observed distinct records. Cloudflare may weight traffic and miss individual pages or active minutes. These checks use reported crawler names, which can be copied or shared among machines.

## Distributed tool opens

The [case chapter](https://coolcode.ca/observatory/#patterns) reads only the [released browser summaries](https://coolcode.ca/robotwatch/data/distributed-cases.json) in this section. The [longer check](https://coolcode.ca/robotwatch/#distributed-method) looks for at least 60 opens over at least 20 minutes across 30 or more networks and several tools sharing a reported browser family. Recorded interactions protect nearby activity. This check changes the growth estimate while leaving the original totals intact. HTTP traffic counts individual requests, including assets, so those totals cannot be added to these opens.

One case combines qualifying reports by UTC day. At least 24 hours must pass after the UTC day closes before the public archive can accept a release. The chart lists counts by tool or hour. Small groups and any extra counts needed to prevent their reconstruction by subtraction are withheld. Zero intervals are omitted. The static viewer checks the release date and shape and retains its last successful copy if a refresh fails or changes earlier records. The fictional calendar hides this viewer.
