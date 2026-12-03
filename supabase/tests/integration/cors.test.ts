/**
 * La web llama a draw-group desde otro origen. Se levanta la función con Deno, sin el
 * proxy de Supabase local: ese proxy agrega CORS por su cuenta y tapa la falta en la función.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

let url = '';
let deno: ReturnType<typeof spawn>;

function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      server.close(() => resolve(port));
    });
  });
}

before(async () => {
  const port = await freePort();
  url = `http://127.0.0.1:${port}/`;
  deno = spawn('deno', ['run', '--allow-net', '--allow-env', 'supabase/functions/draw-group/index.ts'], {
    env: {
      ...process.env,
      DENO_SERVE_ADDRESS: `tcp:127.0.0.1:${port}`,
      SUPABASE_URL: 'http://127.0.0.1:1',
      SUPABASE_SERVICE_ROLE_KEY: 'prueba',
    },
    stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    if (await fetch(url).then(() => true, () => false)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('La función no levantó');
});

after(() => deno.kill());

test('responde el preflight', async () => {
  const res = await fetch(url, { method: 'OPTIONS' });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  for (const header of ['authorization', 'apikey', 'content-type', 'x-client-info']) {
    assert.match(res.headers.get('access-control-allow-headers') ?? '', new RegExp(header));
  }
});

test('los errores también llevan la cabecera', async () => {
  const res = await fetch(url, { method: 'POST' });
  assert.equal(res.status, 401);
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
});
