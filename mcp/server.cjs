const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const ROOT = __dirname;
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'icons.json'), 'utf8'));
const byName = new Map(data.icons.map((icon) => [icon.name, icon]));
const svgRoot = path.join(ROOT, 'svg');
const aliasCandidates = [path.join(ROOT, 'ru-aliases.json'), path.join(ROOT, '..', 'assets', 'ru-aliases.json')];
const autoAliases = (() => {
  const aliasPath = aliasCandidates.find((candidate) => fs.existsSync(candidate));
  return aliasPath ? JSON.parse(fs.readFileSync(aliasPath, 'utf8')) : {};
})();
const aliases = {
  'дом': 'home house', 'домой': 'home', 'домик': 'home house', 'жилье': 'home house',
  'пользователь': 'user profile account', 'профиль': 'user profile account', 'аккаунт': 'user profile account', 'человек': 'user person', 'люди': 'users people team', 'группа': 'users group team',
  'почта': 'mail envelope email', 'письмо': 'mail envelope email', 'сообщение': 'message chat comment', 'чат': 'chat comment message', 'комментарий': 'comment chat', 'телефон': 'phone call mobile', 'звонок': 'phone call',
  'поиск': 'search', 'найти': 'search', 'лупа': 'search', 'настройки': 'settings sliders', 'параметры': 'settings sliders', 'фильтр': 'filter sliders', 'сортировка': 'sort list',
  'сердце': 'heart', 'избранное': 'star heart bookmark', 'звезда': 'star', 'закладка': 'bookmark', 'меню': 'menu list', 'список': 'list menu',
  'корзина': 'shopping-cart trash basket', 'мусор': 'trash delete', 'удалить': 'trash delete cross', 'плюс': 'add plus', 'добавить': 'add plus user-add', 'минус': 'minus remove', 'редактировать': 'edit pencil pen', 'изменить': 'edit pencil', 'карандаш': 'pencil pen edit',
  'календарь': 'calendar date', 'дата': 'calendar date', 'время': 'clock time timer', 'часы': 'clock time', 'будильник': 'alarm clock', 'скачать': 'download', 'загрузка': 'download upload', 'загрузить': 'download upload', 'выгрузить': 'upload',
  'файл': 'file document', 'папка': 'folder', 'документ': 'document file', 'книга': 'book', 'копия': 'copy duplicate', 'копировать': 'copy duplicate', 'вставить': 'paste', 'изображение': 'image picture photo', 'картинка': 'image picture photo', 'фото': 'photo image picture', 'камера': 'camera photo',
  'глаз': 'eye view visibility', 'показать': 'eye view visibility', 'скрыть': 'eye-crossed eye hidden', 'уведомление': 'bell notification', 'колокольчик': 'bell notification', 'лампочка': 'bulb light', 'свет': 'light bulb sun',
  'место': 'marker location pin', 'адрес': 'address location marker', 'карта': 'map location credit-card card', 'геолокация': 'location marker pin', 'маршрут': 'route map navigation', 'мир': 'world globe', 'земля': 'earth globe world', 'интернет': 'globe world wifi',
  'деньги': 'money dollar coin wallet', 'доллар': 'dollar usd money', 'монета': 'coin coins money', 'оплата': 'payment credit-card wallet', 'кошелек': 'wallet money', 'магазин': 'shop store shopping', 'покупка': 'shopping cart bag', 'сумка': 'bag shopping-bag',
  'поделиться': 'share social-network', 'ссылка': 'link chain', 'обновить': 'refresh update', 'повтор': 'refresh repeat', 'воспроизвести': 'play', 'пауза': 'pause', 'стоп': 'stop square', 'звук': 'volume sound', 'громкость': 'volume sound', 'музыка': 'music', 'наушники': 'headset headphones', 'микрофон': 'microphone mic',
  'помощь': 'help question', 'вопрос': 'question interrogation help', 'информация': 'info information', 'ошибка': 'error warning exclamation', 'предупреждение': 'warning exclamation', 'галочка': 'check checkbox', 'готово': 'check done', 'закрыть': 'close cross times', 'назад': 'arrow-left back angle-left', 'вперед': 'arrow-right forward angle-right', 'стрелка': 'arrow angle',
  'машина': 'car vehicle', 'автомобиль': 'car vehicle', 'самолет': 'plane airplane', 'поезд': 'train', 'велосипед': 'bicycle bike', 'подарок': 'gift present', 'замок': 'lock unlock key', 'ключ': 'key lock', 'щит': 'shield security', 'защита': 'shield security lock', 'wifi': 'wifi wireless', 'батарея': 'battery', 'молния': 'bolt lightning', 'облако': 'cloud', 'принтер': 'printer',
  'строка': 'align text', 'текст': 'text font', 'шрифт': 'font text', 'код': 'code brackets', 'терминал': 'terminal command', 'слои': 'layers', 'компонент': 'component', 'сервер': 'server', 'разработка': 'code developer',
  'пися': 'toilet restroom bath', 'писюн': 'toilet restroom bath', 'писька': 'toilet restroom bath', 'туалет': 'toilet restroom', 'унитаз': 'toilet', 'ванная': 'bath bathroom', 'писать': 'toilet', 'пописать': 'toilet', 'сон': 'sleeping bed night moon', 'учеба': 'school study education student', 'учёба': 'school study education student', 'животные': 'paw pets', 'животное': 'paw pets', 'аэропорт': 'airplane plane departure', 'деревня': 'village house tree',
  'иконка': '', 'иконки': '', 'найди': 'search', 'по': '', 'на': '', 'для': '', 'и': '', 'в': '', 'с': ''
};

const combinedAliases = Object.assign({}, autoAliases, aliases);
const aliasStems = {};
function stemRu(word) {
  return word.toLowerCase().replace(/ё/g, 'е').replace(/(иями|ями|ами|ыми|ими|ого|его|ому|ему|ах|ях|ов|ев|ой|ей|ом|ем|ую|юю|а|я|ы|и|у|ю|е|о|ь)$/u, '');
}
for (const source of [aliases, autoAliases]) {
  for (const [word, value] of Object.entries(source)) {
    const stem = stemRu(word);
    if (stem.length >= 3 && aliasStems[stem] === undefined) aliasStems[stem] = value;
  }
}
function aliasFor(word) {
  if (combinedAliases[word] !== undefined) return combinedAliases[word];
  const stem = stemRu(word);
  return stem.length >= 3 ? aliasStems[stem] : undefined;
}
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function tokenPattern(token) {
  const escaped = escapeRegex(token);
  return token.length <= 3
    ? new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i')
    : new RegExp(`(^|[^a-z0-9])${escaped}`, 'i');
}

function searchIcons(query, limit = 24) {
  const words = String(query || '').trim().toLocaleLowerCase('ru').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const groups = words.map((word) => {
    const expansion = aliasFor(word);
    return expansion === undefined ? [word] : expansion.split(/\s+/).filter(Boolean);
  });
  if (!groups.length) return [];
  const patterns = groups.map((alternatives) => alternatives.map(tokenPattern));
  const rows = data.icons.filter((icon) => {
    const searchable = `${icon.name.replace(/-/g, ' ')} ${icon.category} ${icon.searchTerms.join(' ')}`.toLocaleLowerCase('ru');
    return patterns.every((alternatives) => alternatives.some((pattern) => pattern.test(searchable)));
  });
  return rows.slice(0, Math.max(1, Math.min(100, Number(limit) || 24)));
}

function readSvg(name) {
  const icon = byName.get(String(name || '').replace(/\.svg$/i, '').replace(/^fi-rr-/, ''));
  if (!icon) throw new Error(`Unknown icon: ${name}`);
  return fs.readFileSync(path.join(svgRoot, path.basename(icon.file)), 'utf8');
}

function response(id, result) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, result })}\n`);
}

function handle(message) {
  const { id, method, params = {} } = message;
  if (method === 'notifications/initialized' || method === 'notifications/cancelled' || method?.startsWith('notifications/')) return;
  if (method === 'initialize') return response(id, {
    protocolVersion: params.protocolVersion || '2025-03-26',
    capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
    serverInfo: { name: 'uicons-studio', version: '1.0.0' }
  });
  if (method === 'ping') return response(id, {});
  if (method === 'tools/list') return response(id, { tools: [
    { name: 'search_icons', description: 'Search the local Uicons Regular Rounded icon pack by English or Russian words.', inputSchema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 100, default: 24 } }, required: ['query'] } },
    { name: 'get_icon_svg', description: 'Return SVG for an icon by name, for example home or fi-rr-home.', inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] } },
    { name: 'get_pack_info', description: 'Get metadata and attribution for the local icon pack.', inputSchema: { type: 'object', properties: {} } }
  ] });
  if (method === 'resources/list') return response(id, { resources: [{ uri: 'uicons://pack/info', name: 'Uicons pack information', mimeType: 'application/json' }] });
  if (method === 'resources/templates/list') return response(id, { resourceTemplates: [{ uriTemplate: 'uicons://icons/{name}', name: 'Uicons SVG icon', mimeType: 'image/svg+xml' }] });
  if (method === 'resources/read') {
    if (params.uri === 'uicons://pack/info') return response(id, { contents: [{ uri: params.uri, mimeType: 'application/json', text: JSON.stringify(data.info) }] });
    if (String(params.uri).startsWith('uicons://icons/')) {
      const name = decodeURIComponent(String(params.uri).slice('uicons://icons/'.length));
      return response(id, { contents: [{ uri: params.uri, mimeType: 'image/svg+xml', text: readSvg(name) }] });
    }
    throw new Error('Unknown resource URI');
  }
  if (method === 'tools/call') {
    const args = params.arguments || {};
    if (params.name === 'search_icons') {
      const icons = searchIcons(args.query, args.limit);
      return response(id, { content: [{ type: 'text', text: JSON.stringify({ count: icons.length, icons }) }] });
    }
    if (params.name === 'get_icon_svg') return response(id, { content: [{ type: 'text', text: readSvg(args.name) }] });
    if (params.name === 'get_pack_info') return response(id, { content: [{ type: 'text', text: JSON.stringify(data.info) }] });
    throw new Error(`Unknown tool: ${params.name}`);
  }
  throw new Error(`Unsupported MCP method: ${method}`);
}

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false });
let pending = Promise.resolve();
input.on('line', (line) => {
  if (!line.trim()) return;
  pending = pending.then(() => {
    let message;
    try {
      message = JSON.parse(line);
      handle(message);
    } catch (error) {
      if (message?.id !== undefined) process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: message.id, error: { code: -32603, message: error.message } })}\n`);
    }
  });
});
input.on('close', () => pending.then(() => process.stdout.write('', () => process.exit(0))));
