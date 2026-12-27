import test from 'node:test';
import assert from 'node:assert/strict';
import { videoId } from '../src/js/core/video-id.js';

test('reconoce los enlaces de YouTube', () => {
  const id = 'abcDEF12_-3';
  for (const link of [
    `https://youtu.be/${id}?si=xyz`, `https://www.youtube.com/watch?v=${id}&t=5`,
    `https://m.youtube.com/watch?app=desktop&v=${id}`, `https://music.youtube.com/watch?v=${id}`,
    `https://youtube.com/shorts/${id}`,
  ]) assert.equal(videoId(link), id, link);
  assert.equal(videoId('https://example.com/watch'), null);
  assert.equal(videoId(''), null);
  assert.equal(videoId('electronica'), null); // 11 letras: es una búsqueda
});
