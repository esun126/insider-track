import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, Transaction, TransactionFilter, WatchlistItem } from '../shared/types';

// Expose protected methods to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  getTransactions: (filter: TransactionFilter) => 
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_TRANSACTIONS, filter),
  
  saveTransaction: (transaction: Transaction) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_SAVE_TRANSACTION, transaction),
  
  getWatchlist: () =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_WATCHLIST),
  
  addToWatchlist: (item: Omit<WatchlistItem, 'id'>) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_ADD_TO_WATCHLIST, item),
  
  removeFromWatchlist: (ticker: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_REMOVE_FROM_WATCHLIST, ticker),
  
  // Data fetching
  fetchInsiderData: (ticker: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FETCH_INSIDER_DATA, ticker),
  
  fetchCompanyInfo: (ticker: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FETCH_COMPANY_INFO, ticker),
  
  // Settings
  getSettings: () =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_SETTINGS),
  
  setSettings: (settings: Record<string, unknown>) =>
    ipcRenderer.invoke(IPC_CHANNELS.SET_SETTINGS, settings),
  
  // Events
  onDataUpdate: (callback: (data: unknown) => void) => {
    ipcRenderer.on('data-update', (_, data) => callback(data));
  },
  
  offDataUpdate: () => {
    ipcRenderer.removeAllListeners('data-update');
  },
});

// Type declarations for renderer process
declare global {
  interface Window {
    electronAPI: {
      getTransactions: (filter: TransactionFilter) => Promise<Transaction[]>;
      saveTransaction: (transaction: Transaction) => Promise<void>;
      getWatchlist: () => Promise<WatchlistItem[]>;
      addToWatchlist: (item: Omit<WatchlistItem, 'id'>) => Promise<void>;
      removeFromWatchlist: (ticker: string) => Promise<void>;
      fetchInsiderData: (ticker: string) => Promise<Transaction[]>;
      fetchCompanyInfo: (ticker: string) => Promise<{ name: string; sector: string } | null>;
      getSettings: () => Promise<Record<string, unknown>>;
      setSettings: (settings: Record<string, unknown>) => Promise<void>;
      onDataUpdate: (callback: (data: unknown) => void) => void;
      offDataUpdate: () => void;
    };
  }
}
