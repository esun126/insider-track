import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Typography, Segmented, Empty, Spin, Alert } from 'antd';
import { 
  ArrowUpOutlined, 
  ArrowDownOutlined,
  DollarOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import TransactionTable from '../components/TransactionTable';
import { Transaction, TRANSACTION_CODES } from '../../shared/types';

const { Title, Text } = Typography;

type TimeRange = '7d' | '30d' | '90d';

const Dashboard: React.FC = () => {
  const { transactions, isLoadingTransactions, watchlist, fetchWatchlist } = useAppStore();
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  const [localTransactions, setLocalTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWatchlist();
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [watchlist, timeRange]);

  const loadTransactions = async () => {
    if (watchlist.length === 0) {
      setLocalTransactions([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Parallel loading - fetch all stocks simultaneously
      console.log(`[Dashboard] Fetching ${watchlist.length} stocks in parallel...`);
      const startTime = Date.now();

      const promises = watchlist.map(async (item) => {
        try {
          return await window.electronAPI.fetchInsiderData(item.ticker);
        } catch (e) {
          console.error(`Error fetching ${item.ticker}:`, e);
          return [] as Transaction[];
        }
      });

      const results = await Promise.all(promises);
      const allTransactions = results.flat();

      const elapsed = Date.now() - startTime;
      console.log(`[Dashboard] Fetched ${allTransactions.length} transactions in ${elapsed}ms`);

      // Filter by date range
      const filtered = allTransactions.filter(txn => {
        const txnDate = new Date(txn.transactionDate);
        return txnDate >= startDate && txnDate <= endDate;
      });

      // Sort by date descending
      filtered.sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));

      setLocalTransactions(filtered);
    } catch (e) {
      setError('加载数据失败，请稍后重试');
      console.error('Error loading transactions:', e);
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics
  const stats = React.useMemo(() => {
    const openMarketBuys = localTransactions.filter(t => {
      const info = TRANSACTION_CODES[t.transactionCode];
      return info?.marketType === 'open' && info?.direction === 'buy';
    });
    
    const openMarketSells = localTransactions.filter(t => {
      const info = TRANSACTION_CODES[t.transactionCode];
      return info?.marketType === 'open' && info?.direction === 'sell';
    });
    
    const totalBuyValue = openMarketBuys.reduce((sum, t) => sum + (t.totalValue || 0), 0);
    const totalSellValue = openMarketSells.reduce((sum, t) => sum + (t.totalValue || 0), 0);
    const netValue = totalBuyValue - totalSellValue;
    
    const uniqueInsiders = new Set(localTransactions.map(t => t.insiderName)).size;
    
    return {
      totalBuys: openMarketBuys.length,
      totalSells: openMarketSells.length,
      totalBuyValue,
      totalSellValue,
      netValue,
      uniqueInsiders,
    };
  }, [localTransactions]);

  const formatCurrency = (value: number) => {
    if (Math.abs(value) >= 1e9) {
      return `$${(value / 1e9).toFixed(2)}B`;
    }
    if (Math.abs(value) >= 1e6) {
      return `$${(value / 1e6).toFixed(2)}M`;
    }
    if (Math.abs(value) >= 1e3) {
      return `$${(value / 1e3).toFixed(1)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>仪表盘</Title>
          <Text type="secondary">自选股内部人交易动态</Text>
        </div>
        <Segmented
          options={[
            { label: '7天', value: '7d' },
            { label: '30天', value: '30d' },
            { label: '90天', value: '90d' },
          ]}
          value={timeRange}
          onChange={(value) => setTimeRange(value as TimeRange)}
        />
      </div>

      {watchlist.length === 0 ? (
        <Empty
          description={
            <span>
              还没有添加自选股<br />
              <Text type="secondary">前往"搜索发现"添加你关注的股票</Text>
            </span>
          }
          style={{ marginTop: 100 }}
        />
      ) : (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="公开市场买入"
                  value={stats.totalBuys}
                  suffix="笔"
                  prefix={<ArrowUpOutlined style={{ color: '#52c41a' }} />}
                  valueStyle={{ color: '#52c41a' }}
                />
                <Text type="secondary">{formatCurrency(stats.totalBuyValue)}</Text>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="公开市场卖出"
                  value={stats.totalSells}
                  suffix="笔"
                  prefix={<ArrowDownOutlined style={{ color: '#ff4d4f' }} />}
                  valueStyle={{ color: '#ff4d4f' }}
                />
                <Text type="secondary">{formatCurrency(stats.totalSellValue)}</Text>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="净买卖额"
                  value={formatCurrency(stats.netValue)}
                  prefix={<DollarOutlined />}
                  valueStyle={{ color: stats.netValue >= 0 ? '#52c41a' : '#ff4d4f' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="活跃内部人"
                  value={stats.uniqueInsiders}
                  suffix="人"
                  prefix={<TeamOutlined />}
                />
              </Card>
            </Col>
          </Row>

          {error && (
            <Alert
              message={error}
              type="error"
              showIcon
              closable
              style={{ marginBottom: 16 }}
            />
          )}

          <Card title="最新交易记录" extra={<Text type="secondary">监控 {watchlist.length} 只股票</Text>}>
            <TransactionTable
              transactions={localTransactions}
              loading={loading}
              showTicker={true}
            />
          </Card>
        </>
      )}
    </div>
  );
};

export default Dashboard;
