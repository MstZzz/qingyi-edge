<!-- 发布新版时，请将安装包以 QingYi-Edge.zip 的固定文件名附加到 Release，以保持下载直链可用。 -->
<div align="center">
  <img src="icons/128.png" alt="" width="88" height="88">
  <h1>轻译</h1>
  <p><strong>Edge 划词翻译，在原文旁直接看译文。</strong></p>
  <p>
    <a href="https://github.com/MstZzz/qingyi-edge/releases/latest/download/QingYi-Edge.zip"><strong>下载最新版（ZIP）</strong></a>
    · <a href="https://mstzzz.github.io/qingyi-edge/">轻译官网</a>
    · <a href="https://github.com/MstZzz/qingyi-edge/releases">版本记录</a>
    · <a href="安装与使用.txt">完整使用说明</a>
    · <a href="https://mstzzz.github.io/qingyi-edge/privacy/">隐私政策</a>
  </p>
</div>

<p align="center">
  <img src="docs/preview.png" width="760" alt="在 Edge 中选中一段日文，点击蓝色翻译图标后，简体中文译文在选区下方逐步显示。">
  <br>
  <sub>选中文字 → 点击蓝色图标 → 译文在原文旁逐步显示</sub>
</p>

## 快速上手

1. **下载并解压。** 把 ZIP 解压到准备长期保留的文件夹，无需编译。
2. **加载扩展。** 在 Edge 打开 `edge://extensions/`，开启「开发人员模式」，点击「加载解压缩的扩展」，选择直接包含 `manifest.json` 的文件夹。
3. **配置密钥。** 首次安装会自动打开设置页。选择服务商并填写 API Key，可先点「测试连接」，再点「保存设置」。
4. **开始翻译。** 刷新已打开的网页，选中文字，再点击选区旁的蓝色图标。**仅划词不会发起请求。**

> [!TIP]
> 普通网页上没看到蓝色图标？先刷新页面，再到 Edge 的扩展详情里检查「站点访问权限」。

## 从旧版升级

将新版 ZIP 解压到**原扩展目录**并覆盖同名文件，然后在 `edge://extensions/` 里点击「重新加载」，再刷新网页。不用先卸载旧版。

升级时保留服务商和密钥，旧版的简体中文默认值会切换到中英互译，其他目标语言保留。硅基流动的旧默认模型会自动换成新版默认模型，其他自定义模型保留。**想继续用 DeepSeek 或现有自定义模型，不用切换服务商。** 想主动改用新版默认模型，再选择「硅基流动」，点击「恢复默认」（如果已是默认就不用点），确认填好了硅基流动的 API Key 后保存。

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

测试连接只会用当前填写的配置翻译 Hello，可能产生少量费用，不会自动保存。保存成功表示设置已写入本机。

翻译请求由扩展直接发往你选择的服务商，不经过中转服务器。请求会发送选中文字、翻译提示词和模型参数，并使用对应的密钥鉴权。扩展不保存翻译历史；服务商可能按量收费，请避免翻译机密信息。

API Key 保存在当前 Edge 配置的扩展本地存储中，没有额外加密。请只在扩展设置里填写密钥，不要把它写进代码或提交到 GitHub。

<details>
<summary>代码结构</summary>

| 文件 | 用途 |
| :--- | :--- |
| [`manifest.json`](manifest.json) | Manifest V3 入口和权限 |
| [`content.js`](content.js) | 划词监听、翻译图标与弹窗 |
| [`worker.js`](worker.js) | 构建翻译请求并解析流式响应 |
| [`common.js`](common.js) | 服务商、语言列表与旧版设置兼容 |
| [`settings.html`](settings.html)、[`settings.css`](settings.css)、[`settings.js`](settings.js) | 设置界面和本地配置 |

</details>
