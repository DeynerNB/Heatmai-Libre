import test from 'node:test';
import assert from 'node:assert/strict';
import { searchVideos } from '../src/js/core/youtube-search.js';

const reply = (ok, status, body) => async () => ({ ok, status, json: async () => body });

test('convierte los resultados de YouTube', async () => {
  const item = { id: { videoId: 'abc' }, snippet: { title: 'T', channelTitle: 'C', thumbnails: { default: { url: 'u' } } } };
  assert.deepEqual(await searchVideos('x', 'k', { request: reply(true, 200, { items: [item], nextPageToken: 'n' }) }),
    { videos: [{ id: 'abc', title: 'T', channel: 'C', thumbnail: 'u' }], next: 'n' });
});

test('avisa cuando se acaba la cuota', async () => {
  const body = { error: { errors: [{ reason: 'quotaExceeded' }] } };
  await assert.rejects(searchVideos('x', 'k', { request: reply(false, 403, body) }), /búsquedas de hoy/);
});

test('pide 15 resultados y la página siguiente', async () => {
  let url;
  const request = async value => { url = new URL(value); return { ok: true, json: async () => ({ items: [] }) }; };
  assert.equal((await searchVideos('x', 'k', { pageToken: 'abc', request })).next, null);
  assert.equal(url.searchParams.get('maxResults'), '15');
  assert.equal(url.searchParams.get('pageToken'), 'abc');
});
