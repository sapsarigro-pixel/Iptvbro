import React from 'react';
import type { MediaItem } from '../types/iptv';

interface ContentListProps {
  items: MediaItem[];
  filterQuery: string;
  isEpisodesView: boolean;
  onBackToSeries: () => void;
  onItemClick: (item: MediaItem) => void;
}

export const ContentList: React.FC<ContentListProps> = ({
  items,
  filterQuery,
  isEpisodesView,
  onBackToSeries,
  onItemClick,
}) => {
  const query = filterQuery.trim().toLowerCase();
  const filtered = items
    .filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        (item.group && item.group.toLowerCase().includes(query))
    )
    .slice(0, 300);

  return (
    <div className="flex max-w-[1100px] flex-col gap-2">
      {isEpisodesView && (
        <button
          type="button"
          onClick={onBackToSeries}
          className="iptv-focusable mb-1 self-start cursor-pointer rounded-lg border-2 border-[#1f3142] bg-[#0e1620] px-4 py-2 text-[14px] font-semibold text-[#40eadb]"
        >
          ← Volver a Series
        </button>
      )}
      {filtered.map((item, idx) => (
        <button
          key={`${item.seriesId ?? item.url ?? item.title}-${idx}`}
          type="button"
          onClick={() => onItemClick(item)}
          className="iptv-focusable flex cursor-pointer items-center justify-between rounded-lg border-2 border-transparent bg-[#0e1620] px-4 py-2.5 text-left text-[15px] font-semibold text-[#edf5f7]"
        >
          <span className="truncate">{item.title}</span>
          {item.group && (
            <span className="ml-2.5 shrink-0 text-[13px] font-normal text-[#a6b8c3]">
              {item.group}
            </span>
          )}
        </button>
      ))}
    </div>
  );
};
