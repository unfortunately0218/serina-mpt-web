# MPTS 管理端（mpt-desktop）

MPTS 电商运营中台的桌面端管理界面，配套服务端 `mpts-server`。覆盖商品、库存与断货预估、订单、经营分析、对账、平台日报、系统权限与运行监控。

| 项 | 内容 |
| --- | --- |
| 技术栈 | Vue 3.5 + TypeScript 5.6 + Vite 7 + Element Plus 2.11 |
| 其他 | Tailwind CSS、Pinia（持久化）、Vue Router、Vue I18n、ECharts、wangEditor |
| 包管理器 | pnpm（仓库含 `pnpm-lock.yaml`） |
| 版本 | 1.3.2（`.env` 的 `VITE_VERSION`，页脚展示） |
| UI 基座 | Art Design Pro（MIT，见 `LICENSE`），已做整体视觉重构与业务开发 |

## 页面结构

| 目录 | 说明 |
| --- | --- |
| `dashboard/console` | 工作台 |
| `dashboard/inventory` | 库存看板：主仓 / 进货仓 / 云仓构成、分仓分布、断货风险 TOP |
| `product/` | 商品列表、商品编辑、唯品会价格体系、资质、品牌 |
| `inventory/` | 箱库存、云仓库存、断货预估 |
| `order/` | 订单列表、聚水潭订单、爱库存订单、收银台 |
| `ecommerce/` | 电商日报、天猫 / 拼多多 / 单店日报、店铺目标、平台时间线、站外销售明细 |
| `compass/` | 销售分析、销售明细、款式监控、活动计划、分仓前缀配置 |
| `offline-recon` | 线下对账 |
| `aikucun-sales` | 爱库存销售 |
| `monitor/service` | 服务监控：运行概览、Redis 键值、接口统计、线程、日志 |
| `system/` | 用户、角色权限、系统配置、操作日志、个人中心 |

## 目录结构

```
src
├── api/            # 按业务域拆分的接口封装
├── components/     # 通用组件，business/ 下为业务组件（如 compressed-image）
├── router/         # 路由与菜单模块，modules/*.ts 按业务域拆分
├── locales/        # 国际化词条（langs/zh.json、en.json、pages/*.json）
├── store/          # Pinia store
├── utils/          # http、asset、image-compress、表格与格式化工具
├── views/          # 页面，按业务域分目录
└── styles/         # 全局样式与主题变量
```

## 本地开发

```bash
# Node 20+，使用 pnpm
pnpm install
pnpm dev          # 开发服务器，默认 http://localhost:3006 并自动打开浏览器
pnpm build        # vue-tsc 类型检查 + 生产构建
pnpm serve        # 预览构建产物
pnpm check:vue-size   # 单文件组件行数检查，超过 600 行会被列出
```

开发态由 Vite 代理转发接口：`VITE_API_URL=/` 时，`/api` 请求代理到 `VITE_API_PROXY_URL`（默认 `http://localhost:7192`，即服务端 dev 端口）。

## 环境变量

`.env`（通用）

| 变量 | 说明 | 默认值 |
| --- | --- | --- |
| `VITE_VERSION` | 页脚版本号 | `1.3.2 Release` |
| `VITE_PORT` | 开发端口 | `3006` |
| `VITE_BASE_URL` | 部署基础路径 | `/` |
| `VITE_ACCESS_MODE` | 权限模式（`frontend` / `backend`） | `frontend` |
| `VITE_WITH_CREDENTIALS` | 跨域是否携带 Cookie | `true` |
| `VITE_OPEN_ROUTE_INFO` | 是否输出路由信息 | `false` |
| `VITE_LOCK_ENCRYPT_KEY` | 锁屏密码本地加密密钥 | — |

`.env.development`：`VITE_API_URL`、`VITE_API_PROXY_URL`、`VITE_DROP_CONSOLE`。
`.env.production`：内网 / 公网两套 `VITE_API_URL`、`VITE_BASE_URL`，构建时按部署网络选择。

## 开发约定

- 接口统一走 `src/utils/http`：自动注入 `X-Header-A`、`X-Header-Key`（`md5(当天 yyyyMMdd)`）与 `Authorization`；访问令牌过期自动用刷新令牌续期并重放原请求。
- 菜单由服务端下发，`src/router/modules/*.ts` 负责路由与组件映射；新增页面需同步补服务端 `menuPermissionSeeds` 与本端 `locales` 菜单文案（中英文两份）。
- 图片展示优先用 `components/business/compressed-image.vue`，由 `utils/image-compress.ts` 在 canvas 上按容器尺寸压缩后再渲染，避免列表直接加载原图；预览仍用原图。
- 新增单文件组件控制在 600 行以内，超出拆分子组件，提交前跑 `pnpm check:vue-size`。

## 部署

1. `pnpm build` 产出 `dist/`，静态文件交由 Nginx 托管。
2. 路由为 history 模式：`try_files $uri $uri/ /index.html`；`VITE_BASE_URL` 与 Nginx `location` 保持一致。
3. 接口地址通过 `.env.production` 或构建时环境变量注入，不要把内网地址打进对外产物。

## 声明

界面基座来自 [Art Design Pro](https://github.com/Daymychen/art-design-pro)（MIT License）。本项目保留其 `LICENSE` 与版权声明，并在其之上完成视觉重构、业务组件与页面开发。
