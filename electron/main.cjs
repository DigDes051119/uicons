const { app, BrowserWindow, ipcMain, clipboard, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const MCP_MODE = process.argv.includes('--mcp-stdio');
const APP_ROOT = app.getAppPath();
const INDEX_PATH = path.join(APP_ROOT, 'assets', 'icons.json');
const ALIASES_PATH = path.join(APP_ROOT, 'assets', 'ru-aliases.json');
const SVG_ROOT = path.join(APP_ROOT, 'assets', 'uicons-regular-rounded', 'svg');
let iconData;
let byName;
let generatedAliases = {};

async function loadIndex() {
  if (!iconData) {
    iconData = JSON.parse(await fs.readFile(INDEX_PATH, 'utf8'));
    byName = new Map(iconData.icons.map((icon) => [icon.name, icon]));
    generatedAliases = JSON.parse(await fs.readFile(ALIASES_PATH, 'utf8'));
  }
  return iconData;
}

async function readSvg(name) {
  const record = byName?.get(name);
  if (!record) throw new Error(`Unknown icon: ${name}`);
  const safeFile = path.basename(record.file);
  return fs.readFile(path.join(SVG_ROOT, safeFile), 'utf8');
}

function getConfig() {
  const portableFile = process.env.PORTABLE_EXECUTABLE_FILE;
  const candidates = [];
  if (portableFile) candidates.push(path.join(path.dirname(portableFile), 'mcp'));
  if (app.isPackaged) candidates.push(path.join(process.resourcesPath, 'mcp'));
  candidates.push(path.join(APP_ROOT, 'outputs', 'mcp'), path.join(APP_ROOT, 'mcp'));
  const mcpRoot = candidates.find((directory) => existsSync(path.join(directory, 'server.cjs'))) || candidates[candidates.length - 1];
  return {
    mcpServers: {
      uicons: {
        command: path.join(mcpRoot, 'node.exe'),
        args: [path.join(mcpRoot, 'server.cjs')]
      }
    }
  };
}

let aliasLookup;
function stemRu(word) {
  return word.toLowerCase().replace(/ё/g, 'е').replace(/(иями|ями|ами|ыми|ими|ого|его|ому|ему|ах|ях|ов|ев|ой|ей|ом|ем|ую|юю|а|я|ы|и|у|ю|е|о|ь)$/u, '');
}
function tokenPattern(token) {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return token.length <= 3
    ? new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i')
    : new RegExp(`(^|[^a-z0-9])${escaped}`, 'i');
}
function createAliasLookup(manual, generated) {
  const combined = Object.assign({}, generated, manual);
  const stems = {};
  for (const source of [manual, generated]) {
    for (const [word, value] of Object.entries(source)) {
      const stem = stemRu(word);
      if (stem.length >= 3 && stems[stem] === undefined) stems[stem] = value;
    }
  }
  return (word) => {
    if (combined[word] !== undefined) return combined[word];
    const stem = stemRu(word);
    return stem.length >= 3 ? stems[stem] : undefined;
  };
}

function searchIcons(query, limit = 24) {
  const q = String(query || '').trim().toLocaleLowerCase('ru');
  if (!q) return [];
  const aliases = {
    'дом': 'home house', 'домой': 'home', 'домик': 'home house', 'жилье': 'home house',
    'пользователь': 'user profile account', 'профиль': 'user profile account', 'аккаунт': 'user profile account', 'человек': 'user person', 'люди': 'users people team', 'группа': 'users group team',
    'почта': 'mail envelope email', 'письмо': 'mail envelope email', 'сообщение': 'message chat comment', 'чат': 'chat comment message', 'комментарий': 'comment chat', 'телефон': 'phone call mobile', 'звонок': 'phone call',
    'поиск': 'search', 'найти': 'search', 'лупа': 'search', 'настройки': 'settings sliders', 'параметры': 'settings sliders', 'фильтр': 'filter sliders', 'сортировка': 'sort list',
    'сердце': 'heart', 'избранное': 'star heart bookmark', 'звезда': 'star', 'закладка': 'bookmark', 'меню': 'menu list', 'список': 'list menu', 'точки': 'dots ellipsis',
    'корзина': 'shopping-cart trash basket', 'мусор': 'trash delete', 'удалить': 'trash delete cross', 'плюс': 'add plus', 'добавить': 'add plus user-add', 'минус': 'minus remove', 'редактировать': 'edit pencil pen', 'изменить': 'edit pencil', 'карандаш': 'pencil pen edit',
    'календарь': 'calendar date', 'дата': 'calendar date', 'время': 'clock time timer', 'часы': 'clock time', 'будильник': 'alarm clock', 'скачать': 'download', 'загрузка': 'download upload', 'загрузить': 'download upload', 'выгрузить': 'upload',
    'файл': 'file document', 'папка': 'folder', 'документ': 'document file', 'книга': 'book', 'копия': 'copy duplicate', 'копировать': 'copy duplicate', 'вставить': 'paste', 'изображение': 'image picture photo', 'картинка': 'image picture photo', 'фото': 'photo image picture', 'камера': 'camera photo',
    'глаз': 'eye view visibility', 'показать': 'eye view visibility', 'скрыть': 'eye-crossed eye hidden', 'уведомление': 'bell notification', 'колокольчик': 'bell notification', 'лампочка': 'bulb light', 'свет': 'light bulb sun',
    'место': 'marker location pin', 'адрес': 'address location marker', 'карта': 'map location', 'геолокация': 'location marker pin', 'маршрут': 'route map navigation', 'мир': 'world globe', 'земля': 'earth globe world', 'интернет': 'globe world wifi',
    'деньги': 'money dollar coin wallet', 'доллар': 'dollar usd money', 'монета': 'coin coins money', 'оплата': 'payment credit-card wallet', 'карта': 'card credit-card map', 'кошелек': 'wallet money', 'магазин': 'shop store shopping', 'покупка': 'shopping cart bag', 'сумка': 'bag shopping-bag',
    'поделиться': 'share social-network', 'ссылка': 'link chain', 'обновить': 'refresh update', 'повтор': 'refresh repeat', 'воспроизвести': 'play', 'пауза': 'pause', 'стоп': 'stop square', 'звук': 'volume sound', 'громкость': 'volume sound', 'музыка': 'music', 'наушники': 'headset headphones', 'микрофон': 'microphone mic',
    'помощь': 'help question', 'вопрос': 'question interrogation help', 'информация': 'info information', 'ошибка': 'error warning exclamation', 'предупреждение': 'warning exclamation', 'галочка': 'check checkbox', 'готово': 'check done', 'закрыть': 'close cross times', 'назад': 'arrow-left back angle-left', 'вперед': 'arrow-right forward angle-right', 'стрелка': 'arrow angle',
    'машина': 'car vehicle', 'автомобиль': 'car vehicle', 'самолет': 'plane airplane', 'поезд': 'train', 'велосипед': 'bicycle bike', 'подарок': 'gift present', 'замок': 'lock unlock key', 'ключ': 'key lock', 'щит': 'shield security', 'защита': 'shield security lock', 'wifi': 'wifi wireless', 'батарея': 'battery', 'молния': 'bolt lightning', 'облако': 'cloud', 'принтер': 'printer',
    'строка': 'align text', 'текст': 'text font', 'шрифт': 'font text', 'код': 'code brackets', 'терминал': 'terminal command', 'слои': 'layers', 'компонент': 'component', 'сервер': 'server', 'разработка': 'code developer',
    'пися': 'toilet restroom bath', 'писюн': 'toilet restroom bath', 'писька': 'toilet restroom bath', 'туалет': 'toilet restroom', 'унитаз': 'toilet', 'ванная': 'bath bathroom', 'писать': 'toilet', 'пописать': 'toilet', 'сон': 'sleeping bed night moon', 'учеба': 'school study education student', 'учёба': 'school study education student', 'животные': 'paw pets', 'животное': 'paw pets', 'аэропорт': 'airplane plane departure', 'деревня': 'village house tree',
    'иконка': '', 'иконки': '', 'найди': 'search', 'по': '', 'на': '', 'для': '', 'и': '', 'в': '', 'с': ''
  };
  if (!aliasLookup) aliasLookup = createAliasLookup(aliases, generatedAliases);
  const words = q.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const groups = words.map((word) => {
    const value = aliasLookup(word);
    return value === undefined ? [word] : value.split(/\s+/).filter(Boolean);
  });
  if (!groups.length) return [];
  const patterns = groups.map((alternatives) => alternatives.map(tokenPattern));
  const rows = iconData.icons.filter((icon) => {
    const haystack = `${icon.name.replace(/-/g, ' ')} ${icon.category} ${icon.searchTerms.join(' ')}`.toLocaleLowerCase('ru');
    return patterns.every((alternatives) => alternatives.some((pattern) => pattern.test(haystack)));
  });
  return rows.slice(0, Math.max(1, Math.min(100, Number(limit) || 24)));
}

async function handleMcp(message) {
  const { id, method, params = {} } = message;
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') return null;
  if (method === 'initialize') {
    return {
      protocolVersion: params.protocolVersion || '2025-03-26',
      capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
      serverInfo: { name: 'uicons-studio', version: app.getVersion() }
    };
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') {
    return {
      tools: [
        {
          name: 'search_icons',
          description: 'Search the local Uicons Regular Rounded icon pack by English or Russian words.',
          inputSchema: {
            type: 'object',
            properties: {
              query: { type: 'string', description: 'Icon name or concept in English or Russian.' },
              limit: { type: 'integer', minimum: 1, maximum: 100, default: 24 }
            },
            required: ['query']
          }
        },
        {
          name: 'get_icon_svg',
          description: 'Return the SVG source for one icon by its English file name, for example fi-rr-home or home.',
          inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }
        },
        {
          name: 'get_pack_info',
          description: 'Get the local pack style, icon count, formats, and attribution.',
          inputSchema: { type: 'object', properties: {} }
        }
      ]
    };
  }
  if (method === 'resources/list') {
    return {
      resources: [{
        uri: 'uicons://pack/info',
        name: 'Uicons pack information',
        mimeType: 'application/json',
        description: 'Metadata for the bundled Regular Rounded icon pack.'
      }]
    };
  }
  if (method === 'resources/templates/list') {
    return {
      resourceTemplates: [{
        uriTemplate: 'uicons://icons/{name}',
        name: 'Uicons SVG icon',
        mimeType: 'image/svg+xml',
        description: 'An icon SVG addressed by its file name.'
      }]
    };
  }
  if (method === 'resources/read') {
    const uri = String(params.uri || '');
    if (uri === 'uicons://pack/info') {
      return { contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(iconData.info) }] };
    }
    if (uri.startsWith('uicons://icons/')) {
      const name = path.basename(decodeURIComponent(uri.slice('uicons://icons/'.length))).replace(/\.svg$/i, '').replace(/^fi-rr-/, '');
      const icon = byName.get(name);
      if (!icon) throw new Error(`Unknown icon: ${name}`);
      return { contents: [{ uri, mimeType: 'image/svg+xml', text: await readSvg(name) }] };
    }
    throw new Error('Unknown resource URI');
  }
  if (method === 'tools/call') {
    const { name, arguments: args = {} } = params;
    if (name === 'search_icons') {
      const icons = searchIcons(args.query, args.limit);
      return { content: [{ type: 'text', text: JSON.stringify({ count: icons.length, icons }) }] };
    }
    if (name === 'get_icon_svg') {
      const iconName = String(args.name || '').replace(/\.svg$/i, '').replace(/^fi-rr-/, '');
      return { content: [{ type: 'text', text: await readSvg(iconName) }] };
    }
    if (name === 'get_pack_info') {
      return { content: [{ type: 'text', text: JSON.stringify(iconData.info) }] };
    }
    throw new Error(`Unknown tool: ${name}`);
  }
  if (method?.startsWith('notifications/')) return null;
  throw new Error(`Unsupported MCP method: ${method}`);
}

async function runMcp() {
  await loadIndex();
  const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false });
  let pending = Promise.resolve();
  input.on('line', (line) => {
    if (!line.trim()) return;
    pending = pending.then(async () => {
      let message;
      try {
        message = JSON.parse(line);
        const result = await handleMcp(message);
        if (message.id !== undefined && result !== null) {
          process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: message.id, result })}\n`);
        }
      } catch (error) {
        if (message?.id !== undefined) {
          process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: message.id, error: { code: -32603, message: error.message } })}\n`);
        }
      }
    });
  });
  input.on('close', async () => {
    await pending;
    app.quit();
  });
}

function setupAutoUpdates(window) {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('error', (error) => console.error('[auto-update]', error));
  autoUpdater.on('update-downloaded', async (info) => {
    if (!window || window.isDestroyed()) return;
    const { response } = await dialog.showMessageBox(window, {
      type: 'info',
      buttons: ['Перезапустить', 'Позже'],
      defaultId: 0,
      cancelId: 1,
      title: 'Обновление Uicons Studio',
      message: `Версия ${info.version} скачана`,
      detail: 'Перезапустить приложение, чтобы применить обновление?'
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });
  const check = () => autoUpdater.checkForUpdatesAndNotify().catch((error) => console.error('[auto-update]', error.message));
  check();
  setInterval(check, 6 * 60 * 60 * 1000);
}

async function runApp() {
  await loadIndex();
  ipcMain.handle('uicons:initial-data', () => ({ info: iconData.info, categories: iconData.categories, icons: iconData.icons, aliases: generatedAliases }));
  ipcMain.handle('uicons:svg', async (_event, name) => readSvg(name));
  ipcMain.handle('uicons:copy', (_event, value) => clipboard.writeText(String(value || '')));
  ipcMain.handle('uicons:mcp-config', () => getConfig());
  ipcMain.on('uicons:window-control', (event, action) => {
    const target = BrowserWindow.fromWebContents(event.sender);
    if (!target) return;
    if (action === 'minimize') target.minimize();
    if (action === 'toggle-maximize') target.isMaximized() ? target.unmaximize() : target.maximize();
    if (action === 'close') target.close();
  });
  const window = new BrowserWindow({
    width: 1420,
    height: 920,
    minWidth: 900,
    minHeight: 640,
    frame: false,
    backgroundColor: '#0A0A0A',
    title: 'Uicons Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  window.removeMenu();
  const sendWindowState = () => window.webContents.send('uicons:window-state', { maximized: window.isMaximized() });
  window.on('maximize', sendWindowState);
  window.on('unmaximize', sendWindowState);
  window.webContents.on('did-finish-load', sendWindowState);
  await window.loadFile(path.join(APP_ROOT, 'src', 'index.html'));
  setupAutoUpdates(window);
}

app.whenReady().then(() => MCP_MODE ? runMcp() : runApp());
app.on('window-all-closed', () => { if (!MCP_MODE) app.quit(); });
