import React, { useEffect, useRef, useState } from 'react';
import type { AccountType, IptvAccount } from '../types/iptv';
import { createAccountId, normalizeUrl } from '../services/iptvService';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (account: IptvAccount) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({ isOpen, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('m3u');
  const [url, setUrl] = useState('');
  const [host, setHost] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [useProxy, setUseProxy] = useState(true);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setType('m3u');
      setUrl('');
      setHost('');
      setUser('');
      setPass('');
      setUseProxy(true);
      setError('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = () => {
    setError('');
    const accountName = name.trim() || 'Lista IPTV';

    if (type === 'file') {
      const files = fileInputRef.current?.files;
      if (!files || files.length === 0) {
        setError('Selecciona un archivo .m3u primero.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const rawText = typeof e.target?.result === 'string' ? e.target.result : '';
        onSave({
          id: createAccountId(),
          name: accountName,
          type: 'file',
          rawText,
          proxy: false,
        });
      };
      reader.onerror = () => {
        setError('No se pudo leer el archivo seleccionado.');
      };
      reader.readAsText(files[0]);
      return;
    }

    if (type === 'm3u') {
      const normalized = normalizeUrl(url);
      if (!normalized) {
        setError('Escribe o pega el enlace M3U.');
        return;
      }
      onSave({
        id: createAccountId(),
        name: accountName,
        type: 'm3u',
        url: normalized,
        proxy: useProxy,
      });
      return;
    }

    const normalizedHost = normalizeUrl(host);
    const trimmedUser = user.trim();
    const trimmedPass = pass.trim();
    if (!normalizedHost || !trimmedUser || !trimmedPass) {
      setError('Completa Host, Usuario y Contraseña.');
      return;
    }

    onSave({
      id: createAccountId(),
      name: accountName,
      type: 'xtream',
      host: normalizedHost,
      user: trimmedUser,
      pass: trimmedPass,
      proxy: useProxy,
    });
  };

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-[#070b10]/95 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="flex w-full max-w-[460px] flex-col gap-2.5 rounded-xl border border-[#1f3142] bg-[#0e1620] p-5">
        <h3 id="account-modal-title" className="text-lg font-bold text-[#40eadb]">
          Nueva Cuenta IPTV
        </h3>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre (ej. Mi Lista)"
          className="iptv-input w-full rounded-lg border-2 border-[#1f3142] bg-[#070b10] px-3 py-2.5 text-[15px] text-[#edf5f7]"
        />

        <select
          value={type}
          onChange={(e) => setType(e.target.value as AccountType)}
          className="iptv-input w-full rounded-lg border-2 border-[#1f3142] bg-[#070b10] px-3 py-2.5 text-[15px] text-[#edf5f7]"
        >
          <option value="m3u">Lista M3U / M3U8 (Enlace URL)</option>
          <option value="file">Archivo M3U Local (Desde mi dispositivo)</option>
          <option value="xtream">Servidor Xtream Codes</option>
        </select>

        {type === 'm3u' && (
          <div>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://ejemplo.com/lista.m3u"
              className="iptv-input w-full rounded-lg border-2 border-[#1f3142] bg-[#070b10] px-3 py-2.5 text-[15px] text-[#edf5f7]"
            />
          </div>
        )}

        {type === 'file' && (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".m3u,.m3u8,.txt"
              className="iptv-input w-full rounded-lg border-2 border-[#1f3142] bg-[#070b10] px-3 py-2.5 text-[15px] text-[#edf5f7]"
            />
          </div>
        )}

        {type === 'xtream' && (
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="http://servidor.com:8080"
              className="iptv-input w-full rounded-lg border-2 border-[#1f3142] bg-[#070b10] px-3 py-2.5 text-[15px] text-[#edf5f7]"
            />
            <input
              type="text"
              value={user}
              onChange={(e) => setUser(e.target.value)}
              placeholder="Usuario"
              className="iptv-input w-full rounded-lg border-2 border-[#1f3142] bg-[#070b10] px-3 py-2.5 text-[15px] text-[#edf5f7]"
            />
            <input
              type="password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder="Contraseña"
              className="iptv-input w-full rounded-lg border-2 border-[#1f3142] bg-[#070b10] px-3 py-2.5 text-[15px] text-[#edf5f7]"
            />
          </div>
        )}

        {type !== 'file' && (
          <label className="flex items-center gap-2 text-[13px] text-[#a6b8c3]">
            <input
              type="checkbox"
              checked={useProxy}
              onChange={(e) => setUseProxy(e.target.checked)}
              className="w-auto accent-[#40eadb]"
            />
            <span>Usar puente de compatibilidad (Recomendado para http://)</span>
          </label>
        )}

        <div className="min-h-[18px] text-[14px] text-[#ff8095]" role="alert">
          {error}
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleSave}
            className="iptv-focusable flex-1 cursor-pointer rounded-lg border-2 border-transparent bg-[#40eadb] px-4 py-2.5 text-[15px] font-semibold text-[#070b10]"
          >
            Guardar y Cargar
          </button>
          <button
            type="button"
            onClick={onClose}
            className="iptv-focusable cursor-pointer rounded-lg border-2 border-transparent bg-[#0e1620] px-4 py-2.5 text-[15px] font-semibold text-[#edf5f7]"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};
