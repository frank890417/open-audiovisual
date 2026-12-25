// A busy port is the first error a class meets: two terminals, two `node serve.js`. Until 2026-12-25 the second one
// printed Node's stack trace ("Unhandled 'error' event … EADDRINUSE"), and `node serve.js abc` died the same way.
// Every server a student starts by hand says in words what happened and what to type next, and exits 1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const run = (args) => new Promise((resolve, reject) => {
  const p = spawn(process.execPath, args, { cwd: ROOT });
  let err = '';
  p.stderr.on('data', (d) => { err += d; });
  const late = setTimeout(() => { p.kill(); reject(new Error(`${args.join(' ')} was still running after 15 s: it should have stopped`)); }, 15000);
  p.on('close', (code) => { clearTimeout(late); resolve({ code, err }); });
});
const plain = ({ code, err }, what) => {
  assert.equal(code, 1, `${what}: exits 1`);
  assert.doesNotMatch(err, /^\s+at |Unhandled|node:/m, `${what}: no stack trace`);
};

const SERVERS = [
  ['serve.js', (port) => `node serve.js ${port + 1}`],
  ['packages/relay/server.js', (port) => `node packages/relay/server.js ${port + 1}`],
  ['packages/osc/bridges/osc-bridge.js', (port) => `node packages/osc/bridges/osc-bridge.js ${port + 1}`],
  ['packages/monitor/server.js', () => 'docs/troubleshooting.md'],   // pages look for the monitor on one port: a new number alone would not help
];
for (const [file, next] of SERVERS) {
  test(`${file} on a busy port: one plain message with the next thing to do`, async () => {
    const busy = net.createServer();
    await new Promise((ok) => busy.listen(0, ok));
    try {
      const { port } = busy.address();
      const r = await run([file, String(port)]);
      plain(r, file);
      assert.ok(r.err.includes(`port ${port} is already in use`), r.err);
      assert.ok(r.err.includes(next(port)), `says what to do next: ${r.err}`);
    } finally { busy.close(); }
  });
}

test('node serve.js with something that is not a port says so', async () => {
  for (const bad of ['abc', '99999', '80.5']) {
    const r = await run(['serve.js', bad]);
    plain(r, bad);
    assert.ok(r.err.includes(`"${bad}" is not a port number`), r.err);
  }
});
