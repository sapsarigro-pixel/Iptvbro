import type { ContentSection, IptvAccount, MediaItem, XtreamAccount } from '../types/iptv';

const STORAGE_KEY = 'iptv_gro_accounts';

export function createAccountId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeUrl(u: string): string {
  let trimmed = (u || '').trim();
  if (trimmed && !/^https?:\/\//i.test(trimmed)) {
    trimmed = 'http://' + trimmed;
  }
  return trimmed.replace(/\/+$/, '');
}

export function loadAccountsFromStorage(): IptvAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        ...(item as Omit<IptvAccount, 'id'>),
        id: typeof item.id === 'string' ? item.id : createAccountId(),
      })) as IptvAccount[];
  } catch {
    return [];
  }
}

export function persistAccountsToStorage(accounts: IptvAccount[]): void {
  try {
    const persistable = accounts.filter((a) => a.type !== 'file');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
  } catch {
    // Ignore storage quota errors
  }
}

export async function smartFetch(targetUrl: string, useProxy: boolean): Promise<string> {
  try {
    const directRes = await fetch(targetUrl);
    if (directRes.ok) {
      return await directRes.text();
    }
  } catch {
    // Fall through to compatibility proxy if enabled
  }

  if (!useProxy) {
    throw new Error('Bloqueo CORS / HTTP');
  }

  const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
  const proxyRes = await fetch(proxyUrl);
  if (!proxyRes.ok) {
    throw new Error(`Error puente ${proxyRes.status}`);
  }
  return await proxyRes.text();
}

export function parseM3U(text: string, section: ContentSection): MediaItem[] {
  const lines = text.split(/\r?\n/);
  const items: MediaItem[] = [];
  let title = '';
  let group = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF')) {
      const commaIdx = line.lastIndexOf(',');
      title = commaIdx !== -1 ? line.slice(commaIdx + 1).trim() : 'Canal';
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      group = groupMatch ? groupMatch[1] : '';
    } else if (!line.startsWith('#')) {
      const cleanUrl = line.toLowerCase().split('?')[0];
      let detectedSection: ContentSection = 'live';
      if (cleanUrl.includes('/series/')) {
        detectedSection = 'series';
      } else if (
        cleanUrl.includes('/movie/') ||
        /\.(mp4|mkv|mov|m4v|webm|mpd)$/.test(cleanUrl)
      ) {
        detectedSection = 'vod';
      }

      if (detectedSection === section) {
        items.push({
          title: title || 'Canal',
          group,
          url: line,
        });
      }
      title = '';
      group = '';
    }
  }

  return items;
}

interface XtreamStreamEntry {
  name?: string;
  stream_id?: string | number;
  series_id?: string | number;
  container_extension?: string;
  category_name?: string;
}

interface XtreamEpisodeEntry {
  id: string | number;
  episode_num?: string | number;
  title?: string;
  container_extension?: string;
}

interface XtreamSeriesInfoResponse {
  episodes?: Record<string, XtreamEpisodeEntry[]>;
}

export async function loadXtream(
  acc: XtreamAccount,
  section: ContentSection | 'episodes',
  seriesId?: string | number
): Promise<MediaItem[]> {
  const base = `${acc.host}/player_api.php?username=${encodeURIComponent(acc.user)}&password=${encodeURIComponent(acc.pass)}`;

  if (section === 'episodes' && seriesId !== undefined) {
    const raw = await smartFetch(`${base}&action=get_series_info&series_id=${seriesId}`, acc.proxy);
    const dEp = JSON.parse(raw) as XtreamSeriesInfoResponse;
    const list: MediaItem[] = [];

    if (dEp.episodes) {
      Object.keys(dEp.episodes).forEach((seasonKey) => {
        const eps = dEp.episodes?.[seasonKey] || [];
        eps.forEach((ep) => {
          list.push({
            title: `T${seasonKey} · E${ep.episode_num ?? ''} ${ep.title || ''}`.trim(),
            group: `Temporada ${seasonKey}`,
            url: `${acc.host}/series/${acc.user}/${acc.pass}/${ep.id}.${ep.container_extension || 'mp4'}`,
          });
        });
      });
    }

    return list;
  }

  const action =
    section === 'vod'
      ? 'get_vod_streams'
      : section === 'series'
        ? 'get_series'
        : 'get_live_streams';
  const folder = section === 'vod' ? 'movie' : 'live';

  const raw = await smartFetch(`${base}&action=${action}`, acc.proxy);
  const data = JSON.parse(raw) as unknown;

  if (!Array.isArray(data)) {
    throw new Error('Respuesta Xtream inválida');
  }

  return (data as XtreamStreamEntry[]).map((entry) => {
    if (section === 'series') {
      return {
        title: entry.name || 'Serie',
        group: 'Serie',
        seriesId: entry.series_id,
      };
    }

    const ext = section === 'vod' ? entry.container_extension || 'mp4' : 'm3u8';
    return {
      title: entry.name || 'Sin título',
      group: entry.category_name || '',
      url: `${acc.host}/${folder}/${acc.user}/${acc.pass}/${entry.stream_id}.${ext}`,
    };
  });
}

export async function loadSectionContent(
  account: IptvAccount,
  section: ContentSection
): Promise<MediaItem[]> {
  if (account.type === 'file') {
    return parseM3U(account.rawText, section);
  }
  if (account.type === 'm3u') {
    const text = await smartFetch(account.url, account.proxy);
    return parseM3U(text, section);
  }
  return loadXtream(account, section);
}
