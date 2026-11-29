import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import type { ContentSection } from '../types/iptv';

interface PlayerOverlayProps {
  stream: { url: string; title: string; section: ContentSection } | null;
  onClose: () => void;
}

export const PlayerOverlay: React.FC<PlayerOverlayProps> = ({ stream, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playerError, setPlayerError] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stream) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stream, onClose]);

  useEffect(() => {
    const video = videoRef.current;
    if (!stream || !video) return;

    setPlayerError('');
    let hls: Hls | null = null;
    const cleanUrl = stream.url.toLowerCase().split('?')[0];
    const shouldUseHls =
      Hls.isSupported() &&
      (cleanUrl.endsWith('.m3u8') ||
        (!cleanUrl.endsWith('.mp4') && !cleanUrl.endsWith('.mkv') && stream.section === 'live'));

    if (shouldUseHls) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(stream.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {
          // Autoplay may be blocked by browser policy; native controls remain active
        });
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setPlayerError('No se pudo reproducir la transmisión. Verifica el enlace o el formato.');
        }
      });
    } else {
      video.src = stream.url;
      video.play().catch(() => {
        // User can press play using video controls
      });
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [stream]);

  if (!stream) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black"
      role="dialog"
      aria-modal="true"
      aria-label={`Reproductor: ${stream.title}`}
    >
      <div className="absolute top-0 right-0 left-0 z-55 flex items-center justify-between bg-gradient-to-b from-black/85 to-transparent px-6 py-4">
        <span className="truncate pr-4 text-[17px] font-bold text-[#40eadb]">
          {stream.title}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="iptv-focusable shrink-0 cursor-pointer rounded-lg border-2 border-transparent bg-[#0e1620] px-4 py-2 text-[15px] font-semibold text-[#edf5f7]"
        >
          Cerrar (Atrás)
        </button>
      </div>

      {playerError && (
        <div className="absolute top-20 right-6 left-6 z-55 rounded-lg border border-[#ff8095]/40 bg-[#3b141c]/90 px-4 py-2.5 text-sm text-[#ff8095]">
          {playerError}
        </div>
      )}

      <video
        ref={videoRef}
        controls
        playsInline
        onError={() =>
          setPlayerError('No se pudo cargar el stream en el navegador.')
        }
        className="h-full w-full bg-black object-contain"
      />
    </div>
  );
};
