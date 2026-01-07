import { ipcMain } from 'electron';
import { DatabaseInstance } from './database';
import { DataFetcher } from './data-fetcher';
import { IPC_CHANNELS, TransactionFilter, Transaction, WatchlistItem } from '../shared/types';
import Store from 'electron-store';

const store = new Store();

export function setupIpcHandlers(db: DatabaseInstance, dataFetcher: DataFetcher): void {
  // Database operations
  ipcMain.handle(IPC_CHANNELS.DB_GET_TRANSACTIONS, async (_, filter: TransactionFilter) => {
    try {
      return db.getTransactions(filter);
    } catch (error) {
      console.error('Error getting transactions:', error);
      return [];
    }
  });
  
  ipcMain.handle(IPC_CHANNELS.DB_SAVE_TRANSACTION, async (_, transaction: Transaction) => {
    try {
      db.saveTransaction(transaction);
    } catch (error) {
      console.error('Error saving transaction:', error);
      throw error;
    }
  });
  
  ipcMain.handle(IPC_CHANNELS.DB_GET_WATCHLIST, async () => {
    try {
      return db.getWatchlist();
    } catch (error) {
      console.error('Error getting watchlist:', error);
      return [];
    }
  });
  
  ipcMain.handle(IPC_CHANNELS.DB_ADD_TO_WATCHLIST, async (_, item: Omit<WatchlistItem, 'id'>) => {
    try {
      db.addToWatchlist(item);
    } catch (error) {
      console.error('Error adding to watchlist:', error);
      throw error;
    }
  });
  
  ipcMain.handle(IPC_CHANNELS.DB_REMOVE_FROM_WATCHLIST, async (_, ticker: string) => {
    try {
      db.removeFromWatchlist(ticker);
    } catch (error) {
      console.error('Error removing from watchlist:', error);
      throw error;
    }
  });
  
  // Data fetching
  ipcMain.handle(IPC_CHANNELS.FETCH_INSIDER_DATA, async (_, ticker: string) => {
    try {
      const transactions = await dataFetcher.fetchInsiderData(ticker);
      
      // Save to database
      if (transactions.length > 0) {
        transactions.forEach(txn => db.saveTransaction(txn));
      }
      
      return transactions;
    } catch (error) {
      console.error(`Error fetching insider data for ${ticker}:`, error);
      return [];
    }
  });
  
  ipcMain.handle(IPC_CHANNELS.FETCH_COMPANY_INFO, async (_, ticker: string) => {
    // For now, return null - could integrate with Yahoo Finance or other APIs
    return null;
  });
  
  // Settings
  ipcMain.handle(IPC_CHANNELS.GET_SETTINGS, async () => {
    return store.store;
  });
  
  ipcMain.handle(IPC_CHANNELS.SET_SETTINGS, async (_, settings: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(settings)) {
      store.set(key, value);
    }
  });
}
