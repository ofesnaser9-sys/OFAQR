import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { db } from './db'
import { makeSVG } from './qr'

export function Go() {
  const { id } = useParams(), [msg, setMsg] = useState('…')
  useEffect(() => {
    if (!db) return setMsg('Not available / غير متاح')
    db.rpc('open_code', { code: id }).then(({ data }) => /^https?:\/\//i.test(data || '') ? location.replace(data) : setMsg('Code not found / الكود مش موجود'))
  }, [id])
  return <p className="p-10 text-center text-xl">{msg}</p>
}

export function Account({ ar, user, save, blob }) {
  const L = (en, a) => ar ? a : en
  const [msg, setMsg] = useState(''), [rows, setRows] = useState(null), [q, setQ] = useState('')
  const load = () => db.from('codes').select('*').order('created_at', { ascending: false }).then(({ data, error }) => error ? setMsg(error.message) : setRows(data))
  useEffect(() => { load() }, [user.id])
  const me = user.user_metadata || {}
  const run = async p => { const { error } = await p; setMsg(error ? error.message : L('Done', 'تم')); load() }
  const url = r => r.dynamic ? `${location.origin}/r/${r.id}` : r.data
  const svg = r => { try { return makeSVG(url(r), r.style) } catch { return '' } }
  const list = (rows || []).filter(r => (r.name + r.data).toLowerCase().includes(q.toLowerCase()))
  const stats = [[L('Codes', 'الأكواد'), rows?.length ?? '…'], [L('Total scans', 'مرات المسح'), (rows || []).reduce((a, r) => a + r.scans, 0)], [L('Editable codes', 'أكواد قابلة للتعديل'), (rows || []).filter(r => r.dynamic).length]]
  return <div>
    <h1 className="hero mb-1" dir="auto">{me.full_name || user.email}</h1>
    <p className="mb-6" dir="auto">{[user.email, me.phone, me.city, me.company, me.job].filter(Boolean).join('  |  ')}</p>
    <div className="grid grid-cols-3 gap-3 mb-6">{stats.map(([n, x]) => <div key={n} className="stat"><b>{x}</b>{n}</div>)}</div>
    <input className="inp mb-5" dir="auto" type="search" placeholder={L('Search your codes', 'دور في أكوادك')} value={q} onChange={e => setQ(e.target.value)} />
    <p role="status" className="mb-3">{msg}</p>
    {rows?.length === 0 && <p>{L('No saved codes yet. Create one and press Save.', 'لسه مفيش أكواد. اعمل كود وداس حفظ.')}</p>}
    <div className="grid gap-4 md:grid-cols-2">{list.map(r => <div key={r.id} className="panel flex gap-4">
      <div className="thumb" dir="ltr" dangerouslySetInnerHTML={{ __html: svg(r) }} />
      <div className="min-w-0 flex-1">
        <input className="name mb-2" dir="auto" aria-label={L('Name', 'الاسم')} defaultValue={r.name} onBlur={e => e.target.value !== r.name && run(db.from('codes').update({ name: e.target.value }).eq('id', r.id))} />
        {r.dynamic ? <>
          <p className="text-sm mb-1">{L('Scans', 'مرات المسح')}: {r.scans}</p>
          <input className="inp mb-2 !h-10" dir="ltr" aria-label={L('Destination', 'اللينك')} defaultValue={r.data} onBlur={e => e.target.value !== r.data && run(db.from('codes').update({ data: e.target.value }).eq('id', r.id))} />
        </> : <p className="text-sm mb-2 break-all max-h-12 overflow-hidden" dir="ltr">{r.data}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="chip on" onClick={() => save(makeSVG(url(r), r.style))}>PNG</button>
          <button className="chip" onClick={() => blob(new Blob([svg(r)], { type: 'image/svg+xml' }), 'ofaqr.svg')}>SVG</button>
          <button className="chip" onClick={() => confirm(L('Delete? A printed editable code will stop working.', 'تمسحه؟ الكود المطبوع القابل للتعديل هيقف.')) && run(db.from('codes').delete().eq('id', r.id))}>{L('Delete', 'مسح')}</button>
        </div>
      </div>
    </div>)}</div>
  </div>
}
