const $ = (selector) => document.querySelector(selector);
const PAGE_SIZE = 40;
const CATEGORY_LABELS = { All: 'Все', Other: 'Другое', Media: 'Медиа', Places: 'Места', Files: 'Файлы', Actions: 'Действия', People: 'Люди', Communication: 'Связь', Commerce: 'Покупки' };
const CATEGORY_ICONS = { All: 'apps', Other: 'info', Media: 'picture', Places: 'marker', Files: 'folder', Actions: 'settings-sliders', People: 'users', Communication: 'comment', Commerce: 'shopping-cart' };
const RU_TO_EN = { дом:'home house', домик:'home house', профиль:'user account profile', пользователь:'user person account', человек:'person user', люди:'users people team', группа:'users group', почта:'mail envelope email', письмо:'mail inbox', сообщение:'message chat comment', чат:'chat message comment', телефон:'phone mobile call', звонок:'phone call', поиск:'search magnifier find', найти:'search', лупа:'search', настройки:'settings sliders gear', параметры:'settings', сердце:'heart', избранное:'star heart bookmark', звезда:'star', закладка:'bookmark', меню:'menu list', список:'list menu', корзина:'shopping cart trash basket', мусор:'trash delete', удалить:'trash delete', добавить:'add plus', плюс:'add plus', минус:'minus remove', редактировать:'edit pencil pen', изменить:'edit', карандаш:'pencil pen', календарь:'calendar date', дата:'calendar date', время:'clock time', часы:'clock', будильник:'alarm clock', скачать:'download', загрузка:'download upload', загрузить:'upload', файл:'file document', папка:'folder directory', документ:'document file', книга:'book', копия:'copy duplicate', копировать:'copy duplicate', вставить:'paste', изображение:'image picture photo', картинка:'image picture', фото:'photo image', камера:'camera photo', глаз:'eye view', показать:'eye view', скрыть:'eye-crossed hidden', уведомление:'bell notification', колокольчик:'bell', свет:'light bulb', лампочка:'bulb light', место:'marker location', адрес:'address location', карта:'map location card', геолокация:'location pin marker', деньги:'money dollar coin', доллар:'dollar money', монета:'coin money', оплата:'payment credit-card wallet', кошелек:'wallet money', магазин:'shop store', покупка:'shopping cart bag', сумка:'bag shopping-bag', поделиться:'share', ссылка:'link chain', обновить:'refresh update', воспроизвести:'play', пауза:'pause', стоп:'stop', звук:'volume sound', музыка:'music audio', наушники:'headset headphones', микрофон:'microphone mic', помощь:'help question', вопрос:'question help', информация:'info information', ошибка:'error warning', предупреждение:'warning exclamation', галочка:'check', готово:'check done', закрыть:'close cross', назад:'back arrow-left', вперед:'forward arrow-right', стрелка:'arrow', машина:'car vehicle', автомобиль:'car', самолет:'plane airplane', поезд:'train', велосипед:'bicycle bike', подарок:'gift present', замок:'lock', ключ:'key', защита:'shield security', wifi:'wifi wireless', батарея:'battery', молния:'bolt lightning', облако:'cloud', принтер:'printer', текст:'text', шрифт:'font', код:'code', слои:'layers', сервер:'server', разработка:'code developer', пися:'toilet restroom bath', писюн:'toilet restroom bath', писька:'toilet restroom bath', туалет:'toilet restroom', унитаз:'toilet', ванная:'bath bathroom', писать:'toilet', пописать:'toilet', сон:'sleeping bed night moon', учеба:'school study education student', учёба:'school study education student', животные:'paw pets', животное:'paw pets', аэропорт:'airplane plane departure', деревня:'village house tree', иконки:'', иконка:'', по:'', на:'', для:'', и:'', в:'', с:'' };
let data;
let activeCategory = 'All';
let activeScope = 'all';
let sortDescending = false;
let page = 0;
let favorites = new Set(JSON.parse(localStorage.getItem('uicons-favorites') || '[]'));
let selectedName = null;
let configText = '';
let toastTimer;
let renderSequence = 0;
let svgCache = new Map();
const number = (n) => new Intl.NumberFormat('ru-RU').format(n);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const iconLabel = (name) => name.replace(/-/g, ' ');

function showToast(message) {
  $('#toastText').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 2100);
}
function expandTokens(query) {
  return query.toLocaleLowerCase('ru').trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((word) => {
    const expanded = aliasFor(word);
    return expanded === undefined ? [word] : expanded.split(/\s+/).filter(Boolean);
  });
}
const RU_STEMS = {};
function stemRu(word) {
  return word.toLowerCase().replace(/ё/g, 'е').replace(/(иями|ями|ами|ыми|ими|ого|его|ому|ему|ах|ях|ов|ев|ой|ей|ом|ем|ую|юю|а|я|ы|и|у|ю|е|о|ь)$/u, '');
}
function aliasFor(word) {
  if (RU_TO_EN[word] !== undefined) return RU_TO_EN[word];
  const stem = stemRu(word);
  if (stem.length >= 3 && RU_STEMS[stem] !== undefined) return RU_STEMS[stem];
  return undefined;
}
function buildAliasStems() {
  for (const [word, value] of Object.entries(RU_TO_EN)) {
    const stem = stemRu(word);
    if (stem.length >= 3 && RU_STEMS[stem] === undefined) RU_STEMS[stem] = value;
  }
}
function getRows() {
  const groups = expandTokens($('#searchInput').value);
  const patterns = groups.map((alternatives) => alternatives.map(tokenPattern));
  return data.icons.filter((icon) => {
    if (activeCategory !== 'All' && icon.category !== activeCategory) return false;
    if (activeScope === 'favorites' && !favorites.has(icon.name)) return false;
    const text = `${icon.name.replace(/-/g, ' ')} ${icon.category} ${CATEGORY_LABELS[icon.category] || ''} ${icon.searchTerms.join(' ')}`.toLocaleLowerCase('ru');
    return patterns.every((alternatives) => alternatives.some((pattern) => pattern.test(text)));
  }).sort((a, b) => a.name.localeCompare(b.name, 'en') * (sortDescending ? -1 : 1));
}
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function tokenPattern(token) {
  const escaped = escapeRegex(token);
  return token.length <= 3
    ? new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i')
    : new RegExp(`(^|[^a-z0-9])${escaped}`, 'i');
}
function colorSvg(markup, color = 'var(--text-primary)') {
  return markup.replace('<svg ', `<svg fill="currentColor" style="color:${color}" `);
}
async function getSvg(name) {
  if (!svgCache.has(name)) svgCache.set(name, window.uicons.svg(name).catch(() => ''));
  return svgCache.get(name);
}
function uiIcon(name) { return `<span class="ui-icon" data-ui-icon="${name}" aria-hidden="true"></span>`; }
async function hydrateUiIcons(root = document) {
  const nodes = [...(root.nodeType === 1 && root.matches('.ui-icon[data-ui-icon]') ? [root] : []), ...root.querySelectorAll('.ui-icon[data-ui-icon]')];
  await Promise.all(nodes.map(async (node) => {
    const markup = await getSvg(node.dataset.uiIcon);
    if (node.isConnected && markup) node.innerHTML = colorSvg(markup);
  }));
}
function categorySvg(name) { return getSvg(CATEGORY_ICONS[name] || 'apps'); }

async function renderCategories() {
  const host = $('#categoryList');
  const categories = data.categories;
  host.innerHTML = categories.map((category) => {
    const count = category === 'All' ? data.icons.length : data.icons.reduce((total, icon) => total + Number(icon.category === category), 0);
    return `<button class="category-button${category === activeCategory ? ' is-active' : ''}" type="button" data-category="${category}" title="${CATEGORY_LABELS[category] || category} · ${number(count)} иконок" aria-pressed="${category === activeCategory}"><span class="category-icon-slot" aria-hidden="true"></span><span>${CATEGORY_LABELS[category] || category}</span></button>`;
  }).join('');
  for (const button of host.querySelectorAll('[data-category]')) {
    const markup = await categorySvg(button.dataset.category);
    if (button.isConnected && markup) button.querySelector('.category-icon-slot').innerHTML = colorSvg(markup, 'currentColor');
  }
}
function renderPagination(total, size) {
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(page + 1, pages);
  const buttons = [];
  buttons.push(`<button type="button" data-page="prev" aria-label="Предыдущая страница" title="Предыдущая страница" ${current <= 1 ? 'disabled' : ''}>${uiIcon('angle-left')}</button>`);
  const start = Math.max(1, Math.min(current - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  for (let n = start; n <= end; n++) buttons.push(`<button type="button" data-page="${n - 1}" ${n === current ? 'aria-current="page"' : ''}>${n}</button>`);
  buttons.push(`<button type="button" data-page="next" aria-label="Следующая страница" title="Следующая страница" ${current >= pages ? 'disabled' : ''}>${uiIcon('angle-right')}</button>`);
  $('#pagination').innerHTML = buttons.join('');
  hydrateUiIcons($('#pagination'));
}
function positionInspectorToggle(animate = true, shift = 0) {
  const button = $('#inspectorToggle');
  const open = $('#inspector').classList.contains('is-open');
  const first = !button.classList.contains('is-positioned');
  if (!animate || first) button.style.transition = 'none';
  const slot = $('.inspector-toggle-slot').getBoundingClientRect();
  if (open) {
    button.style.left = `${window.innerWidth - 48}px`;
  } else {
    button.style.left = `${slot.left + shift}px`;
  }
  button.style.top = `${slot.top}px`;
  button.classList.add('is-positioned');
  if (!animate || first) requestAnimationFrame(() => { button.style.transition = ''; });
}
function syncInspectorControls() {
  const open = $('#inspector').classList.contains('is-open');
  const button = $('#inspectorToggle');
  button.disabled = !selectedName;
  button.classList.toggle('is-open', open);
  button.setAttribute('aria-expanded', String(open));
  const label = open ? 'Свернуть панель' : 'Развернуть панель';
  button.title = label;
  button.setAttribute('aria-label', label);
}
function setInspectorOpen(open) {
  const wasOpen = $('#inspector').classList.contains('is-open');
  const shift = wasOpen && !open ? $('#inspector').offsetWidth : 0;
  $('#inspector').classList.toggle('is-open', open);
  syncInspectorControls();
  positionInspectorToggle(true, shift);
}
let toggleTrackingFrame;
function trackToggleSlot() {
  cancelAnimationFrame(toggleTrackingFrame);
  const started = performance.now();
  const step = () => {
    if (!$('#inspector').classList.contains('is-open')) positionInspectorToggle(false);
    if (performance.now() - started < 420) toggleTrackingFrame = requestAnimationFrame(step);
  };
  step();
}
async function renderDetail(icon) {
  const image = $('#detailIcon');
  const controls = ['#detailCopy', '#detailDownload', '#detailFavorite'];
  if (!icon) {
    selectedName = null;
    setInspectorOpen(false);
    image.replaceChildren();
    $('#detailIconName').textContent = 'Выберите иконку';
    $('#detailCategory').textContent = 'Uicons · Regular Rounded';
    $('#detailSlug').textContent = '—';
    $('#detailCategoryValue').textContent = '—';
    $('#detailSize').textContent = '24 × 24';
    $('#detailTags').replaceChildren();
    controls.forEach((selector) => { $(selector).disabled = true; });
    $('#detailFavorite').setAttribute('aria-pressed', 'false');
    return;
  }
  selectedName = icon.name;
  setInspectorOpen(true);
  const markup = await getSvg(icon.name);
  if (selectedName !== icon.name || !markup) return;
  image.innerHTML = colorSvg(markup, 'var(--accent)');
  $('#detailIconName').textContent = `${iconLabel(icon.name)}.svg`;
  $('#detailCategory').textContent = `${CATEGORY_LABELS[icon.category] || icon.category} · Uicons Regular Rounded`;
  $('#detailSlug').textContent = icon.name;
  $('#detailCategoryValue').textContent = CATEGORY_LABELS[icon.category] || icon.category;
  $('#detailSize').textContent = '24 × 24';
  $('#detailTags').innerHTML = icon.searchTerms.slice(0, 10).map((term) => `<button type="button" class="${/^[a-z0-9-]+$/i.test(term) ? 'english-tag' : ''}" data-keyword="${escapeHtml(term)}">${escapeHtml(term)}</button>`).join('');
  controls.forEach((selector) => { $(selector).disabled = false; });
  const favorite = favorites.has(icon.name);
  $('#detailFavorite').setAttribute('aria-pressed', String(favorite));
}
async function renderGrid(rows) {
  const sequence = ++renderSequence;
  const size = PAGE_SIZE;
  const start = page * size;
  const visible = rows.slice(start, start + size);
  const selectedIcon = visible.find((icon) => icon.name === selectedName) || null;
  await renderDetail(selectedIcon);
  const grid = $('#iconGrid');
  $('#emptyState').hidden = rows.length !== 0;
  grid.hidden = rows.length === 0;
  grid.innerHTML = visible.map((icon) => {
    const selected = icon.name === selectedName;
    const favorite = favorites.has(icon.name);
    return `<article class="icon-card${selected ? ' is-selected' : ''}" data-name="${escapeHtml(icon.name)}" tabindex="0" aria-pressed="${selected}"><div class="card-top"><div class="card-top-left"><button class="icon-favorite${favorite ? ' is-favorite' : ''}" type="button" data-action="favorite" aria-label="${favorite ? 'Убрать из избранного' : 'Добавить в избранное'}" aria-pressed="${favorite}">${uiIcon('star')}</button>${selected ? '<span class="selected-badge">Выбрано</span>' : ''}</div><div class="icon-menu-wrap"><button class="icon-menu-button" type="button" data-action="menu" aria-label="Действия" title="Действия">${uiIcon('menu-dots-vertical')}</button><div class="icon-menu" hidden><button type="button" data-action="copy">${uiIcon('copy')}Копировать SVG</button><button type="button" data-action="download">${uiIcon('download')}Скачать SVG</button><button type="button" data-action="copy-name">${uiIcon('file')}Копировать имя</button></div></div></div><div class="icon-main"><div class="glyph-well" data-glyph="${escapeHtml(icon.name)}"></div><h3 class="icon-name">${escapeHtml(iconLabel(icon.name))}</h3><p class="icon-label">${escapeHtml(CATEGORY_LABELS[icon.category] || icon.category)}</p></div><div class="card-actions"><div class="card-actions-inner"><div class="card-action-row"><button type="button" data-action="download">Скачать</button><button type="button" data-action="copy">Копировать</button></div></div></div></article>`;
  }).join('');
  await Promise.all(visible.map(async (icon) => {
    const markup = await getSvg(icon.name);
    const well = grid.querySelector(`[data-glyph="${CSS.escape(icon.name)}"]`);
    if (sequence === renderSequence && well && markup) well.innerHTML = colorSvg(markup);
  }));
  await hydrateUiIcons(grid);
  const title = activeScope === 'favorites' ? `Избранное · ${CATEGORY_LABELS[activeCategory] || activeCategory}` : (CATEGORY_LABELS[activeCategory] || activeCategory);
  $('#resultsTitle').textContent = title;
  renderPagination(rows.length, size);
  $('#allCount').textContent = number(data.icons.length);
  $('#favoriteCount').textContent = number(favorites.size);
}
function render() {
  const rows = getRows();
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  page = Math.min(page, pageCount - 1);
  document.querySelectorAll('[data-category]').forEach((button) => {
    const active = button.dataset.category === activeCategory;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  $('#scopeTabs').dataset.scope = activeScope;
  document.querySelectorAll('[data-scope]').forEach((button) => button.setAttribute('aria-selected', String(button.dataset.scope === activeScope)));
  $('#clearSearch').hidden = !$('#searchInput').value;
  renderGrid(rows);
}
async function copyIcon(name) {
  const svg = await window.uicons.svg(name);
  await window.uicons.copy(svg);
  showToast(`SVG «${iconLabel(name)}» скопирован`);
}
async function downloadIcon(name) {
  const svg = await window.uicons.svg(name);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = `fi-rr-${name}.svg`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  showToast(`Файл ${name}.svg сохранён`);
}
function toggleFavorite(name) {
  const added = !favorites.has(name);
  if (added) favorites.add(name); else favorites.delete(name);
  localStorage.setItem('uicons-favorites', JSON.stringify([...favorites]));
  showToast(added ? 'Добавлено в избранное' : 'Удалено из избранного');
  render();
}
function setTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('uicons-theme', next);
  $('#themeButton').innerHTML = themeIcon(next);
  hydrateUiIcons($('#themeButton'));
}
function themeIcon(theme) {
  return uiIcon(theme === 'dark' ? 'sun' : 'moon');
}
async function initialize() {
  data = await window.uicons.initialData();
  for (const [key, value] of Object.entries(data.aliases || {})) {
    if (!(key in RU_TO_EN)) RU_TO_EN[key] = value;
  }
  buildAliasStems();
  $('#allCount').textContent = number(data.info.count);
  await renderCategories();
  configText = JSON.stringify(await window.uicons.mcpConfig(), null, 2);
  $('#mcpConfig').textContent = configText;
  render();
  await hydrateUiIcons(document);
  requestAnimationFrame(() => positionInspectorToggle(false));
}
$('#searchInput').addEventListener('input', () => { page = 0; render(); });
$('#searchInput').addEventListener('focus', trackToggleSlot);
$('#searchInput').addEventListener('blur', trackToggleSlot);
window.addEventListener('resize', () => positionInspectorToggle(false));
$('#clearSearch').addEventListener('click', () => { $('#searchInput').value = ''; page = 0; render(); $('#searchInput').focus(); });
$('#scopeTabs').addEventListener('click', (event) => {
  const button = event.target.closest('[data-scope]'); if (!button) return;
  activeScope = button.dataset.scope; page = 0; render();
});
$('#categoryList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]'); if (!button) return;
  activeCategory = button.dataset.category; page = 0; render();
});
$('#sortButton').addEventListener('click', () => {
  sortDescending = !sortDescending;
  $('#sortButton').setAttribute('aria-pressed', String(sortDescending));
  $('#sortLabel').textContent = sortDescending ? 'Z → A' : 'A → Z';
  $('#sortIcon').dataset.uiIcon = sortDescending ? 'sort-alpha-up' : 'sort-alpha-down';
  $('#sortIcon').replaceChildren();
  hydrateUiIcons($('#sortIcon'));
  render();
});
$('#pagination').addEventListener('click', (event) => {
  const button = event.target.closest('[data-page]'); if (!button || button.disabled) return;
  const pages = Math.max(1, Math.ceil(getRows().length / PAGE_SIZE));
  if (button.dataset.page === 'prev') page = Math.max(0, page - 1);
  else if (button.dataset.page === 'next') page = Math.min(pages - 1, page + 1);
  else page = Number(button.dataset.page);
  render(); $('#iconScroll').scrollTop = 0;
});
$('#iconGrid').addEventListener('click', async (event) => {
  const card = event.target.closest('.icon-card'); if (!card) return;
  const name = card.dataset.name;
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'menu') {
    const menu = event.target.closest('.icon-menu-wrap').querySelector('.icon-menu');
    const open = menu.hidden; document.querySelectorAll('.icon-menu').forEach((item) => { item.hidden = true; }); menu.hidden = !open; return;
  }
  if (action === 'favorite') { toggleFavorite(name); return; }
  if (action === 'copy') { await copyIcon(name); return; }
  if (action === 'download') { await downloadIcon(name); return; }
  if (action === 'copy-name') { await window.uicons.copy(name); showToast(`Имя «${name}» скопировано`); return; }
  if (event.target.closest('[data-keyword]')) { $('#searchInput').value = event.target.closest('[data-keyword]').dataset.keyword; page = 0; render(); return; }
  selectedName = name; render();
});
$('#iconGrid').addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.icon-card')) { event.preventDefault(); selectedName = event.target.dataset.name; render(); }
});
$('#detailCopy').addEventListener('click', () => selectedName && copyIcon(selectedName));
$('#inspectorToggle').addEventListener('click', () => {
  if (!selectedName) return;
  setInspectorOpen(!$('#inspector').classList.contains('is-open'));
});
$('#detailDownload').addEventListener('click', () => selectedName && downloadIcon(selectedName));
$('#detailFavorite').addEventListener('click', () => selectedName && toggleFavorite(selectedName));
$('#detailTags').addEventListener('click', (event) => {
  const tag = event.target.closest('[data-keyword]'); if (!tag) return;
  $('#searchInput').value = tag.dataset.keyword; activeScope = 'all'; page = 0; render();
});
$('#resetFilters').addEventListener('click', () => { $('#searchInput').value = ''; activeCategory = 'All'; activeScope = 'all'; page = 0; render(); });
$('#themeButton').addEventListener('click', setTheme);
$('#railMcpButton').addEventListener('click', () => $('#mcpDialog').showModal());
$('#copyMcpConfig').addEventListener('click', async () => { await window.uicons.copy(configText); showToast('Конфигурация MCP скопирована'); });
$('#windowChrome').addEventListener('click', (event) => {
  const button = event.target.closest('[data-window-action]');
  if (button) window.uicons.windowControl(button.dataset.windowAction);
});
$('#windowChrome').addEventListener('dblclick', (event) => { if (!event.target.closest('button')) window.uicons.windowControl('toggle-maximize'); });
window.uicons.onWindowState(({ maximized }) => {
  const button = document.querySelector('[data-window-action="toggle-maximize"]');
  if (button) { button.innerHTML = uiIcon(maximized ? 'window-restore' : 'window-maximize'); button.setAttribute('aria-label', maximized ? 'Восстановить' : 'Развернуть'); hydrateUiIcons(button); }
});
document.addEventListener('click', (event) => { if (!event.target.closest('.icon-menu-wrap')) document.querySelectorAll('.icon-menu').forEach((menu) => { menu.hidden = true; }); });
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#searchInput').focus(); }
  if (event.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) { event.preventDefault(); $('#searchInput').focus(); }
  if (event.key === 'Escape' && $('#mcpDialog').open) $('#mcpDialog').close();
});
document.documentElement.dataset.theme = localStorage.getItem('uicons-theme') || 'dark';
$('#themeButton').innerHTML = themeIcon(document.documentElement.dataset.theme);
initialize().catch((error) => { console.error(error); showToast('Не удалось загрузить каталог'); });
