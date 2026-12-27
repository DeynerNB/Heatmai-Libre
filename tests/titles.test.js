import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchTitles } from '../src/js/core/youtube-search.js';

test('pide los títulos que faltan en una sola llamada', async () => {
  let url;
  const request = async u => { url = u; return { ok: true, json: async () => ({ items: [{ id: 'a', snippet: { title: 'Sapphire' } }] }) }; };
  assert.deepEqual(await fetchTitles(['a', 'b'], 'k', { request }), [{ id: 'a', title: 'Sapphire' }]);
  assert.match(url, /videos\?.*id=a%2Cb/);
  assert.deepEqual(await fetchTitles(['a'], 'k', { request: async () => ({ ok: false }) }), []);
});
