(() => {
  if (window.uicons) return;

  const assetUrl = (path) => new URL(`/assets/${path}`, window.location.origin).toString();
  const iconBase = 'uicons-regular-rounded/svg';
  const copy = async (value) => {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(String(value));
    const field = document.createElement('textarea');
    field.value = String(value);
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    document.execCommand('copy');
    field.remove();
  };

  window.uicons = {
    initialData: async () => (await fetch(assetUrl('icons.json'))).json(),
    svg: async (name) => {
      const safeName = String(name).replace(/^fi-rr-/, '').replace(/\.svg$/i, '');
      const response = await fetch(assetUrl(`${iconBase}/fi-rr-${safeName}.svg`));
      if (!response.ok) throw new Error(`Unknown icon: ${name}`);
      return response.text();
    },
    copy,
    mcpConfig: async () => ({
      mcpServers: {
        uicons: {
          url: new URL('/api/mcp', window.location.origin).toString()
        }
      }
    }),
    windowControl: () => {},
    onWindowState: () => () => {}
  };

  document.documentElement.dataset.platform = 'web';
})();
