# DSH Side Chat

在 DeepSeek Harness 的右侧栏开一个临时对话。主会话继续执行时，可以在侧聊中追问进度、解释一段输出，或者讨论下一步。同一个主会话下可以打开多个独立侧聊，关闭标签或收起右侧栏后可从会话面板找回。

Side Chat 0.1.15-alpha.1 适配 DeepSeek Harness 0.4.0-alpha.1、0.3.0-rc.2 和 0.3.0-alpha.1。在提供原生会话面板活动接口的客户端中，可使用新增的「侧边聊天」列表。使用 0.2.3-alpha.2 内核的用户请继续使用 [Side Chat 0.1.9](https://github.com/yhfgyyf/dsh-side-chat/releases/tag/v0.1.9)。

- 输入 `/side`，或点击会话标题栏的“打开侧聊”按钮。
- 输入 `/side 问题`，打开侧聊并直接提问。
- 打开第一条侧聊后，点击主会话右上角的「会话面板」，在「侧边聊天」中点击标题可切换侧聊。标题取自该侧聊的第一次提问，不使用主会话的内容。点击分组右侧的「＋」可另开一条。每条侧聊的草稿、上下文和回复相互独立。
- 配合 DSH Desktop 的原生引用菜单，选中会话文字后可“引用文本到主会话”或“在侧边聊天中提问”。侧聊已打开时直接复用原侧聊，保留草稿，引用不会自动发送。
- 侧聊使用原生聊天界面，支持流式回复、连续提问、附件、停止、模型和权限设置。
- 新建侧聊时聊天区为空。主会话历史只作为后台参考上下文；侧聊界面只显示打开后提交的新问题和回复。
- 主会话继续运行；侧聊独立处理新问题，不自动继续主任务、目标或历史中的工具调用。以打开时已记录的上下文为基底，每次侧聊模型调用都会补入主会话后续消息、工具结果及当前可见流式输出，作为后台参考，不显示到侧聊记录中。
- 同一主会话再次执行 `/side` 会回到当前选中的侧聊。侧聊中不能再创建侧聊。
- 点标签的「×」只关闭标签。要找回原对话，打开「会话面板 → 侧边聊天」并点击标题。消息、草稿和正在生成的回复都会保留。要停止生成，请点侧聊输入框旁的停止按钮。
- 收起右侧栏会保留当前标签。关掉所有侧聊标签后，输入 `/side` 新建空白侧聊，之前的侧聊仍在会话面板中。没有会话面板的旧客户端可用 `/side` 回到上次的侧聊。
- 临时侧聊不出现在左侧的普通会话列表。切换主会话时只显示属于该主会话的侧聊。刷新页面、退出 App 或停用插件会结束全部临时侧聊。若进程被强制终止，下一次启用时只清理该版本标记的临时侧聊缓存。
- 遗留临时侧聊若因日志损坏或文件锁定而无法清理，会保留原文件并在日志中记录警告；不阻止插件启用，也不会恢复到新侧聊中。无效的临时标记同样保留，其他有效临时侧聊继续清理。

侧聊继承主会话上下文，可见记录独立。底层使用 DSH 原生分支及临时磁盘缓存，结束时通过原生会话删除接口清理，不保留可恢复归档。继承的目标只在侧聊分支清除，主会话的目标不变。模型和权限沿用 DSH 的原生分支行为。0.1.0 已保存的分支没有新版本的临时标记，升级会保留这些旧记录。

## 安装

在 Desktop 的「插件 → 添加插件」中选择本地包 [dsh-side-chat-0.1.15-alpha.1.tgz](https://github.com/yhfgyyf/dsh-side-chat/releases/tag/v0.1.15-alpha.1)，无需解压。升级前请先保存需要保留的临时侧聊内容。更新插件后重启 DSH。

Web 用户可在插件包所在目录执行以下命令，然后重启 Web 进程并刷新页面。

```sh
dsh plugin --profile web add ./dsh-side-chat-0.1.15-alpha.1.tgz
```

同一份插件包用于 macOS、Windows、Ubuntu 和麒麟；插件没有生产依赖，不携带平台原生库。App 不预装该插件，更新 App 不会替换已有插件。

## 开发

使用 Node.js 24.22.3 构建并运行测试。

```sh
git clone https://github.com/yhfgyyf/dsh-side-chat.git
cd dsh-side-chat
npm ci
npm test
npm run build
```

源码在 `src/`，构建输出在 `dist/package/`。仓库包含构建产物，从 GitHub 安装无需在用户 profile 编译 Client。插件通过 `dsh.bundle.patch` 加载 Host，通过 `dsh.client` 与 `./client` 导出加载浏览器模块，React 由 DSH 原生模块表提供。结构参考 [官方 UI 插件说明](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/preset/agent-preset/skills/cordis-plugin-development/references/ui-plugin.md)。

`npm run test:app` 和 `npm run test:web` 是原生集成检查，需要相邻的 `../dsh-desktop` App 源码目录，且其中已安装 Electron、构建 App 并准备 `.runtime`。检查使用隔离 profile 和本地模拟模型，不访问真实模型服务。`npm run check` 执行全部检查，覆盖空白开启、后台上下文、连续提问、会话面板多侧聊切换、收起后恢复、关闭标签后找回草稿和流式回复、重新创建、页面离开时清理和主会话继续运行。Web 检查启动原生 `dsh --profile web` 网页前端，不注入 Desktop 桥接。

`node scripts/test-app.mjs --content-tools` 验证 Desktop 的选文引用、主/侧草稿隔离、当前面板搜索、原生视图与 Office 预览、快捷键分流和切换会话的异步竞态。

打包可运行 `npm pack ./dist/package --pack-destination /绝对路径/输出目录`。Vite 仅用于开发构建；发行插件没有生产依赖，不包含 App 运行时或其他用户插件。Apache-2.0 许可见 [LICENSE](LICENSE)。
