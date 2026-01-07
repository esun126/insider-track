import { create } from 'zustand';
import { Transaction, WatchlistItem, TransactionFilter } from '../../shared/types';

interface AppState {
  // Transactions
  transactions: Transaction[];
  isLoadingTransactions: boolean;
  transactionFilter: TransactionFilter;
  
  // Watchlist
  watchlist: WatchlistItem[];
  isLoadingWatchlist: boolean;
  
  // Actions
  setTransactions: (transactions: Transaction[]) => void;
  setIsLoadingTransactions: (loading: boolean) => void;
  setTransactionFilter: (filter: TransactionFilter) => void;
  
  setWatchlist: (watchlist: WatchlistItem[]) => void;
  setIsLoadingWatchlist: (loading: boolean) => void;
  addToWatchlist: (item: WatchlistItem) => void;
  removeFromWatchlist: (ticker: string) => void;
  
  // Data fetching
  fetchTransactions: (filter?: TransactionFilter) => Promise<void>;
  fetchWatchlist: () => Promise<void>;
  fetchInsiderData: (ticker: string) => Promise<Transaction[]>;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  transactions: [],
  isLoadingTransactions: false,
  transactionFilter: {},
  
  watchlist: [],
  isLoadingWatchlist: false,
  
  // Transaction actions
  setTransactions: (transactions) => set({ transactions }),
  setIsLoadingTransactions: (loading) => set({ isLoadingTransactions: loading }),
  setTransactionFilter: (filter) => set({ transactionFilter: filter }),
  
  // Watchlist actions
  setWatchlist: (watchlist) => set({ watchlist }),
  setIsLoadingWatchlist: (loading) => set({ isLoadingWatchlist: loading }),
  addToWatchlist: (item) => set((state) => ({ 
    watchlist: [...state.watchlist, item] 
  })),
  removeFromWatchlist: (ticker) => set((state) => ({ 
    watchlist: state.watchlist.filter(w => w.ticker !== ticker) 
  })),
  
  // Data fetching
  fetchTransactions: async (filter) => {
    set({ isLoadingTransactions: true });
    try {
      const currentFilter = filter || get().transactionFilter;
      const transactions = await window.electronAPI.getTransactions(currentFilter);
      set({ transactions, transactionFilter: currentFilter });
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      set({ isLoadingTransactions: false });
    }
  },
  
  fetchWatchlist: async () => {
    set({ isLoadingWatchlist: true });
    try {
      const watchlist = await window.electronAPI.getWatchlist();
      set({ watchlist });
    } catch (error) {
      console.error('Error fetching watchlist:', error);
    } finally {
      set({ isLoadingWatchlist: false });
    }
  },
  
  fetchInsiderData: async (ticker: string) => {
    try {
      const transactions = await window.electronAPI.fetchInsiderData(ticker);
      return transactions;
    } catch (error) {
      console.error(`Error fetching insider data for ${ticker}:`, error);
      return [];
    }
  },
}));
