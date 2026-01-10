import axios from 'axios';
import * as cheerio from 'cheerio';
import { Transaction, TransactionCode } from '../shared/types';

export class DataFetcher {
  private readonly baseUrl = 'http://openinsider.com';
  private readonly userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
  
  async fetchInsiderData(ticker: string): Promise<Transaction[]> {
    try {
      const url = `${this.baseUrl}/screener?s=${ticker.toUpperCase()}`;
      const response = await axios.get(url, {
        headers: { 'User-Agent': this.userAgent },
        timeout: 30000,
      });
      
      return this.parseOpenInsiderPage(response.data, ticker);
    } catch (error) {
      console.error(`Error fetching insider data for ${ticker}:`, error);
      return [];
    }
  }
  
  private parseOpenInsiderPage(html: string, ticker: string): Transaction[] {
    const $ = cheerio.load(html);
    const transactions: Transaction[] = [];

    // Find the main data table with multiple fallback selectors
    const possibleSelectors = [
      'table.tinytable tbody tr',
      'table.tinyTable tbody tr',
      'table[id*="table"] tbody tr',
      'table tbody tr',
    ];

    let rows: cheerio.Cheerio<cheerio.Element> | null = null;
    let matchedSelector = '';

    for (const selector of possibleSelectors) {
      const found = $(selector);
      if (found.length > 0) {
        rows = found;
        matchedSelector = selector;
        break;
      }
    }

    if (!rows || rows.length === 0) {
      console.warn(`[DataFetcher] No table rows found for ticker ${ticker}. Tried selectors:`, possibleSelectors);
      return [];
    }

    console.log(`[DataFetcher] Found ${rows.length} rows using selector: ${matchedSelector}`);

    rows.each((_, row) => {
      try {
        const cells = $(row).find('td');

        // Validate minimum column count
        if (cells.length < 12) {
          console.debug(`[DataFetcher] Skipping row with insufficient columns: ${cells.length} < 12`);
          return;
        }
        
        const filingDateText = $(cells[1]).text().trim();
        const tradeDateText = $(cells[2]).text().trim();
        const tickerCell = $(cells[3]).text().trim();
        const insiderName = $(cells[4]).text().trim();
        const title = $(cells[5]).text().trim();
        const tradeTypeText = $(cells[6]).text().trim();
        const priceText = $(cells[7]).text().trim();
        const qtyText = $(cells[8]).text().trim();
        const ownedText = $(cells[9]).text().trim();
        const ownChangeText = $(cells[10]).text().trim();
        const valueText = $(cells[11]).text().trim();
        
        // Parse trade type to transaction code
        const transactionCode = this.parseTradeType(tradeTypeText);
        if (!transactionCode) return;
        
        // Parse numeric values
        const price = this.parseNumber(priceText);
        const qty = this.parseNumber(qtyText);
        const owned = this.parseNumber(ownedText);
        const ownChange = this.parsePercentage(ownChangeText);
        const value = this.parseNumber(valueText);

        // Validate data integrity
        if (!insiderName || insiderName.length === 0) {
          console.debug(`[DataFetcher] Skipping row: missing insider name`);
          return;
        }

        if (qty === 0 || isNaN(qty)) {
          console.debug(`[DataFetcher] Skipping row: invalid quantity (${qtyText})`);
          return;
        }

        // Price can be 0 for some transaction types (grants, options exercise)
        // but should not be negative
        if (price < 0 || isNaN(price)) {
          console.debug(`[DataFetcher] Skipping row: invalid price (${priceText})`);
          return;
        }

        // Value should generally be positive for meaningful transactions
        if (value < 0 || isNaN(value)) {
          console.debug(`[DataFetcher] Skipping row: invalid value (${valueText})`);
          return;
        }
        
        // Parse dates
        const filingDate = this.parseDate(filingDateText);
        const transactionDate = this.parseDate(tradeDateText);
        
        if (!filingDate || !transactionDate) return;
        
        transactions.push({
          ticker: tickerCell || ticker.toUpperCase(),
          insiderName,
          insiderTitle: title || undefined,
          transactionDate,
          filingDate,
          transactionCode,
          shares: Math.abs(qty),
          pricePerShare: price,
          totalValue: Math.abs(value),
          sharesOwned: owned || undefined,
          ownershipChange: ownChange || undefined,
        });
      } catch (e) {
        // Skip malformed rows
      }
    });
    
    return transactions;
  }
  
  private parseTradeType(tradeType: string): TransactionCode | null {
    const type = tradeType.trim().toUpperCase();

    // Complete mapping for all 19 SEC Form 4 transaction codes
    const codePatterns: Record<string, TransactionCode> = {
      // Open market codes
      'P': 'P',  // Purchase
      'S': 'S',  // Sale
      'V': 'V',  // Voluntary report

      // Non-open market codes
      'A': 'A',  // Grant/Award
      'D': 'D',  // Sale to issuer
      'F': 'F',  // Tax withholding
      'I': 'I',  // Discretionary
      'M': 'M',  // Option/RSU exercise
      'C': 'C',  // Conversion
      'E': 'E',  // Short expiration
      'H': 'H',  // Long expiration
      'O': 'O',  // OTM exercise
      'X': 'X',  // ITM exercise
      'G': 'G',  // Gift
      'L': 'L',  // Small acquisition
      'W': 'W',  // Will/Succession
      'Z': 'Z',  // Voting trust
      'J': 'J',  // Other acquisition
      'K': 'K',  // Equity swap
      'U': 'U',  // Tender disposition
    };

    // Direct match (e.g., "P", "S", "M")
    if (codePatterns[type]) {
      return codePatterns[type];
    }

    // Pattern matching for verbose formats (e.g., "P - PURCHASE", "S - SALE")
    const verbosePatterns: Record<string, TransactionCode> = {
      'PURCHASE': 'P',
      'SALE': 'S',
      'SELL': 'S',
      'VOLUNTARY': 'V',
      'GRANT': 'A',
      'AWARD': 'A',
      'ISSUER': 'D',
      'TAX': 'F',
      'WITHHOLD': 'F',
      'DISCRETIONARY': 'I',
      'EXERCISE': 'M',  // Default to M for exercise
      'OPTION': 'M',
      'RSU': 'M',
      'CONVERSION': 'C',
      'CONVERT': 'C',
      'SHORT': 'E',
      'EXPIRATION': 'H',  // Could be E or H, default H
      'OTM': 'O',
      'ITM': 'X',
      'IN THE MONEY': 'X',
      'OUT OF THE MONEY': 'O',
      'GIFT': 'G',
      'ACQUISITION': 'L',  // Could be J or L, default L
      'WILL': 'W',
      'SUCCESSION': 'W',
      'TRUST': 'Z',
      'VOTING': 'Z',
      'SWAP': 'K',
      'TENDER': 'U',
    };

    for (const [pattern, code] of Object.entries(verbosePatterns)) {
      if (type.includes(pattern)) {
        return code;
      }
    }

    // Try to extract single letter code (e.g., "P - Purchase" -> "P")
    const match = type.match(/^([A-Z])\s*[-–]/);
    if (match && codePatterns[match[1]]) {
      return codePatterns[match[1]];
    }

    // Extract any single uppercase letter as potential code
    const singleLetterMatch = type.match(/\b([A-Z])\b/);
    if (singleLetterMatch && codePatterns[singleLetterMatch[1]]) {
      return codePatterns[singleLetterMatch[1]];
    }

    console.warn(`[DataFetcher] Unable to parse transaction code: "${tradeType}"`);
    return null;
  }
  
  private parseNumber(text: string): number {
    if (!text) return 0;
    // Remove $, commas, and parse
    const cleaned = text.replace(/[$,]/g, '').trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }
  
  private parsePercentage(text: string): number | undefined {
    if (!text) return undefined;
    const cleaned = text.replace(/[%,]/g, '').trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? undefined : num;
  }
  
  private parseDate(text: string): string | null {
    if (!text) return null;

    const cleaned = text.trim();

    // Format: YYYY-MM-DD HH:MM:SS or YYYY-MM-DD
    const isoMatch = cleaned.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }

    // Format: MM/DD/YYYY or M/D/YYYY
    const usMatch = cleaned.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (usMatch) {
      const month = usMatch[1].padStart(2, '0');
      const day = usMatch[2].padStart(2, '0');
      return `${usMatch[3]}-${month}-${day}`;
    }

    // Format: Dec 15, 2023 or December 15, 2023
    const monthNames: Record<string, string> = {
      'jan': '01', 'january': '01',
      'feb': '02', 'february': '02',
      'mar': '03', 'march': '03',
      'apr': '04', 'april': '04',
      'may': '05',
      'jun': '06', 'june': '06',
      'jul': '07', 'july': '07',
      'aug': '08', 'august': '08',
      'sep': '09', 'sept': '09', 'september': '09',
      'oct': '10', 'october': '10',
      'nov': '11', 'november': '11',
      'dec': '12', 'december': '12',
    };

    const namedMatch = cleaned.match(/([a-z]+)\s+(\d{1,2}),?\s+(\d{4})/i);
    if (namedMatch) {
      const monthStr = namedMatch[1].toLowerCase();
      const month = monthNames[monthStr];
      if (month) {
        const day = namedMatch[2].padStart(2, '0');
        const year = namedMatch[3];
        return `${year}-${month}-${day}`;
      }
    }

    // Format: 15 Dec 2023 or 15-Dec-2023
    const dayFirstMatch = cleaned.match(/(\d{1,2})[\s-]+([a-z]+)[\s-]+(\d{4})/i);
    if (dayFirstMatch) {
      const day = dayFirstMatch[1].padStart(2, '0');
      const monthStr = dayFirstMatch[2].toLowerCase();
      const month = monthNames[monthStr];
      const year = dayFirstMatch[3];
      if (month) {
        return `${year}-${month}-${day}`;
      }
    }

    // Format: YYYYMMDD (compact)
    const compactMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (compactMatch) {
      return `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`;
    }

    console.warn(`[DataFetcher] Unable to parse date format: "${text}"`);
    return null;
  }
  
  async fetchLatestTransactions(days: number = 7): Promise<Transaction[]> {
    try {
      const url = `${this.baseUrl}/latest-insider-trading`;
      const response = await axios.get(url, {
        headers: { 'User-Agent': this.userAgent },
        timeout: 30000,
      });
      
      return this.parseOpenInsiderPage(response.data, '');
    } catch (error) {
      console.error('Error fetching latest transactions:', error);
      return [];
    }
  }
  
  async fetchClusterBuys(): Promise<Transaction[]> {
    try {
      const url = `${this.baseUrl}/latest-cluster-buys`;
      const response = await axios.get(url, {
        headers: { 'User-Agent': this.userAgent },
        timeout: 30000,
      });
      
      return this.parseOpenInsiderPage(response.data, '');
    } catch (error) {
      console.error('Error fetching cluster buys:', error);
      return [];
    }
  }
}
