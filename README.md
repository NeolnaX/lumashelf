# LumaShelf 个人数字书架管理系统

基于 Vue 3 + TypeScript + Cloudflare Pages Functions + Hono + D1 的前后端分离课程项目。

## 本地开发

```bash
pnpm install
pnpm dev
```

## 默认管理员账号

系统会自动确保存在一个默认管理员账号，方便本地演示和课程验收：

```text
用户名：admin
密码：Admin123456
```

## Cloudflare D1 初始化

```bash
npx wrangler d1 create lumashelf-db
```

将输出的 `database_id` 填入 `wrangler.toml`，然后执行：

```bash
pnpm db:local
pnpm build
pnpm cf:dev
```

## 部署

```bash
pnpm db:remote
pnpm deploy
```

也可以连接 GitHub 仓库，在 Cloudflare Pages 中配置：

- Build command: `pnpm build`
- Build output directory: `dist`
- D1 binding: `DB`

## 默认功能

- 用户注册、登录、登出
- 普通用户管理自己的收藏条目
- 管理员查看所有用户和所有收藏条目
- 收藏条目增删改查
- 按类型和状态筛选
