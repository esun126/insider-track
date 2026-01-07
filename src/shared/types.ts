// Transaction codes and their classifications
export type TransactionCode = 
  | 'P' | 'S' | 'V'  // Open market
  | 'A' | 'D' | 'F' | 'I' | 'M' | 'C' | 'E' | 'H' | 'O' | 'X' | 'G' | 'L' | 'W' | 'Z' | 'J' | 'K' | 'U';  // Non-open market

export type MarketType = 'open' | 'non-open';
export type TransactionDirection = 'buy' | 'sell' | 'other';

export interface TransactionCodeInfo {
  code: TransactionCode;
  description: string;
  descriptionZh: string;
  marketType: MarketType;
  direction: TransactionDirection;
  signalValue: 'high' | 'medium' | 'low';
}

export const TRANSACTION_CODES: Record<TransactionCode, TransactionCodeInfo> = {
  'P': { code: 'P', description: 'Open market purchase', descriptionZh: '公开市场买入', marketType: 'open', direction: 'buy', signalValue: 'high' },
  'S': { code: 'S', description: 'Open market sale', descriptionZh: '公开市场卖出', marketType: 'open', direction: 'sell', signalValue: 'medium' },
  'V': { code: 'V', description: 'Voluntary report', descriptionZh: '自愿报告', marketType: 'open', direction: 'other', signalValue: 'medium' },
  'A': { code: 'A', description: 'Grant/Award', descriptionZh: '股权授予', marketType: 'non-open', direction: 'buy', signalValue: 'low' },
  'D': { code: 'D', description: 'Sale to issuer', descriptionZh: '向发行人出售', marketType: 'non-open', direction: 'sell', signalValue: 'low' },
  'F': { code: 'F', description: 'Tax withholding', descriptionZh: '税款扣缴', marketType: 'non-open', direction: 'sell', signalValue: 'low' },
  'I': { code: 'I', description: 'Discretionary', descriptionZh: '自主决定', marketType: 'non-open', direction: 'other', signalValue: 'low' },
  'M': { code: 'M', description: 'Option exercise', descriptionZh: '期权/RSU行权', marketType: 'non-open', direction: 'buy', signalValue: 'low' },
  'C': { code: 'C', description: 'Conversion', descriptionZh: '证券转换', marketType: 'non-open', direction: 'other', signalValue: 'low' },
  'E': { code: 'E', description: 'Short expiration', descriptionZh: '空头到期', marketType: 'non-open', direction: 'other', signalValue: 'low' },
  'H': { code: 'H', description: 'Long expiration', descriptionZh: '多头到期', marketType: 'non-open', direction: 'other', signalValue: 'low' },
  'O': { code: 'O', description: 'OTM exercise', descriptionZh: '价外期权行权', marketType: 'non-open', direction: 'buy', signalValue: 'low' },
  'X': { code: 'X', description: 'ITM exercise', descriptionZh: '价内期权行权', marketType: 'non-open', direction: 'buy', signalValue: 'low' },
  'G': { code: 'G', description: 'Gift', descriptionZh: '赠予', marketType: 'non-open', direction: 'other', signalValue: 'low' },
  'L': { code: 'L', description: 'Small acquisition', descriptionZh: '小额收购', marketType: 'non-open', direction: 'buy', signalValue: 'low' },
  'W': { code: 'W', description: 'Will/Succession', descriptionZh: '遗嘱/继承', marketType: 'non-open', direction: 'other', signalValue: 'low' },
  'Z': { code: 'Z', description: 'Voting trust', descriptionZh: '投票信托', marketType: 'non-open', direction: 'other', signalValue: 'low' },
  'J': { code: 'J', description: 'Other acquisition', descriptionZh: '其他收购', marketType: 'non-open', direction: 'other', signalValue: 'medium' },
  'K': { code: 'K', description: 'Equity swap', descriptionZh: '股权互换', marketType: 'non-open', direction: 'other', signalValue: 'low' },
  'U': { code: 'U', description: 'Tender disposition', descriptionZh: '要约处置', marketType: 'non-open', direction: 'sell', signalValue: 'low' },
};

// Company information
export interface Company {
  id?: number;
  ticker: string;
  name: string;
  cik?: string;
  sector?: string;
  industry?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Insider information
export interface Insider {
  id?: number;
  name: string;
  title?: string;
  relationship?: string;  // Officer, Director, 10% Owner, etc.
  companyTicker?: string;
}

// Transaction record
export interface Transaction {
  id?: number;
  ticker: string;
  companyName?: string;
  insiderName: string;
  insiderTitle?: string;
  transactionDate: string;
  filingDate: string;
  transactionCode: TransactionCode;
  shares: number;
  pricePerShare: number;
  totalValue: number;
  sharesOwned?: number;
  ownershipChange?: number;  // Percentage change
  is10b5Plan?: boolean;  // Rule 10b5-1 trading plan
  secUrl?: string;
  createdAt?: string;
}

// Watchlist item
export interface WatchlistItem {
  id?: number;
  ticker: string;
  companyName?: string;
  addedAt: string;
  notes?: string;
  groupName?: string;
}

// Filter options for transactions
export interface TransactionFilter {
  tickers?: string[];
  dateRange?: {
    start: string;
    end: string;
  };
  transactionCodes?: TransactionCode[];
  marketType?: MarketType;
  direction?: TransactionDirection;
  minValue?: number;
  maxValue?: number;
  insiderTitles?: string[];
}

// Summary statistics
export interface TransactionSummary {
  ticker: string;
  companyName?: string;
  totalBuys: number;
  totalSells: number;
  totalBuyValue: number;
  totalSellValue: number;
  netValue: number;
  uniqueInsiders: number;
  lastTransactionDate: string;
}

// API response types
export interface OpenInsiderTransaction {
  filingDate: string;
  tradeDate: string;
  ticker: string;
  insiderName: string;
  title: string;
  tradeType: string;
  price: number;
  qty: number;
  owned: number;
  ownChange: number;
  value: number;
}

// IPC channel names
export const IPC_CHANNELS = {
  // Database operations
  DB_GET_TRANSACTIONS: 'db:get-transactions',
  DB_SAVE_TRANSACTION: 'db:save-transaction',
  DB_GET_WATCHLIST: 'db:get-watchlist',
  DB_ADD_TO_WATCHLIST: 'db:add-to-watchlist',
  DB_REMOVE_FROM_WATCHLIST: 'db:remove-from-watchlist',
  
  // Data fetching
  FETCH_INSIDER_DATA: 'fetch:insider-data',
  FETCH_COMPANY_INFO: 'fetch:company-info',
  
  // Settings
  GET_SETTINGS: 'settings:get',
  SET_SETTINGS: 'settings:set',
} as const;
