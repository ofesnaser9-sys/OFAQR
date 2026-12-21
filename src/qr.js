import qrcode from 'qrcode-generator'
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']
export const RADII = { square: 0, rounded: 2, soft: 2.8 }
export const COLORS = ['#000000', '#3b2f20', '#5a3d1e', '#1f3a2e', '#1c2b4a']
const xml = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export function makeSVG(text, { dot = 'square', corner = 'square', color = '#000000', logo = '', caption = '' } = {}, animate = false) {
  const q = qrcode(0, logo ? 'H' : 'M'); q.addData(text); q.make()
  const n = q.getModuleCount(), size = n + 8, h = size + (caption ? 5 : 0)
  const eye = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
  const L = Math.floor(n * 0.17) | 1, a = (n - L) / 2
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${size} ${h}" width="600" height="${Math.round(600 * h / size)}"><rect x="-4" y="-4" width="${size}" height="${h}" fill="#fff"/><g fill="${color}">`
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!q.isDark(y, x) || eye(x, y)) continue
    const c = animate ? ` class="m" style="animation-delay:${((x * 7 + y * 13) % 23) * 25}ms"` : ''
    s += dot === 'dots' ? `<rect x="${x}" y="${y}" width="1" height="1" rx=".42"${c}/>` : `<rect x="${x}" y="${y}" width="1" height="1" rx="${dot === 'rounded' ? .3 : 0}"${c}/>`
  }
  const r = RADII[corner]
  for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]])
    s += `<rect x="${x}" y="${y}" width="7" height="7" rx="${r}"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="${r * .6}" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${r * .4}"/>`
  if (logo) s += `<rect x="${a - .5}" y="${a - .5}" width="${L + 1}" height="${L + 1}" rx="1" fill="#fff"/><image href="${logo}" x="${a}" y="${a}" width="${L}" height="${L}"/>`
  if (caption) s += `<text x="${n / 2}" y="${n + 6}" text-anchor="middle" font-family="serif" font-style="italic" font-size="${Math.min(3, size * 1.6 / caption.length)}">${xml(caption)}</text>`
  return s + '</g></svg>'
}

const w = s => s.replace(/[\\;,:"]/g, '\\$&')
const num = s => s.replace(/[^\d]/g, '').replace(/^00/, '').replace(/^0(?=1\d{9}$)/, '20')
const url = s => !s ? '' : /^https?:\/\//i.test(s) ? s : 'https://' + s
export const SOCIAL = { Instagram: 'instagram.com/', Facebook: 'facebook.com/', TikTok: 'tiktok.com/@', X: 'x.com/', YouTube: 'youtube.com/@', LinkedIn: 'linkedin.com/in/', Telegram: 't.me/', Snapchat: 'snapchat.com/add/' }
// [field, English, Arabic]
const F = { phone: ['phone', 'Phone with country code (20…)', 'الرقم بكود الدولة (20…)'], msg: ['msg', 'Message', 'الرسالة'] }
export const TYPES = {
  link: ['Link', 'لينك', [['url', 'Link', 'اللينك']], v => url(v.url)],
  whatsapp: ['WhatsApp', 'واتساب', [F.phone, F.msg], v => num(v.phone || '') && `https://wa.me/${num(v.phone)}${v.msg ? '?text=' + encodeURIComponent(v.msg) : ''}`],
  call: ['Call', 'مكالمة', [F.phone], v => v.phone && 'tel:+' + num(v.phone)],
  sms: ['SMS', 'رسالة SMS', [F.phone, F.msg], v => v.phone && `SMSTO:+${num(v.phone)}:${v.msg || ''}`],
  instapay: ['InstaPay link', 'لينك إنستاباي', [['url', 'Paste your InstaPay link', 'الصق لينك إنستاباي']], v => url(v.url)],
  social: ['Social', 'سوشيال', [['net', 'Network', 'المنصة'], ['user', 'Username', 'اسم المستخدم']], v => v.user && 'https://' + SOCIAL[v.net || 'Instagram'] + encodeURIComponent(v.user.replace(/^@/, ''))],
  wifi: ['Wi-Fi', 'واي فاي', [['ssid', 'Network name', 'اسم الشبكة'], ['pass', 'Password (empty if open)', 'الباسورد (فاضي لو مفتوحة)']], v => v.ssid && `WIFI:T:${v.pass ? 'WPA' : 'nopass'};S:${w(v.ssid)};P:${w(v.pass || '')};;`],
  contact: ['Contact card', 'كارت تعارف', [['name', 'Name', 'الاسم'], F.phone, ['mail', 'Email', 'الإيميل'], ['org', 'Company', 'الشركة']], v => v.name && ['BEGIN:VCARD', 'VERSION:3.0', `FN:${w(v.name)}`, `N:${w(v.name)};;;;`, v.phone && `TEL:+${num(v.phone)}`, v.mail && `EMAIL:${v.mail}`, v.org && `ORG:${w(v.org)}`, 'END:VCARD'].filter(Boolean).join('\n')],
  email: ['Email', 'إيميل', [['mail', 'Email', 'الإيميل'], ['sub', 'Subject', 'العنوان'], F.msg], v => v.mail && `mailto:${v.mail}?subject=${encodeURIComponent(v.sub || '')}&body=${encodeURIComponent(v.msg || '')}`],
  location: ['Location', 'موقع', [['place', 'Address or coordinates', 'العنوان أو الإحداثيات']], v => v.place && 'https://maps.google.com/?q=' + encodeURIComponent(v.place)],
  text: ['Text', 'نص', [['text', 'Text', 'النص']], v => v.text || ''],
}
