# 邮箱登录与注册 · 前端

中文账户页面，支持邮箱注册、登录、密码显隐、刷新后恢复会话和退出。注册时可填选填昵称（≤32 字符，留空使用邮箱前缀），登录后欢迎卡片优先展示昵称。使用 HTML、CSS 和原生 JavaScript，无需构建。

## 本地运行

安装 Go 1.25 或更高版本，在同一目录下克隆两个仓库并启动配套服务。

```bash
git clone git@github.com:Xcial-25/login-web.git frontend
git clone git@github.com:Xcial-25/login-server.git backend
cd backend
ADDR=127.0.0.1:8080 go run .
```

打开 [本地登录页面](http://localhost:8080)。前端从同一站点的 `/api/` 请求账户接口，由浏览器通过 Cookie 维持登录状态。

公开部署时，静态目录只需包含 `index.html`、`styles.css` 和 `app.js`。接口及服务配置见[后端仓库](https://github.com/Xcial-25/login-server)。
