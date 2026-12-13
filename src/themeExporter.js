// Pure-JS PNG + uncompressed ZIP generator for exporting a matching static Brave/Chromium Theme (.zip)

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}

function canvasToPngBytes(canvas) {
  const dataUrl = canvas.toDataURL('image/png');
  const b64 = dataUrl.split(',')[1];
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function buildPixelTextureCanvas(w, h, topHex, botHex, accentHex, accent2Hex, mode) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const top = hexToRgb(topHex);
  const bot = hexToRgb(botHex);
  const acc = hexToRgb(accentHex);
  const acc2 = hexToRgb(accent2Hex);

  for (let y = 0; y < h; y++) {
    const col = mixRgb(top, bot, y / Math.max(1, h - 1));
    ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
    ctx.fillRect(0, y, w, 1);
  }

  // Add subtle pixel-art accents so tabs, frame & toolbar carry the theme's pixel signature
  if (mode === 'frame' || mode === 'tab') {
    for (let x = 6; x < w; x += 22) {
      const y = (x * 7) % Math.max(8, h - 8);
      ctx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.35)`;
      ctx.fillRect(x, y, 2, 2);
      if (x % 44 === 6) {
        ctx.fillStyle = `rgba(${acc2[0]},${acc2[1]},${acc2[2]},0.45)`;
        ctx.fillRect(x + 8, (y + 5) % Math.max(8, h - 6), 2, 2);
      }
    }
    ctx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.55)`;
    ctx.fillRect(0, h - 2, w, 2);
  } else {
    ctx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.75)`;
    ctx.fillRect(0, 0, w, 2);
    ctx.fillStyle = `rgba(${acc2[0]},${acc2[1]},${acc2[2]},0.4)`;
    ctx.fillRect(0, h - 1, w, 1);
  }

  return canvasToPngBytes(c);
}

export function buildZip(files) {
  const enc = new TextEncoder();
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const data = file.data instanceof Uint8Array ? file.data : enc.encode(file.data);
    const crc = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true); // store (uncompressed)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    localChunks.push(local, data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    centralChunks.push(central);
    offset += local.length + data.length;
  }

  let centralSize = 0;
  for (const c of centralChunks) centralSize += c.length;

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localChunks, ...centralChunks, end], { type: 'application/zip' });
}

export function exportBraveBrowserThemeZip(theme) {
  const { palette } = theme;
  const frameRgb = hexToRgb(palette.sky[0]);
  const frameInactive = hexToRgb(palette.ground[2]);
  const toolbarRgb = hexToRgb(palette.sky[1]);
  const bgTabRgb = hexToRgb(palette.ground[1]);
  const textRgb = hexToRgb(palette.uiText);
  const mutedRgb = hexToRgb(palette.uiMuted);
  const accentRgb = hexToRgb(palette.accent);
  const omniBg = hexToRgb(palette.ground[2]);

  const themeManifest = {
    manifest_version: 3,
    version: '1.0.0',
    name: `Brave Pixel Theme — ${theme.name}`,
    description: `Matching static Brave window frame, toolbar & tab theme for ${theme.name}.`,
    theme: {
      images: {
        theme_frame: 'images/frame.png',
        theme_toolbar: 'images/toolbar.png',
        theme_tab_background: 'images/tab_bg.png'
      },
      colors: {
        frame: frameRgb,
        frame_inactive: frameInactive,
        toolbar: toolbarRgb,
        tab_text: textRgb,
        tab_background_text: mutedRgb,
        background_tab: bgTabRgb,
        bookmark_text: textRgb,
        toolbar_button_icon: accentRgb,
        omnibox_background: omniBg,
        omnibox_text: textRgb,
        ntp_background: frameRgb,
        ntp_text: textRgb
      }
    }
  };

  const framePng = buildPixelTextureCanvas(256, 64, palette.sky[0], palette.sky[1], palette.accent, palette.accent2, 'frame');
  const tabPng = buildPixelTextureCanvas(256, 48, palette.ground[1], palette.sky[0], palette.accent2, palette.accent, 'tab');
  const toolbarPng = buildPixelTextureCanvas(256, 64, palette.sky[1], palette.ground[2], palette.accent, palette.accent2, 'toolbar');

  const blob = buildZip([
    { name: 'manifest.json', data: JSON.stringify(themeManifest, null, 2) },
    { name: 'images/frame.png', data: framePng },
    { name: 'images/tab_bg.png', data: tabPng },
    { name: 'images/toolbar.png', data: toolbarPng }
  ]);

  const slug = theme.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `brave-theme-${slug}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
