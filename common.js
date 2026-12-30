"use strict";

const QingYi = (() => {
  const languages = {
    "zh-Hans": "中文（简体）", "zh-Hant": "中文（繁體）",
    en: "英语", ja: "日语", ko: "韩语", fr: "法语", de: "德语",
    es: "西班牙语", pt: "葡萄牙语", it: "意大利语", ru: "俄语",
    ar: "阿拉伯语", hi: "印地语", th: "泰语", vi: "越南语",
    id: "印尼语", nl: "荷兰语", tr: "土耳其语", pl: "波兰语"
  };
  const services = {
    deepseek: {
      name: "DeepSeek",
      url: "https://api.deepseek.com/chat/completions",
      keys: "https://platform.deepseek.com/api_keys",
      model: "deepseek-flash"
    },
    siliconflow: {
      name: "硅基流动",
      url: "https://api.siliconflow.cn/v1/chat/completions",
      keys: "https://cloud.siliconflow.cn/account/ak",
      model: "Qwen/Qwen3.5-35B-A3B"
    }
  };
  function languageOptions(select, auto = false) {
    if (auto) select.add(new Option("自动检测", "auto"));
    for (const [code, label] of Object.entries(languages)) {
      select.add(new Option(label, code));
    }
  }
  // v1.0 saved the default model as a literal ID. Resolve it on read, without
  // rewriting keys or preventing a user from explicitly selecting it again.
  async function preferences() {
    const names = Object.keys(services);
    const [prefs, temporary] = await Promise.all([
      chrome.storage.local.get(["provider", "target", "targetMode", "grant", "revision", ...names]),
      chrome.storage.session.get(names)
    ]);
    for (const name of names) {
      const entry = prefs[name];
      if (!entry) continue;
      // Old versions stored the key on disk. Keep it until the user changes this choice.
      entry.remember = !!entry.key;
      if (!entry.remember && entry.sessionId && temporary[name]?.id === entry.sessionId) {
        entry.key = temporary[name].key;
      }
    }
    // Earlier versions saved Simplified Chinese even when the default was untouched.
    if (!prefs.targetMode && prefs.target === "zh-Hans") prefs.target = "smart";
    const sf = prefs.siliconflow;
    if (sf && (sf.useDefaultModel ?? (sf.model === "deepseek-ai/DeepSeek-V4-Flash"))) {
      sf.model = services.siliconflow.model;
    }
    return prefs;
  }
  return {
    languages, services, languageOptions, preferences, maxChars: 6000,
    provider: id => Object.hasOwn(services, id) ? id : "siliconflow",
    target: code => Object.hasOwn(languages, code) ? code : "smart"
  };
})();
