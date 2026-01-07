# InsiderTrack

<p align="center">
  <img src="docs/logo.png" alt="InsiderTrack Logo" width="120" />
</p>

<p align="center">
  <strong>美股内部人交易追踪分析工具</strong><br>
  US Stock Insider Trading Tracker & Analyzer
</p>

<p align="center">
  <a href="#features">功能特性</a> •
  <a href="#installation">安装指南</a> •
  <a href="#usage">使用说明</a> •
  <a href="#development">开发指南</a> •
  <a href="#license">许可证</a>
</p>

---

## 📖 简介

InsiderTrack 是一款桌面应用程序，帮助投资者追踪和分析美国上市公司内部人士（高管、董事、10%以上股东）的股票交易活动。

根据 SEC 规定，上市公司内部人士必须在交易后 2 个工作日内通过 Form 4 披露其持股变动。InsiderTrack 整合这些公开数据，并**明确区分公开市场交易与非公开市场交易**，帮助你识别真正有价值的交易信号。

## ✨ Features

### 核心功能

- 🔍 **股票搜索** - 按股票代码搜索，查看完整的内部人交易历史
- ⭐ **自选股监控** - 添加关注的股票，实时追踪内部人动态
- 📊 **智能分类** - 自动区分公开市场交易与非公开市场交易
- 📈 **数据可视化** - 直观的统计卡片和交易表格

### 交易代码解析

| 代码 | 含义 | 市场类型 | 信号价值 |
|------|------|----------|----------|
| P | 公开市场买入 | 公开市场 | ⭐⭐⭐ 高 |
| S | 公开市场卖出 | 公开市场 | ⭐⭐ 中 |
| M | 期权/RSU行权 | 非公开市场 | ⭐ 低 |
| F | 税款扣缴 | 非公开市场 | ⭐ 低 |
| A | 股权授予 | 非公开市场 | ⭐ 低 |
| G | 赠予 | 非公开市场 | ⭐ 低 |

> 💡 **提示**: 公开市场买入 (P) 通常是内部人看好公司前景的信号，值得重点关注。

## 🚀 Installation

### 系统要求

- Windows 10+ / macOS 10.14+ / Ubuntu 18.04+
- 4GB RAM 以上
- 100MB 可用存储空间

### 下载安装

从 [Releases](https://github.com/yourusername/insider-track/releases) 页面下载对应平台的安装包：

- **Windows**: `InsiderTrack-Setup-x.x.x.exe`
- **macOS**: `InsiderTrack-x.x.x.dmg`
- **Linux**: `InsiderTrack-x.x.x.AppImage`

### 从源码构建

```bash
# 克隆仓库
git clone https://github.com/yourusername/insider-track.git
cd insider-track

# 安装依赖
npm install

# 开发模式运行
npm run dev

# 构建生产版本
npm run build
npm run package
```

## 📖 Usage

### 1. 搜索股票

在「搜索发现」页面输入股票代码（如 AAPL, MSFT, PYPL），即可查看该股票的内部人交易记录。

### 2. 添加自选股

找到感兴趣的股票后，点击「添加关注」按钮将其加入自选股列表。

### 3. 查看仪表盘

在「仪表盘」页面可以看到所有自选股的内部人交易汇总，包括：
- 公开市场买入/卖出统计
- 净买卖金额
- 活跃内部人数量
- 最新交易记录

### 4. 筛选交易类型

在股票详情页面，可以使用筛选器：
- **全部** - 显示所有交易
- **公开市场** - 仅显示公开市场买卖（信号价值高）
- **非公开市场** - 仅显示 RSU/期权/税款扣缴等（信号价值低）

## 🛠 Development

### 技术栈

| 层级 | 技术 |
|------|------|
| 桌面框架 | Electron 28 |
| 前端框架 | React 18 + TypeScript |
| UI 组件库 | Ant Design 5 |
| 状态管理 | Zustand |
| 数据存储 | SQLite (better-sqlite3) |
| 构建工具 | Vite |

### 项目结构

```
insider-track/
├── src/
│   ├── main/           # Electron 主进程
│   │   ├── index.ts    # 入口文件
│   │   ├── database.ts # SQLite 数据库
│   │   ├── data-fetcher.ts # 数据抓取
│   │   └── ipc-handlers.ts # IPC 处理
│   ├── renderer/       # React 前端
│   │   ├── components/ # UI 组件
│   │   ├── pages/      # 页面组件
│   │   ├── store/      # Zustand 状态
│   │   └── styles/     # 样式文件
│   └── shared/         # 共享类型定义
├── docs/               # 文档
├── scripts/            # 构建脚本
└── package.json
```

### 开发命令

```bash
# 启动开发服务器
npm run dev

# 仅构建主进程
npm run build:main

# 仅构建渲染进程
npm run build:renderer

# 完整构建
npm run build

# 打包发布
npm run package

# 代码检查
npm run lint

# 运行测试
npm run test
```

## 📊 Data Sources

- **SEC EDGAR** - 官方 Form 3/4/5 披露数据
- **OpenInsider** - 结构化交易数据聚合

> ⚠️ **免责声明**: 本工具仅供研究和教育目的，不构成投资建议。投资决策请自行判断并承担风险。

## 🤝 Contributing

欢迎贡献代码！请查看 [CONTRIBUTING.md](CONTRIBUTING.md) 了解详情。

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

## 📄 License

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🙏 Acknowledgements

- [SEC EDGAR](https://www.sec.gov/edgar.shtml) - 官方数据来源
- [OpenInsider](http://openinsider.com) - 数据聚合服务
- [Electron](https://www.electronjs.org/) - 跨平台桌面框架
- [Ant Design](https://ant.design/) - UI 组件库

---

<p align="center">
  Made with ❤️ for investors
</p>
