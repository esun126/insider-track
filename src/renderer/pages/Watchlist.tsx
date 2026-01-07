import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Card, Typography, List, Button, Empty, Popconfirm, 
  message, Space, Tag
} from 'antd';
import { 
  DeleteOutlined, EyeOutlined, PlusOutlined 
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';

const { Title, Text } = Typography;

const Watchlist: React.FC = () => {
  const navigate = useNavigate();
  const { watchlist, isLoadingWatchlist, fetchWatchlist } = useAppStore();

  useEffect(() => {
    fetchWatchlist();
  }, []);

  const handleRemove = async (ticker: string) => {
    try {
      await window.electronAPI.removeFromWatchlist(ticker);
      await fetchWatchlist();
      message.success(`已移除 ${ticker}`);
    } catch (e) {
      message.error('移除失败');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>自选股</Title>
          <Text type="secondary">管理你关注的股票</Text>
        </div>
        <Button 
          type="primary" 
          icon={<PlusOutlined />}
          onClick={() => navigate('/search')}
        >
          添加股票
        </Button>
      </div>

      {watchlist.length === 0 ? (
        <Empty
          description={
            <span>
              还没有添加自选股<br />
              <Text type="secondary">点击"添加股票"开始追踪内部人交易</Text>
            </span>
          }
          style={{ marginTop: 100 }}
        >
          <Button type="primary" onClick={() => navigate('/search')}>
            去添加
          </Button>
        </Empty>
      ) : (
        <List
          loading={isLoadingWatchlist}
          grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 4 }}
          dataSource={watchlist}
          renderItem={(item) => (
            <List.Item>
              <Card
                hoverable
                actions={[
                  <Button 
                    type="text" 
                    icon={<EyeOutlined />}
                    onClick={() => navigate(`/stock/${item.ticker}`)}
                  >
                    查看
                  </Button>,
                  <Popconfirm
                    title="确定要移除吗？"
                    description={`移除 ${item.ticker} 后将不再追踪其内部人交易`}
                    onConfirm={() => handleRemove(item.ticker)}
                    okText="确定"
                    cancelText="取消"
                  >
                    <Button type="text" danger icon={<DeleteOutlined />}>
                      移除
                    </Button>
                  </Popconfirm>,
                ]}
              >
                <Card.Meta
                  title={
                    <Space>
                      <Text strong style={{ fontSize: 18 }}>{item.ticker}</Text>
                    </Space>
                  }
                  description={
                    <div>
                      {item.companyName && (
                        <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
                          {item.companyName}
                        </Text>
                      )}
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        添加于 {formatDate(item.addedAt)}
                      </Text>
                      {item.notes && (
                        <div style={{ marginTop: 8 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            备注: {item.notes}
                          </Text>
                        </div>
                      )}
                    </div>
                  }
                />
              </Card>
            </List.Item>
          )}
        />
      )}
    </div>
  );
};

export default Watchlist;
