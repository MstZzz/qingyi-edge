<!-- 发布新版时，请将安装包以 QingYi-Edge.zip 的固定文件名附加到 Release，以保持下载直链可用。 -->
<div align="center">
  <img src="icons/128.png" alt="" width="88" height="88">
  <h1>星羽轻译 · StarPlume Translate</h1>
  <p><strong>Edge 划词翻译，在原文旁直接看译文。</strong></p>
  <p>
    <a href="https://microsoftedge.microsoft.com/addons/detail/faalcmeajebogdnbabbggdmhanhchkig"><strong>从 Microsoft Edge 商店安装</strong></a>
    · <a href="https://github.com/MstZzz/starplume-translate/releases/latest/download/QingYi-Edge.zip"><strong>下载最新版（ZIP）</strong></a>
    · <a href="https://mstzzz.github.io/starplume-translate/">星羽轻译官网</a>
    · <a href="https://github.com/MstZzz/starplume-translate/releases">版本记录</a>
    · <a href="安装与使用.txt">完整使用说明</a>
    · <a href="https://mstzzz.github.io/starplume-translate/privacy/">隐私政策</a>
  </p>
</div>

<p align="center">
  <img src="docs/preview.png" width="760" alt="星羽轻译本地体验页展示英文选区和对应的简体中文预设译文。">
  <br>
  <sub>本地体验 · 选中例句 → 点击蓝色图标 → 在选区旁读译文</sub>
</p>

## 快速上手

**无需密钥即可体验。** 在设置中点「立即体验」，选中一整句英文、中文或日文，再点蓝色图标。例句和译文都包含在安装包内，离线也能用。

1. **安装扩展。** 打开 [Edge 商店](https://microsoftedge.microsoft.com/addons/detail/faalcmeajebogdnbabbggdmhanhchkig)，点「获取」，确认添加扩展后跳到第 3 步。
2. **可选的手动安装方式。** 将 ZIP 解压到长期保留的文件夹。在 Edge 打开 `edge://extensions/`，开启「开发人员模式」，点击「加载解压缩的扩展」，选择直接包含 `manifest.json` 的文件夹。
3. **配置密钥。** 首次安装会自动打开设置页。在线翻译需自备 API Key。选择服务商、填写密钥并阅读授权说明。勾选同意后可先测试连接，再点「保存并启用」。
4. **开始翻译。** 刷新已打开的网页，选中文字，再点击选区旁的蓝色图标。**仅划词不会发起请求。**

> [!TIP]
> 普通网页上没看到蓝色图标？先确认已授权并启用服务，使用会话密钥时重启浏览器后需重新填写。刷新页面，再到 Edge 的扩展详情里检查「站点访问权限」。

## 从旧版升级

商店版由 Edge 自动更新。手动安装的用户请将新版 ZIP 解压到**原扩展目录**并覆盖同名文件，然后在 `edge://extensions/` 里点击「重新加载」，再刷新网页。不用先卸载旧版。

v1.2.0 及更早版本的本机密钥会保留。升级后需重新授权并启用。取消长期保存后重新保存，可改用会话密钥。

## 翻译设置

| 服务商 | 默认模型 | 获取 API Key |
| :--- | :--- | :--- |
| 硅基流动（新安装默认） | `Qwen/Qwen3.5-35B-A3B` | [硅基流动控制台](https://cloud.siliconflow.cn/account/ak) |
| DeepSeek | `deepseek-flash` | [DeepSeek 开放平台](https://platform.deepseek.com/api_keys) |

默认中英互译，其他语言译为简体中文。仅含汉字的日文可能被识别为中文，可在弹窗中手动切换译入语言。两个默认模型都关闭思考模式，并以流式方式显示译文。你可以在设置中更改模型 ID 和默认目标语言。两家的密钥分别保存，切换后记得保存设置。

## 使用技巧

- **移动或固定弹窗：** 拖动顶部横线移动，点击图钉固定，按 `Esc` 或点击 × 关闭。
- **换语言或看长译文：** 在弹窗里切换语言会重新发起请求。每次最多选择 6,000 个字符，长译文可滚动，也可用鼠标选取。
- **适用页面：** 支持普通 HTTP / HTTPS 网页；不支持 Edge 内部页、扩展商店等受限页面，也不识别图片里的文字。

## 隐私与费用

未授权时，扩展不读取普通网页的选区。设置页内置[隐私政策](privacy.html)。

测试连接只会用当前填写的配置翻译 Hello，可能产生少量费用，不会自动保存。测试本身不会启用网页划词。

翻译请求由扩展直接发往你选择的服务商，不经过中转服务器。请求会发送选中文字、翻译提示词和模型参数，并使用对应的密钥鉴权。扩展不保存翻译历史；服务商可能按量收费，请避免翻译机密信息。

新密钥默认只在当前浏览器会话有效，重新加载扩展或重启浏览器后需要重新填写。选择长期保存后密钥存入扩展本地存储，不额外加密。点击「撤回授权并清除全部密钥」可停止网页翻译并删除两家密钥。请只在扩展设置里填写密钥，不要把它写进代码或提交到 GitHub。

<details>
<summary>代码结构</summary>

| 文件 | 用途 |
| :--- | :--- |
| `demo.html`、`demo.css`、`demo.js` | 内置例句，复用网页的划词和弹窗交互 |
| [`manifest.json`](manifest.json) | Manifest V3 入口和权限 |
| [`content.js`](content.js) | 划词监听、翻译图标与弹窗 |
| [`worker.js`](worker.js) | 构建翻译请求并解析流式响应 |
| [`common.js`](common.js) | 服务商、语言列表与旧版设置兼容 |
| [`settings.html`](settings.html)、[`settings.css`](settings.css)、[`settings.js`](settings.js) | 设置界面和本地配置 |

</details>
