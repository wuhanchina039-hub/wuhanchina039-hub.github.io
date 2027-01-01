const root = document.documentElement;
let openDialog;
let opener;
let lastCitation;
const citedFrom = new Map();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 740px)');
const large = matchMedia('(min-width: 1440px)');

function getStored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Reader settings remain usable. */ }
}
let chosenSize = Number(getStored('zz-reading-size'));
let chosenFont = getStored('zz-reading-font') === 'serif' ? 'serif' : 'sans';

function applyReadingSettings() {
  const size = chosenSize || (narrow.matches ? 14 : large.matches ? 16 : 15);
  if (chosenSize >= 13 && chosenSize <= 17) root.style.setProperty('--reader-size', `${chosenSize}px`);
  root.dataset.readerFont = chosenFont;
  for (const button of document.querySelectorAll('[data-size],[data-font]')) {
    button.setAttribute('aria-pressed', String(button.dataset.size ? Number(button.dataset.size) === size : button.dataset.font === chosenFont));
  }
}
applyReadingSettings();
for (const query of [narrow, large]) {
  if (query.addEventListener) query.addEventListener('change', applyReadingSettings);
  else query.addListener(applyReadingSettings);
}

function showDialog(id, trigger) {
  if (openDialog?.open) closeDialog(openDialog, false);
  const next = document.getElementById(id);
  opener = trigger;
  openDialog = next;
  if (id === 'share-dialog') {
    document.getElementById('share-backdrop').hidden = false;
    next.setAttribute('open', '');
  } else if (next.showModal) {
    next.showModal();
  } else {
    next.setAttribute('open', '');
  }
  next.querySelector('.dismiss')?.focus({ preventScroll: true });
}

function closeDialog(dialog, restore = true) {
  if (dialog.id === 'share-dialog') {
    dialog.removeAttribute('open');
    document.getElementById('share-backdrop').hidden = true;
  } else if (dialog.close) {
    dialog.close();
  } else {
    dialog.removeAttribute('open');
  }
  if (openDialog === dialog) openDialog = null;
  if (restore) opener?.focus({ preventScroll: true });
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && openDialog?.id === 'share-dialog') {
    closeDialog(openDialog);
  }
});

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
      closeDialog(dialog);
    }
  });
}

function jump(id) {
  const target = document.getElementById(id);
  if (!target) return;
  history.replaceState(null, '', `#${id}`);
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  const highlight = target.closest('p') ?? target;
  highlight.classList.remove('flash-target');
  requestAnimationFrame(() => highlight.classList.add('flash-target'));
}

let shareModule;
function share(trigger) {
  showDialog('share-dialog', trigger);
  const output = document.getElementById('share-image');
  const status = document.getElementById('share-status');
  const hint = document.getElementById('share-hint');
  const download = document.getElementById('save-poster');
  output.hidden = true;
  hint.hidden = true;
  download.hidden = true;
  status.textContent = '正在生成图文卡…';
  const data = JSON.parse(document.getElementById('share-data').textContent);
  const level = trigger.dataset.share;
  const url = level === 'site' ? data.site.url : data.page.url;
  const link = document.getElementById('share-link');
  link.hidden = true;
  link.value = url;
  document.getElementById('copy-link').onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = '链接已复制';
    } catch {
      link.hidden = false;
      link.select();
      status.textContent = document.execCommand?.('copy') ? '链接已复制' : '长按或选中链接复制';
    }
  };
  const inWeChat = /MicroMessenger/iu.test(navigator.userAgent);
  const safeName = (data.page.title || 'ZhaoZhaoLab').replace(/[\\/:*?"<>|\s]+/gu, '-');
  shareModule ??= import('./share.mjs');
  shareModule.then(mod => mod.poster(level, data)).then(imgUrl => {
    if (opener !== trigger || !document.getElementById('share-dialog').open) return;
    output.src = imgUrl;
    download.href = imgUrl;
    download.download = `${safeName}-ZhaoZhaoLab.${inWeChat ? 'jpg' : 'png'}`;
    output.hidden = false;
    hint.hidden = false;
    hint.textContent = inWeChat
      ? '长按上方图文卡图片 → 选择「发送给朋友」转发，或「保存图片」存入相册'
      : '长按上方图片即可直接转发微信好友或保存分享';
    download.hidden = inWeChat;
    status.textContent = '';
  }).catch(() => {
    if (opener === trigger) status.textContent = '图文卡暂时无法生成，仍可复制页面链接。';
  });
}

document.addEventListener('click', event => {
  if (event.target.id === 'share-backdrop') {
    const shareDialog = document.getElementById('share-dialog');
    if (shareDialog?.hasAttribute('open')) closeDialog(shareDialog);
    return;
  }
  const item = event.target.closest('button,a');
  if (!item) return;
  if (item.hasAttribute('data-close')) {
    closeDialog(item.closest('dialog'));
  } else if (item.dataset.open) {
    showDialog(item.dataset.open, item);
  } else if (item.dataset.size || item.dataset.font) {
    if (item.dataset.size) {
      chosenSize = Number(item.dataset.size);
      store('zz-reading-size', chosenSize);
    }
    if (item.dataset.font) {
      chosenFont = item.dataset.font;
      store('zz-reading-font', chosenFont);
    }
    applyReadingSettings();
  } else if (item.dataset.cite) {
    event.preventDefault();
    const source = document.getElementById(item.dataset.cite);
    lastCitation = { id: item.id, source: source.id };
    citedFrom.set(source.id, item.id);
    source.querySelector('[data-return]').setAttribute('href', `#${item.id}`);
    const content = source.cloneNode(true);
    content.querySelectorAll('[data-chrome]').forEach(node => node.remove());
    content.removeAttribute('id');
    document.getElementById('note-preview').replaceChildren(content);
    document.getElementById('note-jump').href = `#${source.id}`;
    showDialog('source-note', item);
  } else if (item.id === 'note-jump' && lastCitation) {
    event.preventDefault();
    closeDialog(item.closest('dialog'), false);
    jump(lastCitation.source);
  } else if (item.dataset.return) {
    event.preventDefault();
    jump(citedFrom.get(item.dataset.return) ?? item.hash.slice(1));
  } else if (item.hash?.startsWith('#review-')) {
    const target = document.getElementById(item.hash.slice(1));
    if (target?.tagName === 'DETAILS') {
      event.preventDefault();
      target.open = true;
      history.replaceState(null, '', item.hash);
      target.scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    }
  } else if (item.dataset.share) {
    share(item);
  } else if (item.hasAttribute('data-reward')) {
    const panel = document.getElementById('reward');
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    item.setAttribute('aria-expanded', String(willOpen));
    if (willOpen && !reduceMotion.matches) {
      panel.animate?.([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 170 });
    }
  }
});

if (location.hash.startsWith('#review-')) {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.tagName === 'DETAILS') target.open = true;
}

const progress = document.querySelector('.read-progress');
const body = document.getElementById('reading-body');
if (progress && body) {
  let queued = false;
  const paint = () => {
    queued = false;
    const rect = body.getBoundingClientRect();
    const range = Math.max(1, rect.height - (innerHeight - 48));
    const distance = Math.max(0, 48 - rect.top);
    progress.style.setProperty('--progress', Math.min(1, distance / range));
  };
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(body);
  schedule();
}
