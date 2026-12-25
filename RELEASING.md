# Releasing open-audiovisual

openaudiovisual.com is GitHub Pages serving `main`, behind Cloudflare. A push to `main` is a deploy.
There is one way to do it:

```bash
tools/release.sh "what this release is"     # build, test, commit, stamp, push main, wait for Pages, check the live site
tools/release.sh --dry-run                   # build and test only
tools/release.sh "…" --no-push               # everything up to the push
```

## What the script does, in order

| step | command | stops the release when |
|---|---|---|
| 0 | `git fetch` and `git merge-base --is-ancestor origin/main HEAD` | `main` moved on: merge `origin/main` first |
| 1 | every `tools/build-*.mjs` (home last) | a generator throws |
| 2 | `node --test tests/*.test.js` | any test fails |
| 3 | commit (untracked files only inside the site's folders) | a stray file sits outside them |
| 4 | the generators again, commit if anything moved | (sitemap `lastmod` comes from git, so it is right only after the commit that carries the sources) |
| 5 | `node tools/stamp-version.mjs`, commit | |
| 5b | the generators and the same stamp again, commit if anything moved (up to 3 rounds) | `lastmod` does not settle. The stamp commit touches the pages, so on a release that crosses midnight their date is now today (`tests/release.test.js` runs this script in a clone with the stamp commit a day later) |
| 6 | every generator with `--check`, then the tests again | anything stale or red |
| 7 | `git push origin HEAD:main` | |
| 8 | wait for the `pages-build-deployment` run of that commit | the deploy fails or takes over 10 minutes |
| 9 | `tools/seo-check.sh https://openaudiovisual.com --no-repo` | reported, not fatal: `[CF]` items wait for the Cloudflare dashboard |

## Why the order is fixed

- **Stamps.** The generators write pages without `?v=` stamps. Browsers keep JavaScript for 4 hours (the zone's Cloudflare Browser Cache TTL, 14400 s, over GitHub Pages' own 600 s) and HTML for 10
  minutes, so new HTML with an unstamped module URL can run old JavaScript for hours. Stamping is always the last write
  before the push.
- **lastmod.** The sitemap's dates are the last commit of each page's sources. Regenerating before that commit (for example
  in the middle of a merge) writes no date; one more round after the commit settles it.
- **Exit codes.** `npm test | tail` exits with `tail`'s code. The script captures the test runner's own exit code.

## Somebody's pull request

Do not merge it with GitHub's button. The sitemap's `lastmod` is the date of the last commit that touched a page's sources, and
"Squash and merge" writes a new commit dated the day of the click: a pull request that was green turns `main` red as soon as the
two days differ (#10, opened 2026-12-03, squashed 2026-12-05: `main` stayed red until 0.14.0). Merge it on a branch and release that:

```bash
git fetch origin pull/<n>/head && git switch -c pr-<n> origin/main && git merge FETCH_HEAD
tools/release.sh "what it brings (#<n>)"     # regenerates the sitemap after the merge, tests, pushes main
```

GitHub marks the pull request merged by itself once its commits are in `main`. The same holds for a release prepared as a pull
request with `--no-push`: finish it with `git push origin <the commit CI passed>:main`, a fast-forward, then steps 8 and 9.

## Undo

The script prints the commits of the release and the revert command:

```bash
git revert <first>..<last> && tools/release.sh "revert …"
```

## A version of the framework

The framework's version is one number in three places (`package.json`, `packages/core/src/signature.js`, `packages/midi/telemetry.js`;
`tests/signature.test.js` keeps them equal). A page outside the repository pins it in an address
(`https://cdn.jsdelivr.net/gh/frank890417/open-audiovisual@v0.9.0/packages/openav.js`), and that address is a git tag.
When a release changes the number, tag it after the script has finished. **Do not tag the release commit itself**: jsDelivr
refuses a version over 50 MB (decimal), and the repository with its generated pages is past that. v0.13.0 (51.5 MB) and
v0.14.0 (56.8 MB) are over: the version's root answers 403, and single files answered 200 when checked on 2026-12-26 but
nothing promises they keep doing so. `tools/release-tree.mjs` makes the commit to tag: the framework, p5, the examples and
the handbook's sources, without the website, as a child of the release commit.

```bash
node tools/release-tree.mjs --commit <last commit of the release>   # sizes, the commit, and the exact tag commands (it creates no tag)
git tag -a v0.15.0 <the commit it printed> -m "open-audiovisual 0.15.0"
node tools/release-tree.mjs --tag v0.15.0                            # red when it is over the limit: stop before the push
git push origin v0.15.0
curl -sI https://cdn.jsdelivr.net/gh/frank890417/open-audiovisual@v0.15.0/ | head -1        # 200, not 403
PW=<playwright> VERSION=0.15.0 node packages/show/test/starter-smoke.cjs                     # the starter page in Chromium, from the CDN
```

`tests/release-tree.test.js` measures the next tag, and every tag after 0.14.0, on every test run. A checkout of a tag runs
the examples (`node serve.js`); the site, its generators and the tests are in the tag's parent (`git switch --detach v0.15.0^`).

**Never merge a slim tag back into `main`**: its commit is the repository without the website, so the merge would delete every page.
`tests/starter.test.js` finds the tag through its parent, the release commit.

A tag is never moved or deleted: someone's show is pinned to it. A fix is a new patch version. A release that does not
change the number (site pages, wording, oav-p5) gets no tag.

**Right after the tag is pushed**, move the pinned address to it in `assets/starter/show.html`, `packages/openav.js` (its comment)
and `docs/getting-started.md` (en and zh), and release that. Not before: until the tag exists the address answers 404. And first open the
starter with the new address in a real browser: on 2026-12-26 jsDelivr answered 403 for some files of v0.14.0 while v0.13.0 loaded.
v0.14.0 is over the limit above, and waiting does not help: the next tag has to be the smaller commit. And not
later: `tests/starter.test.js` compares those files with the newest tag, so from the moment the tag exists the next release stops until they agree.

## Not in the script (need a person)

- Cloudflare settings (AI crawler policy, Email Obfuscation, Always Use HTTPS, cache rules): dashboard or the `cf` CLI, by a person or with their go-ahead.
- Search Console sitemap resubmission and URL Inspection, Bing import, IndexNow submission.
- Posting on GitHub issues or anywhere public.

## Caching of the entry scripts

Pages outside this site load OAV by URLs without a stamp: `/p5/oav-p5.js` (the one line in a p5 sketch) and
`/packages/**/*.js` (`<oav-controller>`, `packages/midi/index.js`). Under the zone default they were kept 4 hours, so the
0.4.0 release (2026-10-15) still served 0.3.0 to that line until the file was purged by hand.

One Cloudflare cache rule (zone ruleset `http_request_cache_settings`, rule
`8f5df2025a4f4b0980f9a79feeadc8fa`, added 2026-10-15) covers them:

```
(http.request.uri.path eq "/p5/oav-p5.js")
or (starts_with(http.request.uri.path, "/packages/") and ends_with(http.request.uri.path, ".js") and http.request.uri.query eq "")
→ cache, edge TTL 60 s, browser TTL 60 s (override origin)
```

Measured right after: the rule asks for 60 s, but browsers get GitHub Pages' own `max-age=600` (it was 14400 before), so
a release reaches every sketch within about ten minutes; the edge copy is at most a minute old. Modules loaded with `?v=` are untouched.
In a hurry (a fix during a live class): purge the one file.

```bash
cf cache purge -z openaudiovisual.com --force --body '{"files":["https://openaudiovisual.com/p5/oav-p5.js"]}'
```

To check: `curl -sI https://openaudiovisual.com/p5/oav-p5.js | grep -iE 'cache-control|cf-cache-status|age'`.
To remove the rule: `cf rulesets rules delete <ruleset-id> 8f5df2025a4f4b0980f9a79feeadc8fa -z openaudiovisual.com`
(`cf rulesets entrypoint get http_request_cache_settings -z openaudiovisual.com` shows the ruleset id).

