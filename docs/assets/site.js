'use strict';

const q = (selector, parent = document) => parent.querySelector(selector);
const many = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
const header = q('.mast');
const menu = q('.menu');
const menuItems = many('#nav a');
const toc = many('.toc a');
const onHome = document.body.classList.contains('landing');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '收起导航' : '打开导航');
  header.classList.toggle('expanded', open);
}
menu.addEventListener('click', () => setMenu(!header.classList.contains('expanded')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!header.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('expanded')) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(min-width:761px)').addEventListener('change', () => setMenu(false));

const links = onHome ? menuItems.filter(a => a.hash) : toc;
const anchors = links.map(a => document.getElementById(a.hash.slice(1)));
let frame = null;
function updateNav() {
  frame = null;
  header.classList.toggle('scrolled', scrollY > 12);
  let current = 0;
  const threshold = header.offsetHeight + 68;
  anchors.forEach((anchor, index) => {
    if (anchor.getBoundingClientRect().top <= threshold) current = index;
  });
  if (!onHome && window.innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
    current = anchors.length - 1;
  links.forEach((link, index) => {
    if (current === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleNav() {
  if (frame === null) frame = requestAnimationFrame(updateNav);
}
addEventListener('scroll', scheduleNav, {passive:true});
addEventListener('resize', scheduleNav);
addEventListener('pageshow', scheduleNav);
updateNav();

if (onHome) {
  // Pre-written samples only. The site has no API or storage access.
  const samples = {
    en: ['英语', 'A Summer in the Valley', 'The morning breeze turns a page.', 'Every book opens a little window.', 'Beyond it, a whole new world awaits.'],
    zh: ['中文（简体）', '山谷里的夏天', '清晨的微风翻过一页书。', '每本书都为你打开一扇小窗。', '窗外，有个崭新的世界等着你。'],
    ja: ['日语', '谷あいの夏', '朝のそよ風がページをめくる。', 'どの本も、小さな窓を開いてくれる。', 'その向こうには、新しい世界が待っている。']
  };
  const langs = many('.languages button');
  const lines = many('#lines button');
  const page = q('.page');
  const mark = q('#mark');
  const popup = q('#popup');
  const to = q('#to');
  const translation = q('#translation');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 1, language = 'en', timer;

  function place() {
    const line = lines[selected];
    const box = line.getBoundingClientRect();
    const parent = page.getBoundingClientRect();
    const x = Math.min(page.clientWidth - 38, box.right - parent.left + 9);
    const y = box.bottom - parent.top - 20;
    mark.style.left = x + 'px';
    mark.style.top = y + 'px';
    if (!popup.hidden) popup.style.top = (box.bottom - parent.top + 10) + 'px';
  }
  function dismiss() {
    clearInterval(timer);
    popup.hidden = true;
    mark.hidden = false;
    mark.setAttribute('aria-expanded', 'false');
    place();
  }
  function selectSentence(index) {
    selected = index;
    lines.forEach((line, i) => line.setAttribute('aria-pressed', String(index === i)));
    dismiss();
  }
  function switchSource(lang) {
    language = lang;
    const [,title,...text] = samples[lang];
    q('#story-title').lang = q('#lines').lang = lang;
    q('#story-title').textContent = title;
    lines.forEach((line, i) => line.textContent = text[i]);
    langs.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
    q('#from').textContent = samples[lang][0];
    to.replaceChildren();
    for (const [key, [name]] of Object.entries(samples)) {
      if (key !== lang) to.add(new Option(name, key));
    }
    to.value = lang === 'zh' ? 'en' : 'zh';
    selectSentence(selected);
  }
  function streamExample() {
    clearInterval(timer);
    translation.lang = to.value;
    const text = samples[to.value][selected + 2];
    if (reduced.matches) {
      translation.textContent = text;
      return;
    }
    let cursor = 1;
    translation.setAttribute('aria-busy','true');
    translation.textContent = text.slice(0,cursor);
    timer = setInterval(() => {
      translation.textContent = text.slice(0, ++cursor);
      if (cursor === text.length) {
        clearInterval(timer);
        translation.removeAttribute('aria-busy');
      }
    }, Math.min(50, 620 / text.length));
  }
  function openTranslation() {
    mark.hidden = true;
    mark.setAttribute('aria-expanded','true');
    popup.hidden = false;
    place();
    streamExample();
    q('#dismiss').focus({preventScroll:true});
  }
  function closeTranslation() {
    dismiss();
    mark.focus({preventScroll:true});
  }
  langs.forEach(button => button.addEventListener('click', () => switchSource(button.dataset.lang)));
  lines.forEach((line, i) => {
    line.addEventListener('click', () => {
      if (getSelection()?.anchorNode?.parentElement === line) getSelection().removeAllRanges();
      selectSentence(i);
    });
    line.addEventListener('pointerup', () => selectSentence(i));
    line.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectSentence(i);
        mark.focus({preventScroll:true});
      }
    });
  });
  mark.addEventListener('click',openTranslation);
  q('#dismiss').addEventListener('click',closeTranslation);
  to.addEventListener('change',streamExample);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !popup.hidden) closeTranslation();
  });
  document.addEventListener('pointerdown', e => {
    if (!popup.hidden && !popup.contains(e.target)) dismiss();
  });
  switchSource('en');
  new ResizeObserver(place).observe(page);
  document.fonts.ready.then(place);
  const copy = q('#copy');
  const notice = q('#copied');
  let reset;
  copy.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText('edge://extensions/');
      copy.classList.add('success');
      notice.textContent = '已复制，粘贴到 Edge 地址栏即可';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(q('code',copy));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent = '请手动复制选中的地址';
    }
    reset = setTimeout(() => {
      copy.classList.remove('success');
      notice.textContent = '';
    },4000);
  });
}
