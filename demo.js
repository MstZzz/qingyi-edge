"use strict";

// This extension page has no translation port. Only exact examples are looked up.
const XingyuDemo = (() => {
  const codes = ["en", "zh-Hans", "ja"];
  const rows = [
    {en:"Every book opens a little window.", "zh-Hans":"每本书都为你打开一扇小窗。", ja:"どの本も、小さな窓を開いてくれる。"},
    {en:"A small dragon lives in the valley.", "zh-Hans":"山谷里住着一只小龙。", ja:"谷には小さな竜が住んでいる。"},
    {en:"The first star shines above the hills.", "zh-Hans":"第一颗星星在山丘上空闪耀。", ja:"丘の上に一番星が輝いている。"}
  ];
  const sentences = document.getElementById("sentences");
  const buttons = document.querySelectorAll(".tabs button");
  function choose(code) {
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.code === code));
    sentences.lang = code;
    sentences.replaceChildren(...rows.map(row => {
      const p = document.createElement("p");
      const phrase = document.createElement("span");
      phrase.textContent = row[code];
      p.append(phrase);
      return p;
    }));
  }
  for (const button of buttons) button.addEventListener("click", () => choose(button.dataset.code));
  choose("en");
  return {
    codes,
    lookup(text) {
      for (const row of rows) {
        const code = codes.find(lang => row[lang] === text);
        if (code) return { code, row };
      }
    }
  };
})();
