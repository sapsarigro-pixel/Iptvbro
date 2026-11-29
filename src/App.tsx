import { useCallback, useEffect, useState } from 'react';
import { AccountList } from './components/AccountList';
import { AccountModal } from './components/AccountModal';
import { ContentList } from './components/ContentList';
import { PlayerOverlay } from './components/PlayerOverlay';
import {
  loadAccountsFromStorage,
  loadSectionContent,
  loadXtream,
  persistAccountsToStorage,
} from './services/iptvService';
import type { ContentSection, IptvAccount, MediaItem, Section } from './types/iptv';

const TABS: { id: Section; label: string }[] = [
  { id: 'live', label: 'TV en Vivo' },
  { id: 'vod', label: 'Películas (VOD)' },
  { id: 'series', label: 'Series' },
  { id: 'accounts', label: 'Mis Cuentas' },
];

export function App() {
  const [accounts, setAccounts] = useState<IptvAccount[]>(() => loadAccountsFromStorage());
  const [activeAccount, setActiveAccount] = useState<IptvAccount | null>(() => {
    const initial = loadAccountsFromStorage();
    return initial.length > 0 ? initial[0] : null;
  });
  const [currentSection, setCurrentSection] = useState<Section>('live');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [isEpisodesView, setIsEpisodesView] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [statusText, setStatusText] = useState('Listo. Pulsa "+ Agregar cuenta" para empezar.');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [playingStream, setPlayingStream] = useState<{
    url: string;
    title: string;
    section: ContentSection;
  } | null>(null);

  const loadContent = useCallback(async (account: IptvAccount, section: ContentSection) => {
    setStatusText(`Cargando ${section.toUpperCase()}...`);
    setItems([]);
    try {
      const loaded = await loadSectionContent(account, section);
      setItems(loaded);
      setStatusText(
        loaded.length > 0
          ? `${loaded.length} elementos cargados.`
          : 'Sin elementos en esta sección.'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      setStatusText(`Error: ${message}`);
    }
  }, []);

  useEffect(() => {
    if (activeAccount) {
      void loadContent(activeAccount, 'live');
    }
    // Initial load only when saved account exists at startup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchSection = useCallback(
    (sec: Section, accountOverride?: IptvAccount | null) => {
      const targetAccount = accountOverride !== undefined ? accountOverride : activeAccount;
      setCurrentSection(sec);
      setIsEpisodesView(false);
      setFilterQuery('');

      if (sec === 'accounts') {
        setItems([]);
        setStatusText(
          accounts.length > 0
            ? 'Toca una cuenta para activarla.'
            : 'Aún no tienes cuentas guardadas.'
        );
        return;
      }

      if (!targetAccount) {
        setItems([]);
        setStatusText('No hay cuenta activa. Pulsa "+ Agregar cuenta".');
        return;
      }

      void loadContent(targetAccount, sec);
    },
    [accounts.length, activeAccount, loadContent]
  );

  const handleSaveAccount = (newAccount: IptvAccount) => {
    const updated = [...accounts, newAccount];
    setAccounts(updated);
    persistAccountsToStorage(updated);
    setActiveAccount(newAccount);
    setIsModalOpen(false);
    switchSection('live', newAccount);
  };

  const handleSelectAccount = (account: IptvAccount) => {
    setActiveAccount(account);
    switchSection('live', account);
  };

  const handleDeleteAccount = (id: string) => {
    const updated = accounts.filter((a) => a.id !== id);
    setAccounts(updated);
    persistAccountsToStorage(updated);
    const nextActive =
      activeAccount?.id === id ? (updated.length > 0 ? updated[0] : null) : activeAccount;
    setActiveAccount(nextActive);
    setStatusText(
      updated.length > 0
        ? 'Toca una cuenta para activarla.'
        : 'Aún no tienes cuentas guardadas.'
    );
  };

  const handleItemClick = async (item: MediaItem) => {
    if (
      item.seriesId !== undefined &&
      !isEpisodesView &&
      activeAccount &&
      activeAccount.type === 'xtream'
    ) {
      setIsEpisodesView(true);
      setStatusText('Cargando episodios...');
      try {
        const episodes = await loadXtream(activeAccount, 'episodes', item.seriesId);
        setItems(episodes);
        setFilterQuery('');
        setStatusText(`${episodes.length} episodios.`);
      } catch {
        setStatusText('Error episodios.');
      }
      return;
    }

    if (item.url) {
      const sec: ContentSection = currentSection === 'accounts' ? 'live' : currentSection;
      setPlayingStream({ url: item.url, title: item.title, section: sec });
    }
  };

  const handleBackToSeries = () => {
    if (activeAccount) {
      setIsEpisodesView(false);
      setFilterQuery('');
      void loadContent(activeAccount, 'series');
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#070b10] text-[#edf5f7]">
      <header className="flex items-center justify-between px-6 pt-4 pb-2">
        <div>
          <div className="text-[26px] font-extrabold leading-tight text-[#40eadb]">
            IPTV GRO
          </div>
          <div className="mt-1 h-1 w-[50px] rounded-xs bg-[#b4f56a]" />
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="iptv-focusable cursor-pointer rounded-lg border-2 border-transparent bg-[#40eadb] px-4 py-2.5 text-[15px] font-semibold text-[#070b10]"
        >
          + Agregar cuenta
        </button>
      </header>

      <nav className="flex gap-2.5 overflow-x-auto border-b border-[#16222f] px-6 py-2.5">
        {TABS.map((tab) => {
          const isActive = currentSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchSection(tab.id)}
              className={`iptv-focusable shrink-0 cursor-pointer rounded-lg border-2 px-4 py-2.5 text-[15px] font-semibold whitespace-nowrap ${
                isActive
                  ? 'border-[#40eadb] bg-[#142433] text-[#40eadb]'
                  : 'border-transparent bg-[#0e1620] text-[#edf5f7]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <main className="flex-1 overflow-y-auto px-6 py-4">
        {currentSection !== 'accounts' && (
          <div className="mb-3 max-w-[1100px]">
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Buscar canal, película o serie..."
              className="iptv-input w-full rounded-lg border-2 border-[#1f3142] bg-[#070b10] px-3 py-2.5 text-[15px] text-[#edf5f7]"
            />
          </div>
        )}

        {currentSection === 'accounts' ? (
          <AccountList
            accounts={accounts}
            activeAccount={activeAccount}
            onSelect={handleSelectAccount}
            onDelete={handleDeleteAccount}
          />
        ) : (
          <ContentList
            items={items}
            filterQuery={filterQuery}
            isEpisodesView={isEpisodesView}
            onBackToSeries={handleBackToSeries}
            onItemClick={handleItemClick}
          />
        )}
      </main>

      <div className="bg-[#0a1017] px-6 py-2.5 text-[14px] text-[#b4f56a]">
        {statusText}
      </div>

      <AccountModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveAccount}
      />

      <PlayerOverlay stream={playingStream} onClose={() => setPlayingStream(null)} />
    </div>
  );
}

export default App;
