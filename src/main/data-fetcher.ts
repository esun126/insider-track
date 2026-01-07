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
    
    // Find the main data table
    $('table.tinytable tbody tr').each((_, row) => {
      try {
        const cells = $(row).find('td');
        if (cells.length < 12) return;
        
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
        
        // Skip invalid rows
        if (!insiderName || qty === 0) return;
        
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
    
    // Common mappings from OpenInsider display format
    if (type.includes('P - PURCHASE') || type === 'P') return 'P';
    if (type.includes('S - SALE') || type === 'S') return 'S';
    if (type.includes('A - GRANT') || type === 'A') return 'A';
    if (type.includes('M - ') || type === 'M') return 'M';
    if (type.includes('F - TAX') || type === 'F') return 'F';
    if (type.includes('G - GIFT') || type === 'G') return 'G';
    if (type.includes('D - ') || type === 'D') return 'D';
    if (type.includes('J - ') || type === 'J') return 'J';
    if (type.includes('X - ') || type === 'X') return 'X';
    if (type.includes('C - ') || type === 'C') return 'C';
    
    // Try to extract single letter code
    const match = type.match(/^([A-Z])\s*[-–]/);
    if (match) {
      return match[1] as TransactionCode;
    }
    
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
    
    // Try to parse various date formats
    // Format: YYYY-MM-DD HH:MM:SS or YYYY-MM-DD
    const dateMatch = text.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (dateMatch) {
      return `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
    }
    
    // Format: MM/DD/YYYY
    const usMatch = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (usMatch) {
      const month = usMatch[1].padStart(2, '0');
      const day = usMatch[2].padStart(2, '0');
      return `${usMatch[3]}-${month}-${day}`;
    }
    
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
