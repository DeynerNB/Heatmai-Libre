// Búsqueda con YouTube Data API v3 (100 búsquedas al día por defecto)
const ENDPOINT = 'https://www.googleapis.com/youtube/v3/search';

export const PAGE_SIZE = 15;

// pageToken: el que devolvió la página anterior, para pedir la siguiente
export async function searchVideos(query, key, { pageToken, request = fetch } = {}) {
  const params = new URLSearchParams({
    part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: String(PAGE_SIZE), q: query, key,
  });
  if (pageToken) params.set('pageToken', pageToken);
  const response = await request(`${ENDPOINT}?${params}`);
  const body = await response.json();
  if (!response.ok) {
    const reason = body.error?.errors?.[0]?.reason;
    if (reason === 'quotaExceeded' || response.status === 429) throw new Error('Se acabaron las búsquedas de hoy');
    throw new Error(body.error?.message ?? `YouTube respondió ${response.status}`);
  }
  const videos = body.items.map(({ id, snippet }) => ({
    id: id.videoId,
    title: snippet.title,
    channel: snippet.channelTitle,
    thumbnail: snippet.thumbnails.default.url,
  }));
  return { videos, next: body.nextPageToken ?? null };
}
