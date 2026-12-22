import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { makeSVG, TYPES, SOCIAL, RADII, COLORS, ICONS, BRAND } from './qr'
import './index.css'
import { db } from './db'
import { Account, Go } from './account'
import { Auth } from './auth'

const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
const toCanvas = svg => new Promise((ok, no) => {
  const i = new Image(), u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); URL.revokeObjectURL(u); ok(c) }
  i.onerror = no; i.src = u
})
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
const Sec = ({ title, children }) => <section className="panel mb-5"><h2>{title}</h2>{children}</section>
const Chips = ({ list, value, set }) => <div className="flex flex-wrap gap-2 mb-4">{list.map(([k, n]) => <button key={k} type="button" aria-pressed={value === k} className="chip" onClick={() => set(k)}>{n}</button>)}</div>
const MONEY = ['instapay', 'vodafone', 'etisalat', 'orange', 'bank']

function Create({ ar, user }) {
  const L = (en, a) => ar ? a : en
  const [type, setType] = useState('link'), [v, setV] = useState({}), [o, setO] = useState({ dot: 'bars', corner: 'rounded', color: COLORS[1], bg: '#ffffff', logo: '', caption: '' })
  const [err, setErr] = useState(''), [dyn, setDyn] = useState(false), [short, setShort] = useState(null), [note, setNote] = useState(''), [copied, setCopied] = useState(false)
  const set = (k, x) => setO(p => ({ ...p, [k]: x }))
  const raw = TYPES[type][3](v), first = (user.user_metadata?.full_name || '').split(' ')[0]
  const can = /^https?:\/\//i.test(raw || '') && !['localhost', '127.0.0.1'].includes(location.hostname)
  const data = short && short.raw === raw ? short.url : raw
  const keep = async () => {
    const dynamic = dyn && can
    const { data: row, error } = await db.from('codes').insert({ name: o.caption || TYPES[type][ar ? 1 : 0], data: raw, style: { ...o, logo: '' }, dynamic }).select().single()
    if (error) return setNote(error.message)
    if (dynamic) setShort({ raw, url: `${location.origin}/r/${row.id}` })
    setNote(L('Saved. Find it in My codes.', 'اتحفظ. هتلاقيه في أكوادي.'))
  }
  let svg = '', live = '', long = false
  if (data) try { svg = makeSVG(data, o); live = makeSVG(data, o, true) } catch { long = true }
  const logo = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => set('logo', r.result); r.readAsDataURL(f) }
  const copy = async () => { try { await navigator.clipboard.writeText(data); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { } }
  const download = async kind => {
    setErr('')
    try {
      if (kind === 'svg') return save(new Blob([svg], { type: 'image/svg+xml' }), 'ofaqr.svg')
      const c = await toCanvas(svg)
      if (kind === 'png') return c.toBlob(b => save(b, 'ofaqr.png'))
      const { jsPDF } = await import('jspdf'), pdf = new jsPDF()
      pdf.addImage(c.toDataURL('image/png'), 'PNG', 45, 40, 120, 120 * c.height / c.width); pdf.save('ofaqr.pdf')
    } catch { setErr(L('Download failed. Try SVG.', 'التحميل فشل. جرب SVG.')) }
  }
  const shapes = { bars: L('Bars', 'خطوط'), square: L('Square', 'مربع'), rounded: L('Rounded', 'مدور'), soft: L('Soft', 'ناعم'), dots: L('Dots', 'نقط') }
  const net = v.net || 'Instagram'
  return <div>
    <h1 className="hero mb-6">{first ? L(`Hi ${first}, what are we coding?`, `أهلا يا ${first}، هنعمل كود لإيه؟`) : L('What are we coding?', 'هنعمل كود لإيه؟')}</h1>
    <div className="grid gap-6 md:grid-cols-[1fr_380px] items-start">
      <div>
        <Sec title={L('1. Choose a type', '١. اختار النوع')}><div className="tiles">{Object.entries(TYPES).map(([k, t]) => <button key={k} type="button" className="tile" aria-pressed={type === k} onClick={() => { setType(k); setV({}); setShort(null) }}><span aria-hidden="true">{ICONS[k]}</span>{t[ar ? 1 : 0]}</button>)}</div></Sec>
        <Sec title={L('2. Fill it in', '٢. اكتب البيانات')}>{TYPES[type][2].map(([k, en, a]) => k === 'net'
          ? <div key={type + k} className="mb-4"><p className="lbl">{L(en, a)}</p><div className="flex flex-wrap gap-2">{Object.keys(SOCIAL).map(x => <button key={x} type="button" className="chip" aria-pressed={net === x} onClick={() => setV({ ...v, net: x })}><i className="dot" style={{ background: BRAND[x] }} />{x}</button>)}</div></div>
          : <label key={type + k} className="field block mb-3"><span>{L(en, a)}</span><input className="inp" dir={k === 'phone' ? 'ltr' : 'auto'} type={k === 'start' || k === 'end' ? 'datetime-local' : k === 'phone' ? 'tel' : 'text'} maxLength="400" value={v[k] || ''} onChange={e => setV({ ...v, [k]: e.target.value })} /></label>)}</Sec>
        <Sec title={L('3. Design', '٣. الديزاين')}>
          <p className="lbl">{L('Dots', 'النقط')}</p><Chips value={o.dot} set={x => set('dot', x)} list={['bars', 'square', 'rounded', 'dots'].map(k => [k, shapes[k]])} />
          <p className="lbl">{L('Corners', 'الأركان')}</p><Chips value={o.corner} set={x => set('corner', x)} list={Object.keys(RADII).map(k => [k, shapes[k]])} />
          <p className="lbl">{L('Code color', 'لون الكود')}</p>
          <div className="flex flex-wrap items-center gap-2 mb-4">{COLORS.map(c => <button key={c} type="button" aria-label={c} aria-pressed={o.color === c} onClick={() => set('color', c)} style={{ background: c }} className="swatch" />)}<input type="color" aria-label={L('Custom color', 'لون تاني')} value={o.color} onChange={e => set('color', e.target.value)} /></div>
          <div className="flex items-center gap-3 mb-4"><span className="lbl !mb-0">{L('Background', 'الخلفية')}</span><input type="color" aria-label={L('Background', 'الخلفية')} value={o.bg} onChange={e => set('bg', e.target.value)} /></div>
          <label className="field block mb-3"><span>{L('Center logo', 'لوجو في النص')}</span><input type="file" accept="image/png,image/jpeg,image/webp" className="f" onChange={logo} /></label>
          {o.logo && <button type="button" className="chip mb-3" onClick={() => set('logo', '')}>{L('Remove logo', 'شيل اللوجو')}</button>}
          <label className="field block"><span>{L('Text under the code', 'كلام تحت الكود')}</span><input className="inp" dir="auto" maxLength="30" value={o.caption} onChange={e => set('caption', e.target.value)} /></label>
        </Sec>
      </div>
      <aside className="panel md:sticky md:top-20">
        {svg ? <div key={type} className="stage" dir="ltr"><div dangerouslySetInnerHTML={{ __html: live }} /><div className="scan" /></div>
          : <p role="status" className="aspect-square grid place-items-center text-center">{long ? L('Too long. Shorten the text.', 'الكلام طويل، قصره.') : L('Fill in the fields to see your code.', 'اكتب البيانات عشان الكود يظهر.')}</p>}
        {svg && <p className="what" dir="auto">{data}</p>}
        {ratio(o.color, o.bg) < 3 && <p role="alert" className="err mt-2">{L('Low contrast. Some phones may not scan this.', 'التباين ضعيف. ممكن بعض الموبايلات متقراش الكود.')}</p>}
        <div className="grid grid-cols-3 gap-2 mt-4">{['png', 'svg', 'pdf'].map(k => <button key={k} disabled={!svg} onClick={() => download(k)} className="chip on justify-center disabled:opacity-40">{k.toUpperCase()}</button>)}</div>
        <button className="chip w-full justify-center mt-2" disabled={!svg} onClick={copy}>{copied ? L('Copied', 'اتنسخ') : L('Copy content', 'انسخ المحتوى')}</button>
        <div className="mt-4 pt-4 border-t border-[var(--line)]">
          {can && <label className="block mb-3 text-sm"><input type="checkbox" checked={dyn} onChange={e => { setDyn(e.target.checked); setShort(null) }} /> {L('Editable after printing (press Save, then download)', 'أقدر أغير اللينك بعد الطباعة (دوس حفظ وبعدين حمل)')}</label>}
          <button className="chip on w-full justify-center" disabled={!raw || long || (dyn && can && short?.raw === raw)} onClick={keep}>{L('Save to my codes', 'احفظ في أكوادي')}</button>
          <p role="status" className="text-sm mt-2">{note}</p>
        </div>
        {MONEY.includes(type) && <p className="mt-2 text-sm">{L('Scanning does not move money. The payer sees the details and confirms in their own app.', 'المسح مش بيحول فلوس. الدافع بيشوف البيانات وبيأكد من تطبيقه.')}</p>}
        {err && <p role="alert" className="err mt-2">{err}</p>}
      </aside>
    </div>
  </div>
}
function App() {
  const store = (k, d) => { try { const x = localStorage.getItem(k); return x === null ? d : x === '1' } catch { return d } }
  const [ar, setAr] = useState(() => store('ar', navigator.language.startsWith('ar'))), [dark, setDark] = useState(() => store('dark', matchMedia('(prefers-color-scheme: dark)').matches)), loc = useLocation(), [user, setUser] = useState(undefined) // undefined = still checking
  useEffect(() => { try { localStorage.setItem('ar', ar ? 1 : 0); localStorage.setItem('dark', dark ? 1 : 0) } catch { } }, [ar, dark])
  useEffect(() => { if (!db) return; const { data } = db.auth.onAuthStateChange((_, x) => setUser(x?.user ?? null)); return () => data.subscription.unsubscribe() }, [])
  const png = async svg => { const c = await toCanvas(svg); c.toBlob(b => save(b, 'ofaqr.png')) }
  useEffect(() => { const d = document.documentElement; d.dir = ar ? 'rtl' : 'ltr'; d.lang = ar ? 'ar' : 'en'; d.classList.toggle('dark', dark) }, [ar, dark])
  const link = ({ isActive }) => `chip ${isActive ? 'on' : ''}`
  // every page except scanned codes (/r/:id) needs a logged-in user
  const wait = <p role="status" className="p-10 text-center">{ar ? 'لحظة…' : 'One moment…'}</p>
  const setup = <p role="alert" className="p-10 text-center">{ar ? 'الموقع مقفول لحد ما تضيف إعدادات Supabase في ملف .env' : 'The site is locked until the Supabase settings are added to .env'}</p>
  const guard = page => !db ? setup : user === undefined ? wait : user ? page : <Navigate to="/login" replace state={{ from: loc.pathname }} />
  const guest = mode => !db ? setup : user === undefined ? wait : user ? <Navigate to={loc.state?.from || '/'} replace /> : <Auth key={mode} ar={ar} mode={mode} />
  return <MotionConfig reducedMotion="user">
    <header className="bar"><div className="mx-auto max-w-6xl px-5 py-3 flex flex-wrap items-center gap-2">
      <b className="logo me-auto"><svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4"><rect x="2" y="2" width="8" height="8" rx="2.5" /><rect x="14" y="2" width="8" height="8" rx="2.5" /><rect x="2" y="14" width="8" height="8" rx="2.5" /><path d="M15 15h3v3h-3zM20 20h2" /></svg><span dir="ltr">OFAQR</span></b>
      {user && <><NavLink to="/" end className={link}>{ar ? 'إنشاء' : 'Create'}</NavLink><NavLink to="/account" className={link}>{ar ? 'أكوادي' : 'My codes'}</NavLink></>}
      <button className="chip" onClick={() => setAr(!ar)}>{ar ? 'English' : 'عربي'}</button><button className="chip" aria-label="Dark mode" onClick={() => setDark(!dark)}>◐</button>
      {user && <button className="chip" onClick={() => db.auth.signOut()}>{ar ? 'خروج' : 'Log out'}</button>}
    </div></header>
    <AnimatePresence mode="wait">
      <motion.main key={loc.pathname} className="mx-auto max-w-6xl px-5 py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <Routes location={loc}>
          <Route path="/r/:id" element={<Go />} />
          <Route path="/login" element={guest('login')} />
          <Route path="/register" element={guest('register')} />
          <Route path="/account" element={guard(<Account ar={ar} user={user} save={png} blob={save} />)} />
          <Route path="/" element={guard(<Create ar={ar} user={user} />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  </MotionConfig>
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>)
