"use strict";
const byId = id => document.getElementById(id);
const form = document.querySelector("form");
const statusLine = byId("status");
const key = byId("key");
const model = byId("model");
const target = byId("target");
const remember = byId("remember");
const consent = byId("consent");
const revoke = byId("revoke");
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
let clearFeedback;
function feedback(text, state = "fail") {
  clearTimeout(clearFeedback);
  const box = byId("error");
  box.hidden = !text;
  box.textContent = text;
  box.dataset.state = state;
  if (!text) return;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const animation of box.getAnimations()) animation.cancel();
    box.animate(state === "fail"
      ? { transform: ["translateX(0)", "translateX(-5px)", "translateX(4px)", "translateX(-2px)", "translateX(0)"] }
      : { opacity: [0, 1], transform: ["translateY(5px)", "translateY(0)"] },
      { duration: 320, easing: "ease-out" });
  }
  if (state === "ok") clearFeedback = setTimeout(() => feedback(""), 4000);
}
function account() {
  return { key: key.value.trim(), remember: remember.checked, model: model.value.trim() || services[provider].model };
}
function update() {
  const before = saved[provider];
  const now = account();
  feedback("");
  byId("reset").hidden = model.value === services[provider].model;
  byId("retention").textContent = remember.checked ? "密钥长期保存在本机" : "密钥仅本次会话有效";
  revoke.hidden = !Object.keys(services).some(id => saved[id]?.key);
  const clearing = before?.key && !now.key;
  byId("save").textContent = clearing ? "清除该密钥并保存" : "保存并启用";
  if ((before?.key || "") !== now.key || (before?.model || services[provider].model) !== now.model ||
      !!before?.remember !== remember.checked || consent.checked !== (saved.grant === provider && !!before?.key) ||
      target.value !== QingYi.target(saved.target) || provider !== QingYi.provider(saved.provider)) {
    status("未保存", "dirty");
  } else if (now.key) {
    status(saved.grant === provider ? "已启用" : "待授权", saved.grant === provider ? "on" : "");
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
  remember.checked = !!config?.remember;
  consent.checked = saved.grant === id && !!saved[id]?.key;
  byId("providerName").textContent = service.name;
  const welcome = byId("welcome");
  welcome.hidden = !key.value || !!saved.grant;
  welcome.textContent = "已保留旧版密钥。请确认保存方式并授权，再启用在线翻译。";
  key.placeholder = "粘贴" + (id === "deepseek" ? " DeepSeek " : "硅基流动 ") + "API Key";
  hideKey();
  model.placeholder = service.model;
  model.value = config?.model || service.model;
  update();
}
async function init() {
  target.add(new Option("中英互译（其他语言译为中文）", "smart"));
  QingYi.languageOptions(target);
  await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  saved = await QingYi.preferences();
  target.value = QingYi.target(saved.target);
  showService(QingYi.provider(saved.provider));
  byId("controls").disabled = false;
  if (!key.value) key.focus({ preventScroll: true });
}
for (const radio of form.elements.service) {
  radio.addEventListener("change", () => showService(radio.value));
}
byId("eye").addEventListener("click", () => hideKey(key.type === "text"));
byId("reset").addEventListener("click", () => {
  model.value = services[provider].model;
  update();
});
for (const input of [key, model, target, remember, consent]) input.addEventListener("input", update);
byId("test").addEventListener("click", () => run(true));
form.addEventListener("submit", e => {
  e.preventDefault();
  run(false);
});
async function run(test) {
  if (byId("controls").disabled) return;
  const error = text => feedback((test ? "测试失败 · " : "保存失败 · ") + text);
  const now = account();
  if (!now.key && (test || !saved[provider]?.key)) {
    error("请先粘贴所选服务的 API Key。");
    return key.focus();
  }
  if (now.key && !/^[\x21-\x7e]+$/.test(now.key)) {
    error("请只粘贴密钥本身，不要包含空格或其他文字。");
    return key.focus();
  }
  if (now.key && !consent.checked) {
    error("请阅读数据使用说明，并勾选授权。");
    return consent.focus();
  }
  if (now.key && !/^[\w./:@+-]+$/.test(now.model)) {
    error("请填写服务商提供的模型 ID。");
    return model.focus();
  }
  if (now.key && Object.keys(services).some(id => id !== provider && now.key === saved[id]?.key)) {
    error("这把密钥已用于另一家服务，请检查服务商是否正确。");
    return key.focus();
  }
  const changes = { type: test ? "test" : "save", provider, ...now, target: target.value,
    consent: consent.checked, revision: saved.revision };
  byId("controls").disabled = true;
  hideKey();
  try {
    if (test) {
      feedback("正在测试连接…", "busy");
      const response = await chrome.runtime.sendMessage(changes);
      if (!response?.ok) return error(response?.error || "请重新打开设置后重试。");
      feedback("测试成功 · 当前密钥和模型可用", "ok");
      return;
    }
    feedback("正在保存…", "busy");
    const reply = await chrome.runtime.sendMessage(changes);
    if (!reply?.ok) return error(reply?.error || "请重新打开设置后重试。");
    saved = await QingYi.preferences();
    consent.checked = saved.grant === provider;
    remember.checked = !!saved[provider]?.remember;
    key.value = now.key;
    model.value = now.model;
    hideKey();
    update();
    status(now.key ? "已保存" : "已清除", now.key ? "on" : "");
    byId("welcome").hidden = true;
    feedback(now.key ? "保存成功 · 设置已生效" : "保存成功 · 密钥已清除", "ok");
  } catch {
    error(test ? "连接中断，请重新打开设置后重试。" : "未能保存到本机，请重新打开设置后再试。");
  } finally {
    byId("controls").disabled = false;
  }
}
revoke.addEventListener("click", async () => {
  revoke.disabled = true;
  try {
    const response = await chrome.runtime.sendMessage({ type: "revoke" });
    if (!response?.ok) return feedback(response?.error || "撤回失败，请重试。");
    saved = await QingYi.preferences();
    provider = null;
    for (const name of Object.keys(drafts)) delete drafts[name];
    showService(QingYi.provider(saved.provider));
    feedback("已停用划词并清除两家服务商的密钥。", "ok");
  } catch {
    feedback("无法确认撤回结果，请重新打开设置。");
  } finally { revoke.disabled = false; }
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.revision && !revoke.disabled && !byId("controls").disabled) {
    key.value = "";
    hideKey();
    consent.checked = false;
    for (const id of Object.keys(services)) {
      delete drafts[id];
      if (saved?.[id]) saved[id].key = "";
    }
    byId("controls").disabled = true;
    provider = null;
    QingYi.preferences().then(prefs => {
      saved = prefs;
      target.value = QingYi.target(saved.target);
      showService(QingYi.provider(saved.provider));
      byId("controls").disabled = false;
      feedback("已同步其他窗口的设置。", "ok");
    }).catch(() => feedback("设置已改变，请重新打开设置页。"));
  }
});
init().catch(() => {
  status("读取失败");
  feedback("无法读取本地设置，请重新加载星羽轻译。");
});
