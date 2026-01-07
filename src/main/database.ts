import Database from 'better-sqlite3';
import { app } from 'electron';
import * as path from 'path';
import { Transaction, WatchlistItem, TransactionFilter } from '../shared/types';

export interface DatabaseInstance {
  getTransactions(filter: TransactionFilter): Transaction[];
  saveTransaction(transaction: Transaction): void;
  saveTransactions(transactions: Transaction[]): void;
  getWatchlist(): WatchlistItem[];
  addToWatchlist(item: Omit<WatchlistItem, 'id'>): void;
  removeFromWatchlist(ticker: string): void;
  close(): void;
}

export function setupDatabase(): DatabaseInstance {
  const userDataPath = app.getPath('userData');
  const dbPath = path.join(userDataPath, 'insider-track.db');
  
  const db = new Database(dbPath);
  
  // Enable WAL mode for better performance
  db.pragma('journal_mode = WAL');
  
  // Create tables
  db.exec(`
    -- Companies table
    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticker TEXT UNIQUE NOT NULL,
      name TEXT,
      cik TEXT,
      sector TEXT,
      industry TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    -- Transactions table
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticker TEXT NOT NULL,
      company_name TEXT,
      insider_name TEXT NOT NULL,
      insider_title TEXT,
      transaction_date DATE NOT NULL,
      filing_date DATE NOT NULL,
      transaction_code TEXT NOT NULL,
      shares INTEGER NOT NULL,
      price_per_share REAL,
      total_value REAL,
      shares_owned INTEGER,
      ownership_change REAL,
      is_10b5_plan INTEGER DEFAULT 0,
      sec_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(ticker, insider_name, transaction_date, transaction_code, shares)
    );
    
    -- Watchlist table
    CREATE TABLE IF NOT EXISTS watchlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticker TEXT UNIQUE NOT NULL,
      company_name TEXT,
      added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      notes TEXT,
      group_name TEXT
    );
    
    -- Indexes for better query performance
    CREATE INDEX IF NOT EXISTS idx_transactions_ticker ON transactions(ticker);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
    CREATE INDEX IF NOT EXISTS idx_transactions_code ON transactions(transaction_code);
    CREATE INDEX IF NOT EXISTS idx_transactions_filing ON transactions(filing_date);
  `);
  
  // Prepared statements
  const insertTransaction = db.prepare(`
    INSERT OR IGNORE INTO transactions (
      ticker, company_name, insider_name, insider_title,
      transaction_date, filing_date, transaction_code,
      shares, price_per_share, total_value, shares_owned,
      ownership_change, is_10b5_plan, sec_url
    ) VALUES (
      @ticker, @companyName, @insiderName, @insiderTitle,
      @transactionDate, @filingDate, @transactionCode,
      @shares, @pricePerShare, @totalValue, @sharesOwned,
      @ownershipChange, @is10b5Plan, @secUrl
    )
  `);
  
  const insertWatchlist = db.prepare(`
    INSERT OR REPLACE INTO watchlist (ticker, company_name, notes, group_name)
    VALUES (@ticker, @companyName, @notes, @groupName)
  `);
  
  const deleteWatchlist = db.prepare(`
    DELETE FROM watchlist WHERE ticker = ?
  `);
  
  const selectWatchlist = db.prepare(`
    SELECT ticker, company_name as companyName, added_at as addedAt, notes, group_name as groupName
    FROM watchlist ORDER BY added_at DESC
  `);
  
  return {
    getTransactions(filter: TransactionFilter): Transaction[] {
      let query = `
        SELECT 
          id, ticker, company_name as companyName, insider_name as insiderName,
          insider_title as insiderTitle, transaction_date as transactionDate,
          filing_date as filingDate, transaction_code as transactionCode,
          shares, price_per_share as pricePerShare, total_value as totalValue,
          shares_owned as sharesOwned, ownership_change as ownershipChange,
          is_10b5_plan as is10b5Plan, sec_url as secUrl, created_at as createdAt
        FROM transactions
        WHERE 1=1
      `;
      const params: unknown[] = [];
      
      if (filter.tickers && filter.tickers.length > 0) {
        query += ` AND ticker IN (${filter.tickers.map(() => '?').join(',')})`;
        params.push(...filter.tickers);
      }
      
      if (filter.dateRange) {
        query += ` AND transaction_date BETWEEN ? AND ?`;
        params.push(filter.dateRange.start, filter.dateRange.end);
      }
      
      if (filter.transactionCodes && filter.transactionCodes.length > 0) {
        query += ` AND transaction_code IN (${filter.transactionCodes.map(() => '?').join(',')})`;
        params.push(...filter.transactionCodes);
      }
      
      if (filter.minValue !== undefined) {
        query += ` AND total_value >= ?`;
        params.push(filter.minValue);
      }
      
      if (filter.maxValue !== undefined) {
        query += ` AND total_value <= ?`;
        params.push(filter.maxValue);
      }
      
      query += ` ORDER BY transaction_date DESC, filing_date DESC LIMIT 1000`;
      
      return db.prepare(query).all(...params) as Transaction[];
    },
    
    saveTransaction(transaction: Transaction): void {
      insertTransaction.run({
        ticker: transaction.ticker,
        companyName: transaction.companyName || null,
        insiderName: transaction.insiderName,
        insiderTitle: transaction.insiderTitle || null,
        transactionDate: transaction.transactionDate,
        filingDate: transaction.filingDate,
        transactionCode: transaction.transactionCode,
        shares: transaction.shares,
        pricePerShare: transaction.pricePerShare || null,
        totalValue: transaction.totalValue || null,
        sharesOwned: transaction.sharesOwned || null,
        ownershipChange: transaction.ownershipChange || null,
        is10b5Plan: transaction.is10b5Plan ? 1 : 0,
        secUrl: transaction.secUrl || null,
      });
    },
    
    saveTransactions(transactions: Transaction[]): void {
      const insertMany = db.transaction((txns: Transaction[]) => {
        for (const txn of txns) {
          this.saveTransaction(txn);
        }
      });
      insertMany(transactions);
    },
    
    getWatchlist(): WatchlistItem[] {
      return selectWatchlist.all() as WatchlistItem[];
    },
    
    addToWatchlist(item: Omit<WatchlistItem, 'id'>): void {
      insertWatchlist.run({
        ticker: item.ticker,
        companyName: item.companyName || null,
        notes: item.notes || null,
        groupName: item.groupName || null,
      });
    },
    
    removeFromWatchlist(ticker: string): void {
      deleteWatchlist.run(ticker);
    },
    
    close(): void {
      db.close();
    },
  };
}
