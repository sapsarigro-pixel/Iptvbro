import React from 'react';
import type { IptvAccount } from '../types/iptv';

interface AccountListProps {
  accounts: IptvAccount[];
  activeAccount: IptvAccount | null;
  onSelect: (account: IptvAccount) => void;
  onDelete: (id: string) => void;
}

export const AccountList: React.FC<AccountListProps> = ({
  accounts,
  activeAccount,
  onSelect,
  onDelete,
}) => {
  if (accounts.length === 0) {
    return null;
  }

  return (
    <div className="flex max-w-[1100px] flex-col gap-2">
      {accounts.map((acc) => {
        const isActive = activeAccount?.id === acc.id;
        return (
          <div
            key={acc.id}
            className="flex items-center justify-between rounded-lg border-2 border-transparent bg-[#0e1620] px-4 py-2.5 text-left"
          >
            <button
              type="button"
              onClick={() => onSelect(acc)}
              className="iptv-focusable flex-1 cursor-pointer border-0 bg-transparent text-left text-[15px] font-semibold text-[#edf5f7]"
            >
              <div>
                <strong>
                  {acc.name}
                  {isActive ? ' ★' : ''}
                </strong>
                <div className="mt-0.5 text-[13px] font-normal text-[#a6b8c3]">
                  {acc.type.toUpperCase()}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onDelete(acc.id)}
              className="iptv-focusable ml-3 shrink-0 cursor-pointer rounded-lg border-2 border-transparent bg-[#3b141c] px-3 py-2 text-[13px] font-semibold text-[#ff8095]"
            >
              Eliminar
            </button>
          </div>
        );
      })}
    </div>
  );
};
