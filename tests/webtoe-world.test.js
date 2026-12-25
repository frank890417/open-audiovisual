// Example 04 on `node serve.js` showed WebToe's own default patch, not the garden (found 2026-12-25 by walking every example
// from a fresh clone): the https app may not fetch http://localhost, and Chrome does not even ask. The world now reads the
// file itself and hands it over. On a published https page nothing changes: the app gets the address.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withGlobals } from './_fakepage.js';
import { webtoeWorld } from '../packages/world-webtoe/index.js';

const settle = () => new Promise((ok) => setTimeout(ok, 0));

/** Mount a world on a page at `href`; load() is the iframe's load event, posts is what the app received. */
async function mount(href, opts, fetchFile, fn) {
  const posts = [], fetched = [], errors = [];
  const on = {};
  const frame = { style: {}, addEventListener: (k, f) => { on[k] = f; }, contentWindow: { postMessage: (m) => posts.push(m) }, remove() {} };
  await withGlobals({
    location: { href },
    document: { createElement: () => frame },
    fetch: async (u) => { fetched.push(String(u)); return fetchFile(u); },
    console: { ...console, error: (m) => errors.push(m) },
  }, async () => {
    const world = webtoeWorld(opts);
    world.init({ container: { appendChild() {} } });
    await fn({ world, frame, posts, fetched, errors, load: async () => { on.load?.(); await settle(); } });
  });
}
const PATCH = '{"note":"花園 & 100% #1"}';
const file = async () => new Response(PATCH);

for (const host of ['http://localhost:8080', 'http://192.168.1.20:8080']) {
  test(`webtoeWorld on ${host}: the page reads the patch and hands its text to the app`, async () => {
    const project = `${host}/examples/04-webtoe-stage/garden.webtoe.json`;
    await mount(`${host}/examples/04-webtoe-stage/`, { project }, file, async ({ frame, posts, fetched, load }) => {
      assert.deepEqual(fetched, [project]);
      assert.equal(new URL(frame.src).searchParams.get('project'), null, 'the app is not sent to an address it may not open');
      await load();
      const m = posts.find((p) => p.type === 'webtoe:load');
      assert.ok(m, 'webtoe:load posted once the app has loaded');
      assert.equal(await (await fetchReal(m.url)).text(), PATCH, 'the whole file, any character');
    });
  });
}
const fetchReal = globalThis.fetch;

test('webtoeWorld on a published https page: the app still gets the address, nothing is fetched here', async () => {
  const project = 'https://openaudiovisual.com/examples/04-webtoe-stage/garden.webtoe.json';
  await mount('https://openaudiovisual.com/examples/04-webtoe-stage/', { project }, file, async ({ frame, posts, fetched, load }) => {
    assert.equal(new URL(frame.src).searchParams.get('project'), project);
    await load();
    assert.deepEqual(fetched, []);
    assert.equal(posts.filter((p) => p.type === 'webtoe:load').length, 0);
  });
});

test('webtoeWorld: a patch that is not there is said in words, with its address', async () => {
  const project = 'http://localhost:8080/nope.webtoe.json';
  await mount('http://localhost:8080/', { project }, async () => new Response('', { status: 404, statusText: 'Not Found' }), async ({ posts, errors, load }) => {
    await load();
    assert.equal(posts.length, 0);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /could not read the patch http:\/\/localhost:8080\/nope\.webtoe\.json: 404 Not Found/);
  });
});

test('webtoeWorld: values posted before the app listened are posted again after it loads', async () => {
  await mount('https://example.com/', {}, file, async ({ world, posts, load }) => {
    world.update(0.016, { zoom: 0.9 }); world.update(0.016, { zoom: 0.9 });
    assert.equal(posts.length, 1, 'an unchanged value is not repeated');
    await load();
    world.update(0.016, { zoom: 0.9 });
    assert.deepEqual(posts.at(-1), { type: 'webtoe:ext', values: { zoom: 0.9 } });
    assert.equal(posts.length, 2);
  });
});
