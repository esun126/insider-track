import React from 'react';
import { Table, Tag, Typography, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Transaction, TRANSACTION_CODES, TransactionCode } from '../../shared/types';
import { useNavigate } from 'react-router-dom';

const { Text, Link } = Typography;

interface TransactionTableProps {
  transactions: Transaction[];
  loading?: boolean;
  showTicker?: boolean;
  pageSize?: number;
}

const TransactionTable: React.FC<TransactionTableProps> = ({
  transactions,
  loading = false,
  showTicker = true,
  pageSize = 20,
}) => {
  const navigate = useNavigate();

  const getTransactionCodeTag = (code: TransactionCode) => {
    const info = TRANSACTION_CODES[code];
    if (!info) return <Tag>{code}</Tag>;
    
    const color = info.marketType === 'open' 
      ? (info.direction === 'buy' ? 'green' : info.direction === 'sell' ? 'red' : 'blue')
      : 'default';
    
    return (
      <Tooltip title={`${info.description} (${info.descriptionZh})`}>
        <Tag color={color}>{code}</Tag>
      </Tooltip>
    );
  };

  const getMarketTypeTag = (code: TransactionCode) => {
    const info = TRANSACTION_CODES[code];
    if (!info) return null;
    
    return (
      <Tag color={info.marketType === 'open' ? 'blue' : 'default'}>
        {info.marketType === 'open' ? '公开市场' : '非公开市场'}
      </Tag>
    );
  };

  const formatCurrency = (value: number | undefined) => {
    if (value === undefined || value === null) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatNumber = (value: number | undefined) => {
    if (value === undefined || value === null) return '-';
    return new Intl.NumberFormat('en-US').format(value);
  };

  const formatPercentage = (value: number | undefined) => {
    if (value === undefined || value === null) return '-';
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
  };

  const columns: ColumnsType<Transaction> = [
    ...(showTicker ? [{
      title: '股票',
      dataIndex: 'ticker',
      key: 'ticker',
      width: 100,
      render: (ticker: string) => (
        <Link onClick={() => navigate(`/stock/${ticker}`)} strong>
          {ticker}
        </Link>
      ),
    }] : []),
    {
      title: '内部人',
      dataIndex: 'insiderName',
      key: 'insiderName',
      width: 160,
      render: (name: string, record: Transaction) => (
        <div>
          <Text strong style={{ fontSize: 13 }}>{name}</Text>
          {record.insiderTitle && (
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.insiderTitle}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: '交易日期',
      dataIndex: 'transactionDate',
      key: 'transactionDate',
      width: 110,
      sorter: (a, b) => a.transactionDate.localeCompare(b.transactionDate),
    },
    {
      title: '代码',
      dataIndex: 'transactionCode',
      key: 'transactionCode',
      width: 70,
      render: (code: TransactionCode) => getTransactionCodeTag(code),
    },
    {
      title: '市场',
      dataIndex: 'transactionCode',
      key: 'marketType',
      width: 100,
      render: (code: TransactionCode) => getMarketTypeTag(code),
    },
    {
      title: '股数',
      dataIndex: 'shares',
      key: 'shares',
      width: 100,
      align: 'right',
      render: (shares: number, record: Transaction) => {
        const info = TRANSACTION_CODES[record.transactionCode];
        const isSell = info?.direction === 'sell';
        return (
          <Text type={isSell ? 'danger' : 'success'}>
            {isSell ? '-' : '+'}{formatNumber(shares)}
          </Text>
        );
      },
      sorter: (a, b) => a.shares - b.shares,
    },
    {
      title: '价格',
      dataIndex: 'pricePerShare',
      key: 'pricePerShare',
      width: 90,
      align: 'right',
      render: (price: number) => price ? `$${price.toFixed(2)}` : '-',
    },
    {
      title: '交易金额',
      dataIndex: 'totalValue',
      key: 'totalValue',
      width: 120,
      align: 'right',
      render: (value: number) => formatCurrency(value),
      sorter: (a, b) => (a.totalValue || 0) - (b.totalValue || 0),
    },
    {
      title: '持仓变化',
      dataIndex: 'ownershipChange',
      key: 'ownershipChange',
      width: 100,
      align: 'right',
      render: (change: number) => {
        if (change === undefined || change === null) return '-';
        return (
          <Text type={change >= 0 ? 'success' : 'danger'}>
            {formatPercentage(change)}
          </Text>
        );
      },
    },
    {
      title: '申报日期',
      dataIndex: 'filingDate',
      key: 'filingDate',
      width: 110,
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={transactions}
      loading={loading}
      rowKey={(record) => `${record.ticker}-${record.insiderName}-${record.transactionDate}-${record.transactionCode}-${record.shares}`}
      pagination={{
        pageSize,
        showSizeChanger: true,
        showQuickJumper: true,
        showTotal: (total) => `共 ${total} 条记录`,
      }}
      size="middle"
      scroll={{ x: 1100 }}
    />
  );
};

export default TransactionTable;
