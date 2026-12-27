// Búsqueda con YouTube Data API v3 (100 búsquedas al día por defecto)
const ENDPOINT = 'https://www.googleapis.com/youtube/v3/search';

export async function searchVideos(query, key, request = fetch) {
  const params = new URLSearchParams({
    part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '10', q: query, key,
  });
  const response = await request(`${ENDPOINT}?${params}`);
  const body = await response.json();
  if (!response.ok) {
    const reason = body.error?.errors?.[0]?.reason;
    if (reason === 'quotaExceeded' || response.status === 429) throw new Error('Se acabaron las búsquedas de hoy');
    throw new Error(body.error?.message ?? `YouTube respondió ${response.status}`);
  }
  return body.items.map(({ id, snippet }) => ({
    id: id.videoId,
    title: snippet.title,
    channel: snippet.channelTitle,
    thumbnail: snippet.thumbnails.default.url,
  }));
}
