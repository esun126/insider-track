import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Input, Card, Typography, List, Button, Space, 
  message, Empty, Spin, Tag, Alert
} from 'antd';
import { 
  SearchOutlined, StarOutlined, StarFilled,
  RightOutlined, LoadingOutlined
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import TransactionTable from '../components/TransactionTable';
import { Transaction, TRANSACTION_CODES } from '../../shared/types';

const { Title, Text } = Typography;
const { Search: AntSearch } = Input;

// Popular stocks for quick access
const POPULAR_STOCKS = [
  { ticker: 'AAPL', name: 'Apple Inc.' },
  { ticker: 'MSFT', name: 'Microsoft Corporation' },
  { ticker: 'GOOGL', name: 'Alphabet Inc.' },
  { ticker: 'AMZN', name: 'Amazon.com Inc.' },
  { ticker: 'NVDA', name: 'NVIDIA Corporation' },
  { ticker: 'TSLA', name: 'Tesla Inc.' },
  { ticker: 'META', name: 'Meta Platforms Inc.' },
  { ticker: 'PYPL', name: 'PayPal Holdings Inc.' },
];

const Search: React.FC = () => {
  const navigate = useNavigate();
  const { watchlist, fetchWatchlist } = useAppStore();
  
  const [searchValue, setSearchValue] = useState('');
  const [searchResult, setSearchResult] = useState<Transaction[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchedTicker, setSearchedTicker] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (value: string) => {
    const ticker = value.trim().toUpperCase();
    if (!ticker) {
      message.warning('请输入股票代码');
      return;
    }

    setSearching(true);
    setError(null);
    setSearchedTicker(ticker);
    
    try {
      const transactions = await window.electronAPI.fetchInsiderData(ticker);
      setSearchResult(transactions);
      
      if (transactions.length === 0) {
        message.info(`未找到 ${ticker} 的内部人交易记录`);
      }
    } catch (e) {
      setError('搜索失败，请稍后重试');
      console.error('Search error:', e);
    } finally {
      setSearching(false);
    }
  };

  const handleQuickSearch = (ticker: string) => {
    setSearchValue(ticker);
    handleSearch(ticker);
  };

  const handleAddToWatchlist = async (ticker: string) => {
    try {
      await window.electronAPI.addToWatchlist({
        ticker: ticker.toUpperCase(),
        addedAt: new Date().toISOString(),
      });
      await fetchWatchlist();
      message.success(`已将 ${ticker} 添加到自选股`);
    } catch (e) {
      message.error('添加失败');
    }
  };

  const isInWatchlist = (ticker: string) => {
    return watchlist.some(w => w.ticker === ticker.toUpperCase());
  };

  // Calculate quick stats for search result
  const quickStats = React.useMemo(() => {
    if (searchResult.length === 0) return null;
    
    const openBuys = searchResult.filter(t => {
      const info = TRANSACTION_CODES[t.transactionCode];
      return info?.marketType === 'open' && info?.direction === 'buy';
    });
    
    const openSells = searchResult.filter(t => {
      const info = TRANSACTION_CODES[t.transactionCode];
      return info?.marketType === 'open' && info?.direction === 'sell';
    });

    return {
      total: searchResult.length,
      openBuys: openBuys.length,
      openSells: openSells.length,
      buyValue: openBuys.reduce((sum, t) => sum + (t.totalValue || 0), 0),
      sellValue: openSells.reduce((sum, t) => sum + (t.totalValue || 0), 0),
    };
  }, [searchResult]);

  return (
    <div>
      <Title level={3}>搜索发现</Title>
      <Text type="secondary" style={{ marginBottom: 24, display: 'block' }}>
        搜索股票代码，查看内部人交易记录
      </Text>

      <AntSearch
        placeholder="输入股票代码，如 AAPL, MSFT, PYPL"
        enterButton={<><SearchOutlined /> 搜索</>}
        size="large"
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value.toUpperCase())}
        onSearch={handleSearch}
        loading={searching}
        style={{ maxWidth: 500, marginBottom: 24 }}
      />

      {error && (
        <Alert 
          message={error} 
          type="error" 
          showIcon 
          closable 
          style={{ marginBottom: 16 }}
        />
      )}

      {!searchedTicker && (
        <Card title="热门股票" style={{ marginBottom: 24 }}>
          <List
            grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 4 }}
            dataSource={POPULAR_STOCKS}
            renderItem={(item) => (
              <List.Item>
                <Card 
                  hoverable 
                  size="small"
                  onClick={() => handleQuickSearch(item.ticker)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <Text strong>{item.ticker}</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>{item.name}</Text>
                    </div>
                    <RightOutlined style={{ color: '#bfbfbf' }} />
                  </div>
                </Card>
              </List.Item>
            )}
          />
        </Card>
      )}

      {searchedTicker && (
        <Card 
          title={
            <Space>
              <span>{searchedTicker} 内部人交易</span>
              {quickStats && (
                <>
                  <Tag color="green">买入 {quickStats.openBuys} 笔</Tag>
                  <Tag color="red">卖出 {quickStats.openSells} 笔</Tag>
                </>
              )}
            </Space>
          }
          extra={
            <Space>
              <Button
                type={isInWatchlist(searchedTicker) ? 'default' : 'primary'}
                icon={isInWatchlist(searchedTicker) ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                onClick={() => handleAddToWatchlist(searchedTicker)}
                disabled={isInWatchlist(searchedTicker)}
              >
                {isInWatchlist(searchedTicker) ? '已关注' : '添加关注'}
              </Button>
              <Button onClick={() => navigate(`/stock/${searchedTicker}`)}>
                查看详情
              </Button>
            </Space>
          }
        >
          <Spin spinning={searching} indicator={<LoadingOutlined />}>
            {searchResult.length > 0 ? (
              <TransactionTable
                transactions={searchResult}
                loading={searching}
                showTicker={false}
                pageSize={10}
              />
            ) : (
              !searching && (
                <Empty 
                  description={`未找到 ${searchedTicker} 的内部人交易记录`}
                />
              )
            )}
          </Spin>
        </Card>
      )}
    </div>
  );
};

export default Search;
