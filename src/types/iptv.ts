export type Section = 'live' | 'vod' | 'series' | 'accounts';
export type ContentSection = Exclude<Section, 'accounts'>;
export type AccountType = 'm3u' | 'file' | 'xtream';

export interface M3uAccount {
  id: string;
  name: string;
  type: 'm3u';
  url: string;
  proxy: boolean;
}

export interface FileAccount {
  id: string;
  name: string;
  type: 'file';
  rawText: string;
  proxy: false;
}

export interface XtreamAccount {
  id: string;
  name: string;
  type: 'xtream';
  host: string;
  user: string;
  pass: string;
  proxy: boolean;
}

export type IptvAccount = M3uAccount | FileAccount | XtreamAccount;

export interface MediaItem {
  title: string;
  group: string;
  url?: string;
  seriesId?: string | number;
}
