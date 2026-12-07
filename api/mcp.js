const fs = require('node:fs');
const path = require('node:path');

const assetRoots = [
  path.join(process.cwd(), 'assets'),
  path.join(__dirname, '..', 'assets'),
  path.join(__dirname, 'assets')
];
const assetsRoot = assetRoots.find((candidate) => fs.existsSync(path.join(candidate, 'icons.json')));
if (!assetsRoot) throw new Error('Uicons assets are unavailable.');

const pack = JSON.parse(fs.readFileSync(path.join(assetsRoot, 'icons.json'), 'utf8'));
const aliases = JSON.parse(fs.readFileSync(path.join(assetsRoot, 'ru-aliases.json'), 'utf8'));
const iconsByName = new Map(pack.icons.map((icon) => [icon.name, icon]));
const manualAliases = {
  дом: 'home house', пользователь: 'user profile account', профиль: 'user profile account',
  люди: 'users people team', почта: 'mail envelope email', сообщение: 'message chat comment',
  телефон: 'phone call mobile', поиск: 'search', настройки: 'settings sliders',
  избранное: 'star heart bookmark', корзина: 'shopping-cart trash basket',
  файл: 'file document', папка: 'folder', изображение: 'image picture photo',
  место: 'marker location pin', деньги: 'money dollar coin wallet', скачать: 'download'
};

function json(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function rpcResult(id, result) {
  return { jsonrpc: '2.0', id, result };
}

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

function terms(query) {
  return String(query || '').trim().toLocaleLowerCase('ru').split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((word) => {
    const value = manualAliases[word] ?? aliases[word];
    return value ? value.split(/\s+/).filter(Boolean) : [word];
  });
}

function searchIcons(query, limit) {
  const groups = terms(query);
  if (!groups.length) return [];
  const rows = pack.icons.filter((icon) => {
    const searchable = `${icon.name.replace(/-/g, ' ')} ${icon.category} ${icon.searchTerms.join(' ')}`.toLocaleLowerCase('ru');
    return groups.every((alternatives) => alternatives.some((term) => searchable.includes(term)));
  });
  return rows.slice(0, Math.max(1, Math.min(100, Number(limit) || 24)));
}

function getSvg(name) {
  const normalised = String(name || '').replace(/^fi-rr-/, '').replace(/\.svg$/i, '');
  const icon = iconsByName.get(normalised);
  if (!icon) throw new Error(`Unknown icon: ${name}`);
  return fs.readFileSync(path.join(assetsRoot, 'uicons-regular-rounded', 'svg', path.basename(icon.file)), 'utf8');
}

const tools = [
  { name: 'search_icons', description: 'Search Uicons by English or Russian words.', inputSchema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 100, default: 24 } }, required: ['query'] } },
  { name: 'get_icon_svg', description: 'Return the SVG for an icon by name.', inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] } },
  { name: 'get_pack_info', description: 'Get Uicons pack metadata and attribution.', inputSchema: { type: 'object', properties: {} } }
];

function handle(message) {
  const { id, method, params = {} } = message;
  if (method?.startsWith('notifications/')) return null;
  if (method === 'initialize') return rpcResult(id, { protocolVersion: params.protocolVersion || '2025-03-26', capabilities: { tools: { listChanged: false }, resources: {} }, serverInfo: { name: 'uicons-studio', version: '1.0.2' } });
  if (method === 'ping') return rpcResult(id, {});
  if (method === 'tools/list') return rpcResult(id, { tools });
  if (method === 'resources/list') return rpcResult(id, { resources: [{ uri: 'uicons://pack/info', name: 'Uicons pack information', mimeType: 'application/json' }] });
  if (method === 'resources/templates/list') return rpcResult(id, { resourceTemplates: [{ uriTemplate: 'uicons://icons/{name}', name: 'Uicons SVG icon', mimeType: 'image/svg+xml' }] });
  if (method === 'resources/read') {
    if (params.uri === 'uicons://pack/info') return rpcResult(id, { contents: [{ uri: params.uri, mimeType: 'application/json', text: JSON.stringify(pack.info) }] });
    if (String(params.uri).startsWith('uicons://icons/')) {
      const name = decodeURIComponent(String(params.uri).slice('uicons://icons/'.length));
      return rpcResult(id, { contents: [{ uri: params.uri, mimeType: 'image/svg+xml', text: getSvg(name) }] });
    }
    throw new Error(`Unknown resource: ${params.uri}`);
  }
  if (method === 'tools/call') {
    const args = params.arguments || {};
    if (params.name === 'search_icons') return rpcResult(id, { content: [{ type: 'text', text: JSON.stringify({ count: searchIcons(args.query, args.limit).length, icons: searchIcons(args.query, args.limit) }) }] });
    if (params.name === 'get_icon_svg') return rpcResult(id, { content: [{ type: 'text', text: getSvg(args.name) }] });
    if (params.name === 'get_pack_info') return rpcResult(id, { content: [{ type: 'text', text: JSON.stringify(pack.info) }] });
    throw new Error(`Unknown tool: ${params.name}`);
  }
  throw new Error(`Unsupported MCP method: ${method}`);
}

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, MCP-Protocol-Version');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return json(res, 405, rpcError(null, -32600, 'Use POST for MCP requests.'));
  try {
    const result = handle(req.body || {});
    if (result === null) return res.status(202).end();
    return json(res, 200, result);
  } catch (error) {
    return json(res, 200, rpcError(req.body?.id, -32603, error.message));
  }
};
