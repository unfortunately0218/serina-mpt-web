# MPTS 管理端（mpt-desktop）

MPTS 电商运营中台的桌面端管理界面，配套服务端 `mpts-server`。覆盖商品、库存与断货预估、订单、经营分析、对账、平台日报、系统权限与运行监控。

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Vue 3.5 + TypeScript 5.6 + Vite 7 |
| UI 组件库 | Element Plus 2.11 |
| 样式 | Tailwind CSS |
| 状态管理 | Pinia（持久化） |
| 路由 | Vue Router |
| 国际化 | Vue I18n |
| 图表 | ECharts |
| 富文本 | wangEditor |
| 包管理器 | pnpm |

- **版本**：1.3.2（`.env` 的 `VITE_VERSION`，页脚展示）
- **UI 基座**：Art Design Pro（MIT，见 `LICENSE`），已做整体视觉重构与业务开发

## 功能模块

| 模块 | 说明 |
|------|------|
| 工作台 | `dashboard/console` |
| 库存看板 | 主仓 / 进货仓 / 云仓构成、分仓分布、断货风险 TOP |
| 商品管理 | 商品列表、商品编辑、唯品会价格体系、资质、品牌 |
| 库存管理 | 箱库存、云仓库存、断货预估 |
| 订单管理 | 订单列表、聚水潭订单、爱库存订单、收银台 |
| 电商日报 | 天猫 / 拼多多 / 单店日报、店铺目标、平台时间线、站外销售明细 |
| 销售分析 | 销售明细、款式监控、活动计划、分仓前缀配置 |
| 线下对账 | 线下对账相关业务 |
| 爱库存销售 | 爱库存销售数据展示 |
| 服务监控 | 运行概览、Redis 键值、接口统计、线程、日志 |
| 系统管理 | 用户、角色权限、系统配置、操作日志、个人中心 |

## 项目结构

```
src
├── api/            # 按业务域拆分的接口封装
├── components/     # 通用组件，business/ 下为业务组件
├── router/         # 路由与菜单模块，modules/*.ts 按业务域拆分
├── locales/        # 国际化词条
├── store/          # Pinia store
├── utils/          # 工具函数（http、图片压缩、表格等）
├── views/          # 页面，按业务域分目录
└── styles/         # 全局样式与主题变量
```

## 本地开发

```bash
# Node 20+，使用 pnpm
pnpm install
pnpm dev          # 开发服务器，默认 http://localhost:3006
pnpm build        # 类型检查 + 生产构建
pnpm serve        # 预览构建产物
pnpm check:vue-size   # 单文件组件行数检查
```

开发态由 Vite 代理转发接口：`/api` 请求代理到服务端端口。

## 环境变量

### 通用配置 (.env)

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_VERSION` | 页脚版本号 | `1.3.2 Release` |
| `VITE_PORT` | 开发端口 | `3006` |
| `VITE_BASE_URL` | 部署基础路径 | `/` |
| `VITE_ACCESS_MODE` | 权限模式（`frontend` / `backend`） | `frontend` |
| `VITE_WITH_CREDENTIALS` | 跨域是否携带 Cookie | `true` |

### 开发环境 (.env.development)

- `VITE_API_URL`：接口基础地址
- `VITE_API_PROXY_URL`：开发代理目标地址
- `VITE_DROP_CONSOLE`：是否移除 console

### 生产环境 (.env.production)

- 内网 / 公网两套 `VITE_API_URL`、`VITE_BASE_URL`

## 开发约定

- **接口请求**：统一走 `src/utils/http`，自动注入认证头与签名
- **菜单配置**：由服务端下发，新增页面需同步补服务端菜单配置与国际化文案
- **图片处理**：优先用 `compressed-image` 组件，按容器尺寸压缩后展示
- **组件规范**：单文件组件控制在 600 行以内，超出需拆分子组件

## 部署

1. 执行 `pnpm build` 产出 `dist/` 目录
2. 静态文件交由 Nginx 托管，配置 `try_files $uri $uri/ /index.html`
3. 确保 `VITE_BASE_URL` 与 Nginx `location` 路径一致
4. 接口地址通过环境变量注入，避免将内网地址打入对外产物

## 许可证

界面基座来自 [Art Design Pro](https://github.com/Daymychen/art-design-pro)（MIT License）。本项目保留其 `LICENSE` 与版权声明。