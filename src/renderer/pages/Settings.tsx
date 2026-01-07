import React from 'react';
import { Card, Typography, Descriptions, Divider, Tag, Space, Alert } from 'antd';
import { TRANSACTION_CODES } from '../../shared/types';

const { Title, Text, Paragraph } = Typography;

const Settings: React.FC = () => {
  const openMarketCodes = Object.values(TRANSACTION_CODES).filter(c => c.marketType === 'open');
  const nonOpenMarketCodes = Object.values(TRANSACTION_CODES).filter(c => c.marketType === 'non-open');

  return (
    <div>
      <Title level={3}>设置与帮助</Title>
      <Text type="secondary" style={{ marginBottom: 24, display: 'block' }}>
        了解内部人交易代码含义及使用说明
      </Text>

      <Card title="关于 InsiderTrack" style={{ marginBottom: 24 }}>
        <Paragraph>
          InsiderTrack 是一款美股内部人交易追踪分析工具，帮助投资者追踪和分析上市公司内部人士（高管、董事、10%以上股东）的股票交易活动。
        </Paragraph>
        <Descriptions column={1} size="small">
          <Descriptions.Item label="版本">1.0.0</Descriptions.Item>
          <Descriptions.Item label="数据来源">SEC EDGAR / OpenInsider</Descriptions.Item>
          <Descriptions.Item label="更新频率">数据每次搜索时实时获取</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="公开市场交易代码" style={{ marginBottom: 24 }}>
        <Alert
          message="公开市场交易信号价值较高"
          description="公开市场买入（P）通常被视为内部人看好公司前景的信号，值得重点关注"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#fafafa' }}>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>代码</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>含义 (英文)</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>含义 (中文)</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>方向</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>信号价值</th>
            </tr>
          </thead>
          <tbody>
            {openMarketCodes.map(code => (
              <tr key={code.code}>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>
                  <Tag color="blue">{code.code}</Tag>
                </td>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>{code.description}</td>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>{code.descriptionZh}</td>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>
                  <Tag color={code.direction === 'buy' ? 'green' : code.direction === 'sell' ? 'red' : 'default'}>
                    {code.direction === 'buy' ? '买入' : code.direction === 'sell' ? '卖出' : '其他'}
                  </Tag>
                </td>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>
                  <Tag color={code.signalValue === 'high' ? 'gold' : code.signalValue === 'medium' ? 'blue' : 'default'}>
                    {code.signalValue === 'high' ? '高' : code.signalValue === 'medium' ? '中' : '低'}
                  </Tag>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="非公开市场交易代码" style={{ marginBottom: 24 }}>
        <Alert
          message="非公开市场交易信号价值较低"
          description="这类交易通常是薪酬计划的常规执行（如RSU归属、税款扣缴），不反映内部人对股价的主观判断"
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#fafafa' }}>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>代码</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>含义 (英文)</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>含义 (中文)</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>方向</th>
            </tr>
          </thead>
          <tbody>
            {nonOpenMarketCodes.map(code => (
              <tr key={code.code}>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>
                  <Tag>{code.code}</Tag>
                </td>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>{code.description}</td>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>{code.descriptionZh}</td>
                <td style={{ padding: 12, borderBottom: '1px solid #f0f0f0' }}>
                  <Tag color={code.direction === 'buy' ? 'green' : code.direction === 'sell' ? 'red' : 'default'}>
                    {code.direction === 'buy' ? '买入' : code.direction === 'sell' ? '卖出' : '其他'}
                  </Tag>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="使用提示">
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="如何解读内部人买入">
            内部人使用自有资金在公开市场买入股票（代码P）通常是积极信号，说明内部人看好公司前景。特别关注CEO、CFO等核心高管的买入行为。
          </Descriptions.Item>
          <Descriptions.Item label="如何解读内部人卖出">
            卖出需要具体分析。公开市场卖出可能是因为个人财务需要、分散投资等原因，不一定代表看空。而非公开市场的卖出（如F代码的税款扣缴）是强制性的，不具参考价值。
          </Descriptions.Item>
          <Descriptions.Item label="什么是10b5-1计划">
            Rule 10b5-1是一种预设交易计划，内部人可以在非敏感期提前设定交易条件。依据该计划执行的交易参考价值较低，因为交易早已预定，不反映当前判断。
          </Descriptions.Item>
          <Descriptions.Item label="关注集群买入">
            当多名内部人在短时间内同时买入，这种"集群买入"(Cluster Buy)信号通常比单一内部人买入更有参考价值。
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
};

export default Settings;
