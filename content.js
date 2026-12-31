(() => {
  "use strict";
  if (!document.documentElement || document.contentType === "application/pdf") return;

  const demo = location.protocol === "chrome-extension:" && location.pathname === "/demo.html";
  let revision = null;
  let stateRequest = 0;
  let exampleTimer;

  const styles = `
    :host {
      all: initial !important;
      display: block !important;
      position: fixed !important;
      inset: 0 auto auto 0 !important;
      width: 0 !important;
      height: 0 !important;
      pointer-events: none !important;
      z-index: 2147483647 !important;
      direction: ltr !important;
      writing-mode: horizontal-tb !important;
    }
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }
    [popover] {
      position: fixed; inset: auto; margin: 0; padding: 0; border: none;
      color: #f5f5f6; color-scheme: dark; pointer-events: auto;
      overflow: visible; background: transparent; isolation: isolate;
      font: 14px/1.5 "Segoe UI", "Microsoft YaHei UI", "PingFang SC", sans-serif;
      text-align: left; letter-spacing: normal; user-select: none;
    }
    button, select {
      appearance: none; padding: 0; margin: 0; font: inherit; color: inherit;
      background: none; border: none; outline: none; cursor: pointer;
      transition: background-color .14s, color .14s;
    }
    :focus-visible { outline: 2px solid #96afff; outline-offset: 1px; }
    svg { display: block; pointer-events: none; }
    #mark {
      width: 32px; height: 32px; padding: 5px; border-radius: 10px;
      transition: transform .14s, filter .14s;
    }
    #mark svg {
      width: 100%; height: 100%; border-radius: 6px;
      box-shadow: 0 0 0 1px #ffffffed, 0 2px 7px #18225142, 0 1px 3px #14183738;
      background: linear-gradient(145deg, #67a5ff, #416df7 50%, #3733bd);
    }
    #mark:hover { transform: scale(1.06); filter: brightness(1.08); }
    #mark:active { transform: scale(.96); }
    #panel {
      width: min(398px, calc(100vw - 20px)); max-height: calc(100vh - 20px);
      border-radius: 14px; background: #333435;
      border: 1px solid #ffffff14; overflow: hidden;
      box-shadow: 0 10px 34px #0d0f1b30, 0 2px 8px #080b1833;
    }
    #panel:popover-open { display: flex; flex-direction: column; }
    #bar {
      height: 33px; flex-shrink: 0; display: flex; align-items: center;
      padding: 0 8px; gap: 2px; cursor: grab; justify-content: flex-end;
      touch-action: none;
    }
    #bar:active { cursor: grabbing; }
    #bar::before {
      content: ""; position: absolute; width: 21px; left: calc(50% - 10px);
      height: 6px; border-block: 1.5px solid #797a7b; border-radius: 1px;
    }
    #bar button { padding: 5px; border-radius: 7px; color: #b8b9bd; }
    #bar button:hover { color: white; background-color: #ffffff14; }
    #bar button[aria-pressed="true"] { color: #b4c6ff; background: #6684ff29; }
    #languages {
      display: grid; align-items: center; margin: 0 17px;
      grid-template-columns: minmax(0,1fr) 18px minmax(0,1fr); gap: 13px;
    }
    #languages > svg { color: #b5b6b9; }
    label { display: block; position: relative; min-width: 0; }
    select {
      display: block; width: 100%; height: 37px; font-size: 14px;
      padding: 0 27px 0 12px; text-overflow: ellipsis;
      border-radius: 10px; background-color: #505153; color: #fcfcfc;
    }
    select:hover { background-color: #5b5c60; }
    select:disabled { cursor: wait; }
    label > svg { position: absolute; right: 10px; top: calc(50% - 7px); }
    label:first-child { color: #ceced1; }
    label:first-child select { color: inherit; }
    option { background-color: #38393b; color: #fafafa; }
    #body {
      margin: 14px 17px 18px; overflow: auto; overscroll-behavior: contain;
      max-height: min(48vh, 385px); scrollbar-width: thin;
      scrollbar-color: #77797c transparent;
    }
    #result {
      color: #fafafb; white-space: pre-wrap; line-height: 1.7; font-size: 16px;
      user-select: text; cursor: text; overflow-wrap: anywhere; text-align: start;
    }
    #result::selection { background: #607ad2; color: white; }
    #note { color: #d4d5da; font-size: 14px; line-height: 1.8; }
    #note.busy { display: flex; align-items: center; gap: 9px; }
    .busy::before {
      content: ""; display: inline-block; width: 13px; height: 13px;
      border: 2px solid #ffffff36; border-top-color: #becbff;
      border-radius: 50%; animation: spin .75s linear infinite;
    }
    #settings { display: block; margin-top: 8px; font-weight: 500; color: #b6c7ff; }
    #settings:hover { color: white; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes reveal { from { opacity: 0; transform: translateY(2px); } }
    @media (prefers-reduced-motion: no-preference) {
      :popover-open { animation: reveal .12s ease-out; }
    }
    @media (prefers-reduced-motion: reduce) {
      *::before { animation: none !important; }
    }
    @media (max-width: 340px) {
      #languages { margin: 0 10px; gap: 6px; }
      select { font-size: 13px; padding-left: 8px; }
      #body { margin: 10px; }
    }
    @media (max-height: 160px) {
      #bar { height: 25px; }
      #body { margin-block: 5px; }
      select { height: 28px; }
    }
    @media (forced-colors: active) {
      #mark svg { forced-color-adjust: none; }
      #mark, #panel, select { border: 1px solid ButtonText; }
    }
  `;

  const glyphs = {
    pin: "M6 3h12l-2.5 3v5l4 4h-15l4-4V6L6 3ZM12 15v6",
    close: "M5.5 5.5l13 13m0-13-13 13",
    arrow: "M3 12h17m-7-7 7 7-7 7",
    down: "m6 9 6 6 6-6"
  };
  function icon(name, size) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", name === "mark" ? "0 0 32 32" : "0 0 24 24");
    svg.setAttribute("width", size);
    svg.setAttribute("height", size);
    svg.setAttribute("aria-hidden", "true");
    if (name === "mark") {
      const layers = [
        ["#a9edff", "M5 27Q13 14 25 8C24 14 23 16 18 17.5L22 17Q21 21 13 22L17 22.5Q15 25 9 24Z"],
        ["#fff", "M5 26Q8 12 16 10L14.5 13Q19 7 27 5Q16 14 11 20L6 27Q4.5 28 5 26Z"],
        ["#ffe477", "M8 2.8Q8.9 7.1 13.2 8Q8.9 8.9 8 13.2Q7.1 8.9 2.8 8Q7.1 7.1 8 2.8Z"],
        ["#fff6b6", "M24 19Q24.6 22.5 28 23Q24.6 23.5 24 27Q23.4 23.5 20 23Q23.4 22.5 24 19Z"]
      ];
      for (const [fill, d] of layers) {
        const layer = document.createElementNS(ns, "path");
        layer.setAttribute("fill", fill);
        layer.setAttribute("d", d);
        svg.append(layer);
      }
      return svg;
    }
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", glyphs[name]);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", name === "down" ? "2.2" : "1.8");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
    return svg;
  }

  let host, shadow, mark, panel, bar, pin, source, target, result, note, settings, body;
  let pending, current, port, drag, timer;
  let pinned = false;
  let moved = false;
  let inside = false;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const open = el => el?.matches(":popover-open");
  function element(parent, tag, id) {
    const node = document.createElement(tag);
    if (id) node.id = id;
    parent.append(node);
    return node;
  }
  function button(parent, id, label, action, size) {
    const node = element(parent, "button", id);
    node.type = "button";
    node.title = label;
    node.setAttribute("aria-label", label);
    if (size) node.append(icon(id, size));
    node.addEventListener("click", e => {
      if (e.isTrusted) action();
    });
    return node;
  }
  function languageSelect(parent, auto) {
    const label = element(parent, "label");
    const select = element(label, "select", auto ? "source" : "target");
    select.setAttribute("aria-label", auto ? "原文语言" : "目标语言");
    if (demo) {
      if (auto) select.add(new Option("自动检测", "auto"));
      for (const code of XingyuDemo.codes) select.add(new Option(QingYi.languages[code], code));
    } else {
      QingYi.languageOptions(select, auto);
    }
    label.append(icon("down", 14));
    select.addEventListener("change", e => {
      if (e.isTrusted && current) translate();
    });
    return select;
  }
  function mount() {
    if (host?.isConnected) return;
    host = document.createElement("div");
    shadow = host.attachShadow({ mode: "closed" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(styles);
    shadow.adoptedStyleSheets = [sheet];
    mark = button(shadow, "mark", "翻译选中文字", activate, 32);
    mark.popover = "manual";
    mark.addEventListener("mousedown", e => e.preventDefault());
    panel = element(shadow, "section", "panel");
    panel.popover = "manual";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "划词翻译");
    panel.lang = "zh-CN";
    bar = element(panel, "div", "bar");
    bar.title = "拖动窗口";
    pin = button(bar, "pin", "固定窗口", () => setPinned(!pinned), 16);
    button(bar, "close", "关闭（Esc）", close, 16);
    setPinned(false);
    bar.addEventListener("pointerdown", startDrag);
    bar.addEventListener("pointermove", onDrag);
    bar.addEventListener("lostpointercapture", () => { drag = null; });

    const row = element(panel, "div", "languages");
    source = languageSelect(row, true);
    row.append(icon("arrow", 18));
    target = languageSelect(row, false);
    body = element(panel, "div", "body");
    body.setAttribute("aria-live", "polite");
    note = element(body, "div", "note");
    result = element(body, "div", "result");
    result.dir = "auto";
    settings = button(body, "settings", "打开翻译设置", () => {
      try {
        chrome.runtime.sendMessage({ type: "settings" }).catch(contextError);
      } catch { contextError(); }
    });
    settings.textContent = "去设置 →";
    for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click"]) {
      shadow.addEventListener(type, e => e.stopPropagation());
    }
    document.documentElement.append(host);
    new ResizeObserver(() => placePanel()).observe(panel);
  }
  function setPinned(value) {
    pinned = value;
    pin.setAttribute("aria-pressed", String(value));
    pin.title = value ? "取消固定" : "固定窗口";
    pin.setAttribute("aria-label", pin.title);
  }
  function position(node, x, y) {
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    node.style.left = Math.round(clamp(x, 9, width - node.offsetWidth - 9)) + "px";
    node.style.top = Math.round(clamp(y, 9, height - node.offsetHeight - 9)) + "px";
  }
  function placePanel() {
    if (!open(panel) || !current) return;
    if (moved) {
      panel.style.removeProperty("max-height");
      position(panel, panel.offsetLeft, panel.offsetTop);
      return;
    }
    const { left, x, top, bottom } = current;
    const below = innerHeight - bottom;
    // Choose a side independently of the changing height of a streamed result.
    const down = below >= 255 || below >= top;
    const room = (down ? below : top) - 19;
    panel.style.maxHeight = Math.min(innerHeight - 20, Math.max(168, room)) + "px";
    const y = down ? bottom + 9 : top - panel.offsetHeight - 9;
    position(panel, Math.max(left, x - panel.offsetWidth + 60), y);
  }
  function startDrag(e) {
    if (e.target !== bar || e.button !== 0 || !e.isTrusted) return;
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    drag = { x: e.clientX - panel.offsetLeft, y: e.clientY - panel.offsetTop };
  }
  function onDrag(e) {
    if (!drag || !bar.hasPointerCapture(e.pointerId)) return;
    moved = true;
    panel.style.removeProperty("max-height");
    position(panel, e.clientX - drag.x, e.clientY - drag.y);
  }

  function hideMark() {
    pending = null;
    if (open(mark)) mark.hidePopover();
  }
  function cancel() {
    clearInterval(exampleTimer);
    if (!port) return;
    const old = port;
    port = null;
    old.disconnect();
  }
  function close() {
    clearTimeout(timer);
    hideMark();
    cancel();
    current = drag = null;
    if (open(panel)) panel.hidePopover();
    if (panel) {
      result.textContent = note.textContent = "";
      setPinned(false);
    }
  }
  function activate() {
    if (!pending) return;
    const keep = pinned && open(panel);
    current = pending;
    hideMark();
    if (keep) moved = true;
    if (!keep) {
      moved = false;
      target.value = "zh-Hans";
      panel.showPopover();
    }
    source.value = "auto";
    translate(true);
  }
  function showNote(text, configure = false, busy = false) {
    result.textContent = "";
    note.hidden = false;
    note.textContent = text;
    note.className = busy ? "busy" : "";
    settings.hidden = !configure;
    body.setAttribute("aria-busy", String(busy));
    source.disabled = target.disabled = false;
    placePanel();
  }
  function contextError() {
    showNote("扩展已更新或连接中断，请刷新网页后重试。");
  }
  function showExample(useDefault) {
    const sample = XingyuDemo.lookup(current.text);
    if (!sample) return showNote("体验模式仅支持下方例句，请完整选中一句原文。");
    if (useDefault) target.value = sample.code === "zh-Hans" ? "en" : "zh-Hans";
    if (source.value !== "auto" && source.value !== sample.code) {
      return showNote("这句例文的语言是" + QingYi.languages[sample.code] + "，请选择自动检测或对应语言。");
    }
    const text = sample.row[target.value];
    if (!text) return;
    note.hidden = settings.hidden = true;
    source.disabled = target.disabled = false;
    result.lang = target.value;
    result.textContent = "";
    const chars = Array.from(text);
    const display = () => {
      result.textContent += chars.shift();
      if (!chars.length) {
        clearInterval(exampleTimer);
        body.setAttribute("aria-busy", "false");
      }
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      result.textContent = text;
      body.setAttribute("aria-busy", "false");
    } else {
      body.setAttribute("aria-busy", "true");
      exampleTimer = setInterval(display, 26);
    }
    placePanel();
  }
  function translate(useDefault = false) {
    cancel();
    body.scrollTop = 0;
    if (current.tooLong) {
      showNote("选中文字过长，请每次选择 " + QingYi.maxChars + " 个字符以内。");
      return;
    }
    if (demo) return showExample(useDefault);
    if (!revision) return close();
    showNote("正在翻译…", false, true);
    source.disabled = target.disabled = useDefault;
    const output = document.createTextNode("");
    result.append(output);
    try {
      const channel = chrome.runtime.connect({ name: "translate" });
      port = channel;
      channel.onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        if (port !== channel) return;
        port = null;
        contextError();
      });
      channel.onMessage.addListener(message => {
        if (channel !== port) return;
        switch (message.type) {
          case "target":
            target.value = message.target;
            result.lang = message.target;
            source.disabled = target.disabled = false;
            break;
          case "text":
            note.hidden = true;
            output.appendData(message.text);
            break;
          case "done":
            output.data = output.data.trim();
            body.setAttribute("aria-busy", "false");
            cancel();
            break;
          case "error":
            showNote(message.message, message.settings);
            cancel();
            break;
        }
      });
      channel.postMessage({ revision, text: current.text, source: source.value, target: useDefault ? "" : target.value });
    } catch {
      cancel();
      contextError();
    }
  }

  function selectionAt(point) {
    let field = document.activeElement;
    if (field === host) return;
    while (field?.shadowRoot?.activeElement) field = field.shadowRoot.activeElement;
    let text, rect, beside = false;
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      if (!["text", "search", "textarea"].includes(field.type) ||
          /password|one-time-code|cc-|username|webauthn/i.test(field.autocomplete)) return;
      const { selectionStart: start, selectionEnd: end } = field;
      if (start == null || start === end) return;
      text = field.value.slice(start, end).trim();
      rect = field.getBoundingClientRect();
      if (point && point.y > rect.top && point.y < rect.bottom) {
        rect = { left: rect.left, right: rect.right, top: point.y - 12, bottom: point.y + 12 };
      }
    } else {
      const selection = document.getSelection();
      if (!selection || !selection.rangeCount || selection.isCollapsed) return;
      text = selection.toString().trim();
      if (!text) return;
      const range = selection.getRangeAt(0);
      const rects = range.getClientRects();
      // Pick the visible line at the end of the gesture, including backward selections.
      const backwards = selection.direction === "backward";
      let best = Infinity;
      for (let i = 0; i < rects.length; i++) {
        const r = rects[backwards ? i : rects.length - 1 - i];
        if (!r.width || !r.height || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
        const distance = point ? Math.abs(point.y - (r.top + r.bottom) / 2) +
          Math.max(r.left - point.x, point.x - r.right, 0) : 0;
        if (distance < best) { rect = r; best = distance; }
        if (!point || best < 1) break;
      }
      // Keep the next line readable when a short selection ends in free space.
      // Probe layout only. Never read the characters following the selection.
      if (rect && rects.length === 1 && rect.right + 47 <= document.documentElement.clientWidth) {
        const y = (rect.top + rect.bottom) / 2;
        const caret = document.caretPositionFromPoint?.(rect.right + 37, y)?.getClientRect?.();
        beside = demo || !!(caret && Math.abs(caret.x - rect.right) < 3 && y >= caret.top && y <= caret.bottom);
      }
    }
    if (!text || !rect) return;
    const x = clamp(point?.x ?? rect.right, rect.left, rect.right);
    const tooLong = text.length > QingYi.maxChars * 2 || Array.from(text).length > QingYi.maxChars;
    return { text: tooLong ? "" : text, tooLong, x, beside, right: rect.right, left: rect.left, top: rect.top, bottom: rect.bottom };
  }
  function inspect(point) {
    if (!window.chrome?.runtime?.id || innerWidth < 55 || innerHeight < 50) return;
    if (demo ? !document.getSelection()?.anchorNode?.parentElement?.closest("#sentences") : !revision) return hideMark();
    const selected = selectionAt(point);
    if (!selected) return hideMark();
    if (!pinned) close();
    mount();
    pending = selected;
    if (!open(mark)) mark.showPopover();
    const { x, top, bottom } = selected;
    if (selected.beside) return position(mark, selected.right + 6, (top + bottom) / 2 - 16);
    const y = bottom + 48 <= innerHeight || top < 48 ? bottom + 6 : top - 38;
    position(mark, x + 6, y);
  }

  // The page gets only an opaque activation ID. Deauthorize before every refresh,
  // including when a page comes back from the browser's back/forward cache.
  async function refresh() {
    const request = ++stateRequest;
    revision = null;
    close();
    try {
      const id = await chrome.runtime.sendMessage({ type: "state" });
      if (request === stateRequest && typeof id === "string") revision = id;
    } catch { /* An unloaded extension stays inactive. */ }
  }
  if (!demo) {
    chrome.runtime.onMessage.addListener(message => {
      if (message.type === "refresh") refresh();
    });
    window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
    window.addEventListener("pagehide", () => { stateRequest++; revision = null; });
    refresh();
  }

  // Selection itself stays in this isolated script. Only the trusted button click opens a port.
  window.addEventListener("pointerdown", e => {
    if (!e.isTrusted) return;
    inside = e.target === host;
    clearTimeout(timer);
    if (inside) return;
    if (!pinned) close();
    else hideMark();
  }, true);
  window.addEventListener("pointerup", e => {
    if ((!demo && !revision) || !e.isTrusted || e.button !== 0 || inside || e.target === host) return;
    clearTimeout(timer);
    const point = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => inspect(point), 28);
  }, true);
  window.addEventListener("keyup", e => {
    if ((!demo && !revision) || !e.isTrusted || e.target === host) return;
    if ((e.shiftKey && /^(Arrow|End|Home|Page)/.test(e.key)) ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a")) {
      clearTimeout(timer);
      timer = setTimeout(() => inspect(), 30);
    }
  }, true);
  window.addEventListener("keydown", e => {
    if (e.key === "Escape") close();
    else if (e.target !== host && !e.shiftKey && !e.ctrlKey && !e.metaKey && e.key !== "Tab") hideMark();
  }, true);
  window.addEventListener("scroll", e => {
    if (e.target === host) return;
    if (pinned) hideMark();
    else if (pending || current) close();
  }, true);
  window.addEventListener("resize", () => { hideMark(); placePanel(); });
  window.addEventListener("pagehide", close);
})();
