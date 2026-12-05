# 林间笔记

打开网页就能写作的 Markdown 笔记工具，支持实时分栏预览、全文搜索、`[[笔记名]]` 链接和自动保存。

[打开林间笔记](https://liuyi0905.github.io/)

## 使用与备份

- 点击「新建笔记」开始编辑。可以在编辑、分栏和预览三种视图间切换。
- 「导入文件」支持批量导入 `.md`、`.markdown`、`.txt` 和本网站导出的 JSON 备份。同名但内容不同的笔记会另存一份。
- 「导出」可以下载当前笔记的 `.md` 文件，或用单个 `.json` 文件备份全部笔记。
- 笔记保存在当前网址对应的浏览器存储里。换设备、浏览器或网址时，先导出 JSON 备份，再导入新的使用环境。清除站点数据前也请先备份。

## 本地开发

本项目由静态 HTML、CSS 和 JavaScript 组成。Markdown 渲染依赖已放在 `vendor/` 目录，开发时无需安装前端依赖或执行构建。

在仓库根目录运行以下命令，然后打开 [本地预览](http://localhost:3000/)。

```bash
python3 -m http.server 3000 --bind 127.0.0.1
```

| 文件 | 用途 |
| --- | --- |
| `index.html` | 页面结构和入口 |
| `style.css` | 页面样式和响应式布局 |
| `app.js` | 编辑、搜索、预览及导入导出的交互 |
| `model.mjs` | 笔记数据、备份格式和导入合并逻辑 |
| `vendor/` | Markdown 解析和 HTML 清理库及其许可证 |

## 发布

GitHub Pages 从本仓库的 `main` 分支根目录发布。将验证好的改动合入 `main` 后，可以在仓库的 [Actions](https://github.com/liuyi0905/liuyi0905.github.io/actions) 页面查看发布状态。
