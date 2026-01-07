import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Card, Typography, Button, Space, Segmented, Row, Col, 
  Statistic, Spin, Alert, Tag, Divider, message 
} from 'antd';
import { 
  ArrowLeftOutlined, StarOutlined, StarFilled,
  ArrowUpOutlined, ArrowDownOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import TransactionTable from '../components/TransactionTable';
import { Transaction, TRANSACTION_CODES, MarketType } from '../../shared/types';

const { Title, Text } = Typography;

type FilterType = 'all' | 'open' | 'non-open';

const StockDetail: React.FC = () => {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();
  const { watchlist, fetchWatchlist } = useAppStore();
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<FilterType>('all');
  
  const isInWatchlist = watchlist.some(w => w.ticker === ticker?.toUpperCase());

  useEffect(() => {
    if (ticker) {
      loadData();
    }
  }, [ticker]);

  const loadData = async () => {
    if (!ticker) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await window.electronAPI.fetchInsiderData(ticker.toUpperCase());
      setTransactions(data);
    } catch (e) {
      setError('加载数据失败，请稍后重试');
      console.error('Error loading stock data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWatchlist = async () => {
    if (!ticker) return;
    
    try {
      if (isInWatchlist) {
        await window.electronAPI.removeFromWatchlist(ticker.toUpperCase());
        message.success('已从自选股移除');
      } else {
        await window.electronAPI.addToWatchlist({
          ticker: ticker.toUpperCase(),
          addedAt: new Date().toISOString(),
        });
        message.success('已添加到自选股');
      }
      await fetchWatchlist();
    } catch (e) {
      message.error('操作失败');
    }
  };

  // Filter transactions by market type
  const filteredTransactions = React.useMemo(() => {
    if (filterType === 'all') return transactions;
    
    return transactions.filter(t => {
      const info = TRANSACTION_CODES[t.transactionCode];
      return info?.marketType === filterType;
    });
  }, [transactions, filterType]);

  // Calculate statistics
  const stats = React.useMemo(() => {
    const openMarketTxns = transactions.filter(t => {
      const info = TRANSACTION_CODES[t.transactionCode];
      return info?.marketType === 'open';
    });
    
    const buys = openMarketTxns.filter(t => TRANSACTION_CODES[t.transactionCode]?.direction === 'buy');
    const sells = openMarketTxns.filter(t => TRANSACTION_CODES[t.transactionCode]?.direction === 'sell');
    
    const buyValue = buys.reduce((sum, t) => sum + (t.totalValue || 0), 0);
    const sellValue = sells.reduce((sum, t) => sum + (t.totalValue || 0), 0);
    
    const nonOpenMarketTxns = transactions.filter(t => {
      const info = TRANSACTION_CODES[t.transactionCode];
      return info?.marketType === 'non-open';
    });
    
    return {
      totalBuys: buys.length,
      totalSells: sells.length,
      buyValue,
      sellValue,
      netValue: buyValue - sellValue,
      nonOpenMarketCount: nonOpenMarketTxns.length,
      uniqueInsiders: new Set(transactions.map(t => t.insiderName)).size,
    };
  }, [transactions]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (!ticker) {
    return <Alert message="无效的股票代码" type="error" />;
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Space style={{ marginBottom: 16 }}>
          <Button 
            icon={<ArrowLeftOutlined />} 
            onClick={() => navigate(-1)}
          >
            返回
          </Button>
        </Space>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <Title level={2} style={{ margin: 0 }}>
              {ticker.toUpperCase()}
            </Title>
            <Text type="secondary">内部人交易记录</Text>
          </div>
          <Space>
            <Button 
              icon={<ReloadOutlined />}
              onClick={loadData}
              loading={loading}
            >
              刷新
            </Button>
            <Button
              type={isInWatchlist ? 'default' : 'primary'}
              icon={isInWatchlist ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
              onClick={handleToggleWatchlist}
            >
              {isInWatchlist ? '已关注' : '添加关注'}
            </Button>
          </Space>
        </div>
      </div>

      {error && (
        <Alert 
          message={error} 
          type="error" 
          showIcon 
          closable 
          style={{ marginBottom: 16 }}
        />
      )}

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
            <Text type="secondary">{formatCurrency(stats.buyValue)}</Text>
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
            <Text type="secondary">{formatCurrency(stats.sellValue)}</Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="净买卖额"
              value={formatCurrency(stats.netValue)}
              valueStyle={{ color: stats.netValue >= 0 ? '#52c41a' : '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="非公开市场交易"
              value={stats.nonOpenMarketCount}
              suffix="笔"
            />
            <Text type="secondary">RSU/期权/税款等</Text>
          </Card>
        </Col>
      </Row>

      <Card 
        title="交易记录"
        extra={
          <Segmented
            options={[
              { label: '全部', value: 'all' },
              { label: '公开市场', value: 'open' },
              { label: '非公开市场', value: 'non-open' },
            ]}
            value={filterType}
            onChange={(value) => setFilterType(value as FilterType)}
          />
        }
      >
        <Spin spinning={loading}>
          <TransactionTable
            transactions={filteredTransactions}
            loading={loading}
            showTicker={false}
          />
        </Spin>
      </Card>
    </div>
  );
};

export default StockDetail;
