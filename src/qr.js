import qrcode from 'qrcode-generator'
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']
export const RADII = { square: 0, rounded: 2, soft: 2.8 }
export const COLORS = ['#000000', '#3b2f20', '#1c2b4a', '#4b2e83', '#7a1f2b', '#c2410c']
const xml = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export function makeSVG(text, { dot = 'square', corner = 'square', color = '#000000', bg = '#ffffff', logo = '', caption = '' } = {}, animate = false) {
  const q = qrcode(0, logo ? 'H' : dot === 'bars' ? 'Q' : 'M'); q.addData(text); q.make()
  const n = q.getModuleCount(), size = n + 8, h = size + (caption ? 5 : 0)
  const eye = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
  const L = Math.floor(n * 0.17) | 1, a = (n - L) / 2
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${size} ${h}" width="600" height="${Math.round(600 * h / size)}"><rect x="-4" y="-4" width="${size}" height="${h}" fill="${bg}"/><g fill="${color}">`
  if (dot === 'bars') for (let x = 0; x < n; x++) {
    let y = 0
    while (y < n) {
      if (q.isDark(y, x) && !eye(x, y)) {
        let e = y; while (e < n && q.isDark(e, x) && !eye(x, e)) e++
        s += `<rect x="${x + .1}" y="${y}" width=".8" height="${e - y}" rx=".4"${animate ? ` class="m" style="animation-delay:${(x * 7 % 23) * 25}ms"` : ''}/>`; y = e
      } else y++
    }
  } else for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!q.isDark(y, x) || eye(x, y)) continue
    const c = animate ? ` class="m" style="animation-delay:${((x * 7 + y * 13) % 23) * 25}ms"` : ''
    s += dot === 'dots' ? `<rect x="${x}" y="${y}" width="1" height="1" rx=".42"${c}/>` : `<rect x="${x}" y="${y}" width="1" height="1" rx="${dot === 'rounded' ? .3 : 0}"${c}/>`
  }
  const r = RADII[corner]
  for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]])
    s += `<rect x="${x}" y="${y}" width="7" height="7" rx="${r}"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="${r * .6}" fill="${bg}"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${r * .4}"/>`
  if (logo) s += `<rect x="${a - .5}" y="${a - .5}" width="${L + 1}" height="${L + 1}" rx="1" fill="${bg}"/><image href="${logo}" x="${a}" y="${a}" width="${L}" height="${L}"/>`
  if (caption) s += `<text x="${n / 2}" y="${n + 6}" text-anchor="middle" font-family="serif" font-style="italic" font-size="${Math.min(3, size * 1.6 / caption.length)}">${xml(caption)}</text>`
  return s + '</g></svg>'
}

const w = s => s.replace(/[\\;,:"]/g, '\\$&')
const num = s => s.replace(/[^\d]/g, '').replace(/^00/, '').replace(/^0(?=1\d{9}$)/, '20')
const url = s => !s ? '' : /^https?:\/\//i.test(s) ? s : 'https://' + s
export const SOCIAL = { Instagram: 'instagram.com/', TikTok: 'tiktok.com/@', Facebook: 'facebook.com/', Snapchat: 'snapchat.com/add/', YouTube: 'youtube.com/@', X: 'x.com/', Threads: 'threads.net/@', Telegram: 't.me/', Messenger: 'm.me/', LinkedIn: 'linkedin.com/in/', Pinterest: 'pinterest.com/', Twitch: 'twitch.tv/', Spotify: 'open.spotify.com/user/', Reddit: 'reddit.com/user/', GitHub: 'github.com/', Behance: 'behance.net/' }
export const BRAND = { Instagram: '#d62976', TikTok: '#111111', Facebook: '#1877f2', Snapchat: '#f7c600', YouTube: '#ff0000', X: '#000000', Threads: '#101010', Telegram: '#27a7e7', Messenger: '#0084ff', LinkedIn: '#0a66c2', Pinterest: '#e60023', Twitch: '#9146ff', Spotify: '#1db954', Reddit: '#ff4500', GitHub: '#24292f', Behance: '#1769ff' }
export const ICONS = { link: '🔗', social: '📱', whatsapp: '💬', vodafone: '🔴', instapay: '⚡', etisalat: '🟢', orange: '🟠', bank: '🏦', call: '📞', sms: '✉️', contact: '👤', email: '📧', wifi: '📶', location: '📍', event: '📅', text: '📝' }
const ic = s => s.replace(/[\\;,]/g, '\\$&'), ics = s => s.replace(/[-:]/g, '') + '00'
const WAL = ['phone', 'Wallet number', 'رقم المحفظة'], NAME = ['name', 'Name (optional)', 'الاسم (اختياري)']
const wal = label => v => num(v.phone || '') && [label, v.phone.replace(/\s/g, ''), v.name].filter(Boolean).join('\n')
// [field, English, Arabic]
const F = { phone: ['phone', 'Phone with country code (20…)', 'الرقم بكود الدولة (20…)'], msg: ['msg', 'Message', 'الرسالة'] }
export const TYPES = {
  link: ['Link', 'لينك', [['url', 'Link', 'اللينك']], v => url(v.url)],
  whatsapp: ['WhatsApp', 'واتساب', [F.phone, F.msg], v => num(v.phone || '') && `https://wa.me/${num(v.phone)}${v.msg ? '?text=' + encodeURIComponent(v.msg) : ''}`],
  call: ['Call', 'مكالمة', [F.phone], v => v.phone && 'tel:+' + num(v.phone)],
  sms: ['SMS', 'رسالة SMS', [F.phone, F.msg], v => v.phone && `SMSTO:+${num(v.phone)}:${v.msg || ''}`],
  instapay: ['InstaPay link', 'لينك إنستاباي', [['url', 'Paste your InstaPay link', 'الصق لينك إنستاباي']], v => url(v.url)],
  vodafone: ['Vodafone Cash', 'فودافون كاش', [WAL, NAME], wal('Vodafone Cash')],
  etisalat: ['e& Cash', 'اتصالات كاش', [WAL, NAME], wal('e& Cash')],
  orange: ['Orange Cash', 'أورنج كاش', [WAL, NAME], wal('Orange Cash')],
  bank: ['Bank account', 'حساب بنكي', [['name', 'Account holder', 'اسم صاحب الحساب'], ['bank', 'Bank', 'البنك'], ['iban', 'IBAN or account number', 'IBAN أو رقم الحساب']], v => v.iban && [v.name, v.bank, v.iban].filter(Boolean).join('\n')],
  social: ['Social', 'سوشيال', [['net', 'Network', 'المنصة'], ['user', 'Username', 'اسم المستخدم']], v => v.user && 'https://' + SOCIAL[v.net || 'Instagram'] + encodeURIComponent(v.user.replace(/^@/, ''))],
  wifi: ['Wi-Fi', 'واي فاي', [['ssid', 'Network name', 'اسم الشبكة'], ['pass', 'Password (empty if open)', 'الباسورد (فاضي لو مفتوحة)']], v => v.ssid && `WIFI:T:${v.pass ? 'WPA' : 'nopass'};S:${w(v.ssid)};P:${w(v.pass || '')};;`],
  contact: ['Contact card', 'كارت تعارف', [['name', 'Name', 'الاسم'], F.phone, ['mail', 'Email', 'الإيميل'], ['org', 'Company', 'الشركة']], v => v.name && ['BEGIN:VCARD', 'VERSION:3.0', `FN:${w(v.name)}`, `N:${w(v.name)};;;;`, v.phone && `TEL:+${num(v.phone)}`, v.mail && `EMAIL:${v.mail}`, v.org && `ORG:${w(v.org)}`, 'END:VCARD'].filter(Boolean).join('\n')],
  email: ['Email', 'إيميل', [['mail', 'Email', 'الإيميل'], ['sub', 'Subject', 'العنوان'], F.msg], v => v.mail && `mailto:${v.mail}?subject=${encodeURIComponent(v.sub || '')}&body=${encodeURIComponent(v.msg || '')}`],
  location: ['Location', 'موقع', [['place', 'Address or coordinates', 'العنوان أو الإحداثيات']], v => v.place && 'https://maps.google.com/?q=' + encodeURIComponent(v.place)],
  event: ['Event', 'حدث', [['title', 'Title', 'العنوان'], ['start', 'Starts', 'يبدأ'], ['end', 'Ends', 'ينتهي'], ['place', 'Place', 'المكان']], v => v.title && v.start && ['BEGIN:VEVENT', `SUMMARY:${ic(v.title)}`, `DTSTART:${ics(v.start)}`, v.end && `DTEND:${ics(v.end)}`, v.place && `LOCATION:${ic(v.place)}`, 'END:VEVENT'].filter(Boolean).join('\n')],
  text: ['Text', 'نص', [['text', 'Text', 'النص']], v => v.text || ''],
}
