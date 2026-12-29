"use strict";
const byId = id => document.getElementById(id);
const form = document.querySelector("form");
const statusLine = byId("status");
const key = byId("key");
const model = byId("model");
const target = byId("target");
const services = QingYi.services;
const drafts = {};
let saved;
let provider;

function hideKey(hide = true) {
  key.type = hide ? "password" : "text";
  const eye = byId("eye");
  eye.title = hide ? "显示密钥" : "隐藏密钥";
  eye.setAttribute("aria-label", eye.title);
  eye.setAttribute("aria-pressed", String(!hide));
}
function status(text, state = "") {
  statusLine.textContent = text;
  statusLine.dataset.state = state;
}
function error(text) {
  byId("error").textContent = text;
  byId("error").hidden = !text;
}
function account() {
  return { key: key.value.trim(), model: model.value.trim() || services[provider].model };
}
function update() {
  const before = saved[provider];
  const now = account();
  error("");
  byId("reset").hidden = model.value === services[provider].model;
  const clearing = before?.key && !now.key;
  byId("save").textContent = clearing ? "清除该密钥并保存" : "保存设置";
  if ((before?.key || "") !== now.key || (before?.model || services[provider].model) !== now.model ||
      target.value !== QingYi.target(saved.target) || provider !== QingYi.provider(saved.provider)) {
    status("未保存", "dirty");
  } else if (now.key) {
    status("已配置", "on");
  } else {
    status("未配置");
  }
}
function showService(id) {
  if (provider) drafts[provider] = account();
  provider = id;
  const config = drafts[id] || saved[id];
  const service = services[id];
  form.elements.service.value = id;
  byId("getKey").href = service.keys;
  key.value = config?.key || "";
  key.placeholder = "粘贴" + (id === "deepseek" ? " DeepSeek " : "硅基流动 ") + "API Key";
  hideKey();
  model.placeholder = service.model;
  model.value = config?.model || service.model;
  update();
}
async function init() {
  QingYi.languageOptions(target);
  await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  saved = await QingYi.preferences();
  target.value = QingYi.target(saved.target);
  showService(QingYi.provider(saved.provider));
  byId("controls").disabled = false;
}
for (const radio of form.elements.service) {
  radio.addEventListener("change", () => showService(radio.value));
}
byId("eye").addEventListener("click", () => hideKey(key.type === "text"));
byId("reset").addEventListener("click", () => {
  model.value = services[provider].model;
  update();
});
for (const input of [key, model, target]) input.addEventListener("input", update);
form.addEventListener("submit", async e => {
  e.preventDefault();
  const now = account();
  if (!now.key && !saved[provider]?.key) {
    error("请先粘贴所选服务的 API Key。");
    return key.focus();
  }
  if (now.key && !/^[\x21-\x7e]+$/.test(now.key)) {
    error("请只粘贴密钥本身，不要包含空格或其他文字。");
    return key.focus();
  }
  if (!/^[\w./:@+-]+$/.test(now.model)) {
    error("请填写服务商提供的模型 ID。");
    return model.focus();
  }
  if (now.key && Object.keys(services).some(id => id !== provider && now.key === saved[id]?.key)) {
    error("这把密钥已用于另一家服务，请检查服务商是否正确。");
    return key.focus();
  }
  if (provider === "siliconflow") now.useDefaultModel = now.model === services[provider].model;
  const changes = { provider, target: target.value, [provider]: now };
  byId("controls").disabled = true;
  try {
    await chrome.storage.local.set(changes);
    Object.assign(saved, changes);
    key.value = now.key;
    model.value = now.model;
    hideKey();
    update();
    status(now.key ? "已保存" : "已清除", now.key ? "on" : "");
  } catch {
    error("未能保存到本机，请重新打开设置后再试。");
  } finally {
    byId("controls").disabled = false;
  }
});
init().catch(() => {
  status("读取失败");
  error("无法读取本地设置，请在扩展管理页重新加载轻译。");
});
