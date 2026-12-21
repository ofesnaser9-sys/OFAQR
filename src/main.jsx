import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { makeSVG, TYPES, SOCIAL, RADII, COLORS } from './qr'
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
const Box = ({ title, children }) => <section className="mb-7"><h2 className="text-2xl font-extrabold mb-3">{title}</h2>{children}</section>
const Chips = ({ list, value, set }) => <div className="flex flex-wrap gap-2 mb-3">{list.map(([k, n]) => <button key={k} aria-pressed={value === k} className={`chip ${value === k ? 'on' : ''}`} onClick={() => set(k)}>{n}</button>)}</div>

function Create({ ar }) {
  const L = (en, a) => ar ? a : en
  const [type, setType] = useState('link'), [v, setV] = useState({}), [o, setO] = useState({ dot: 'square', corner: 'square', color: COLORS[1], logo: '', caption: '' }), [err, setErr] = useState('')
  const set = (k, x) => setO(p => ({ ...p, [k]: x }))
  const raw = TYPES[type][3](v)
  const [dyn, setDyn] = useState(false), [short, setShort] = useState(null), [note, setNote] = useState('')
  const can = /^https?:\/\//i.test(raw || '') && !['localhost', '127.0.0.1'].includes(location.hostname)
  const data = short?.raw === raw ? short.url : raw
  const keep = async () => {
    const dynamic = dyn && can
    const { data: row, error } = await db.from('codes').insert({ name: o.caption || TYPES[type][ar ? 1 : 0], data: raw, style: { ...o, logo: '' }, dynamic }).select().single()
    if (error) return setNote(error.message)
    if (dynamic) setShort({ raw, url: `${location.origin}/r/${row.id}` })
    setNote(L('Saved', 'اتحفظ'))
  }
  let svg = '', live = '', long = false
  if (data) try { svg = makeSVG(data, o); live = makeSVG(data, o, true) } catch { long = true }
  const logo = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => set('logo', r.result); r.readAsDataURL(f) }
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
  const shapes = { square: L('Square', 'مربع'), rounded: L('Rounded', 'مدور'), soft: L('Soft', 'ناعم'), dots: L('Dots', 'نقط') }
  return <div className="grid gap-8 md:grid-cols-[1fr_360px] items-start">
    <div>
      <Box title={L('1. Choose a type', '١. اختار النوع')}><Chips value={type} set={k => { setType(k); setV({}) }} list={Object.entries(TYPES).map(([k, t]) => [k, t[ar ? 1 : 0]])} /></Box>
      <Box title={L('2. Fill it in', '٢. اكتب البيانات')}>{TYPES[type][2].map(([k, en, a]) => <label key={type + k} className="block mb-3">{L(en, a)}
        {k === 'net' ? <select className="f" value={v.net || 'Instagram'} onChange={e => setV({ ...v, net: e.target.value })}>{Object.keys(SOCIAL).map(x => <option key={x}>{x}</option>)}</select>
          : <input className="f" dir="auto" maxLength="400" value={v[k] || ''} onChange={e => setV({ ...v, [k]: e.target.value })} />}</label>)}</Box>
      <Box title={L('3. Design', '٣. الديزاين')}>
        <p>{L('Dots', 'النقط')}</p><Chips value={o.dot} set={x => set('dot', x)} list={['square', 'rounded', 'dots'].map(k => [k, shapes[k]])} />
        <p>{L('Corners', 'الأركان')}</p><Chips value={o.corner} set={x => set('corner', x)} list={Object.keys(RADII).map(k => [k, shapes[k]])} />
        <p>{L('Color', 'اللون')}</p><div className="flex gap-3 mb-3">{COLORS.map(c => <button key={c} aria-label={c} aria-pressed={o.color === c} onClick={() => set('color', c)} style={{ background: c }} className={`w-10 h-10 rounded-full border-4 ${o.color === c ? 'border-ink ring-2 ring-ink ring-offset-2' : 'border-card'}`} />)}</div>
        <label className="block mb-3">{L('Center logo', 'لوجو في النص')}<input type="file" accept="image/png,image/jpeg,image/webp" className="f" onChange={logo} /></label>
        {o.logo && <button className="chip mb-3" onClick={() => set('logo', '')}>{L('Remove logo', 'شيل اللوجو')}</button>}
        <label className="block">{L('Text under the code', 'كلام تحت الكود')}<input className="f" dir="auto" maxLength="30" value={o.caption} onChange={e => set('caption', e.target.value)} /></label>
      </Box>
    </div>
    <aside className="md:sticky md:top-4 bg-card rounded-3xl p-5">
      {svg ? <div key={type} className="relative overflow-hidden rounded-xl [&_svg]:w-full [&_svg]:h-auto" dir="ltr"><div dangerouslySetInnerHTML={{ __html: live }} /><div className="scan" /></div>
        : <p role="status" className="aspect-square grid place-items-center text-center">{long ? L('Too long. Shorten the text.', 'الكلام طويل، قصره.') : L('Fill in the fields to see your code.', 'اكتب البيانات عشان الكود يظهر.')}</p>}
      <div className="grid grid-cols-3 gap-2 mt-4">{['png', 'svg', 'pdf'].map(k => <button key={k} disabled={!svg} onClick={() => download(k)} className="chip on disabled:opacity-40">{k.toUpperCase()}</button>)}</div>
      <div className="mt-4">
        {can && <label className="block mb-2"><input type="checkbox" checked={dyn} onChange={e => { setDyn(e.target.checked); setShort(null) }} /> {L('Editable after printing (press Save, then download)', 'أقدر أغير اللينك بعد الطباعة (دوس حفظ وبعدين حمل)')}</label>}
        <button className="chip" disabled={!raw || long || (dyn && can && short?.raw === raw)} onClick={keep}>{L('Save', 'حفظ')}</button> <span role="status">{note}</span>
      </div>
      {type === 'instapay' && <p className="mt-2">{L('Scanning does not move money. The payer confirms in their app.', 'المسح مش بيحول فلوس. الدافع بيأكد من تطبيقه.')}</p>}
      {err && <p role="alert" className="mt-2">{err}</p>}
    </aside>
  </div>
}
function App() {
  const [ar, setAr] = useState(false), [dark, setDark] = useState(false), loc = useLocation(), [user, setUser] = useState(undefined) // undefined = still checking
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
    <header className="mx-auto max-w-5xl px-5 pt-5 flex flex-wrap items-center gap-2">
      <b className="text-3xl font-extrabold me-auto" dir="ltr">OFAQR</b>
      {user && <><NavLink to="/" end className={link}>{ar ? 'إنشاء' : 'Create'}</NavLink><NavLink to="/account" className={link}>{ar ? 'أكوادي' : 'My codes'}</NavLink></>}
      <button className="chip" onClick={() => setAr(!ar)}>{ar ? 'English' : 'عربي'}</button><button className="chip" aria-label="Dark mode" onClick={() => setDark(!dark)}>◐</button>
    </header>
    <AnimatePresence mode="wait">
      <motion.main key={loc.pathname} className="mx-auto max-w-5xl px-5 py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <Routes location={loc}>
          <Route path="/r/:id" element={<Go />} />
          <Route path="/login" element={guest('login')} />
          <Route path="/register" element={guest('register')} />
          <Route path="/account" element={guard(<Account ar={ar} user={user} save={png} />)} />
          <Route path="/" element={guard(<Create ar={ar} />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  </MotionConfig>
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>)
