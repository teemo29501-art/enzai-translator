# 恩仔 · 网页英译中

面向中文用户的 Chrome 扩展：自动将 GitHub 的菜单、README、议题等英文网页内容翻译为简体中文，其他网站可按站点启用。使用 Chrome 内置本地 Translator API，不需要订阅、API 密钥或自建服务器。

## 功能

- GitHub 默认自动汉化，常用菜单内置词表，无需语言包也可使用。
- 英文正文由 Chrome 本地翻译模型处理，首次需要下载语言包。
- 支持动态加载的新内容，尽量保护代码块、文件名、技术标识符、链接和输入框。
- 网页右下角可一键恢复原文、暂停或重新开启中文模式。
- 其他网站仅在用户主动授权后启用，不默认读取所有网站。
- 不上传网页文本，不发送遥测数据，不保存网页翻译历史。

## 安装（无需命令行）

1. 在本仓库点击绿色 **Code** → **Download ZIP**，解压文件。
2. 在 Chrome 地址栏打开 `chrome://extensions`。
3. 开启右上角的「开发者模式（Developer mode）」。
4. 点击「加载未打包的扩展程序（Load unpacked）」；选择解压后包含 `manifest.json` 的文件夹。
5. 打开或刷新 GitHub，点击右下角的「启用全文翻译」，等待 Chrome 下载本地中英语包。
6. 下载完成后即可自动翻译新加载的页面内容；工具栏可固定扩展图标。

**要求：** 桌面版 Google Chrome 138 或以上，首次语言包下载需要联网。无需 Node.js。

## 其他网站

打开普通网页，点击工具栏上的「恩仔 · 翻译」，再点击「开启本站自动翻译」。仅为当前网站授予权限。可随时暂停；撤销访问权限可在 Chrome 扩展的详情页完成。

## 已验证

- v1.0.0 在 macOS Chrome 上安装成功。
- Godot 官方 GitHub 仓库：菜单词表、实际本地语言包下载、README 正文翻译与文件名保留。
- 模拟测试覆盖动态文字、恢复英文、输入框保护、暂停持久化和单站点授权。

## 权限和隐私

| 权限 | 使用目的 |
| --- | --- |
| storage | 保存每个网站的启用或暂停状态 |
| activeTab | 识别当前网页 |
| scripting | 为用户授权的网站注入翻译脚本 |
| github.com、docs.github.com | 默认支持 GitHub |
| 可选 HTTP/HTTPS 网站权限 | 只在用户选择开启某个网站时请求 |

本扩展无外部服务器、跟踪、第三方翻译接口。使用 Chrome 自带翻译模型，语言包由 Chrome 下载；翻译文本在浏览器中处理。程序不会修改远程仓库或提交代码。翻译可能存在术语误译或漏译，涉及命令、软件名称和关键技术信息应以原文为准。部分浏览器内部页面、图片、跨域 iframe、编辑器不支持翻译。

## 项目结构

```
manifest.json    扩展清单（Manifest V3）
dictionary.js    GitHub 常用菜单词表
content.js       网页翻译、代码保护、还原与动态内容监听
popup.html       扩展弹窗
popup.js         网站授权与开关
icons/           扩展图标
```

## 贡献

欢迎提出问题和改进建议。请勿在公开 Issue 中提交账号密码、私有仓库内容或其他敏感信息。

## 开源许可

MIT License，详见 [LICENSE](LICENSE)。

Chrome Translator API 官方文档：[Translation with built-in AI](https://developer.chrome.com/docs/ai/translator-api)。
