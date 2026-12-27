import test from 'node:test';
import assert from 'node:assert/strict';
import { searchVideos } from '../src/js/core/youtube-search.js';

const reply = (ok, status, body) => async () => ({ ok, status, json: async () => body });

test('convierte los resultados de YouTube', async () => {
  const item = { id: { videoId: 'abc' }, snippet: { title: 'T', channelTitle: 'C', thumbnails: { default: { url: 'u' } } } };
  assert.deepEqual(await searchVideos('x', 'k', reply(true, 200, { items: [item] })),
    [{ id: 'abc', title: 'T', channel: 'C', thumbnail: 'u' }]);
});

test('avisa cuando se acaba la cuota', async () => {
  const body = { error: { errors: [{ reason: 'quotaExceeded' }] } };
  await assert.rejects(searchVideos('x', 'k', reply(false, 403, body)), /búsquedas de hoy/);
});
