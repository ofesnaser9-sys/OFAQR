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

export function Account({ ar, user, save }) {
  const L = (en, a) => ar ? a : en
  const [reg, setReg] = useState(false), [email, setEmail] = useState(''), [pass, setPass] = useState(''), [msg, setMsg] = useState(''), [rows, setRows] = useState(null)
  const load = () => db.from('codes').select('*').order('created_at', { ascending: false }).then(({ data, error }) => error ? setMsg(error.message) : setRows(data))
  useEffect(() => { setRows(null); if (user) load() }, [user?.id])
  if (!db) return <p>{L('Accounts need the Supabase settings.', 'الحسابات محتاجة إعدادات Supabase.')}</p>
  const submit = async () => {
    setMsg('')
    const { data, error } = reg ? await db.auth.signUp({ email, password: pass, options: { emailRedirectTo: location.origin } }) : await db.auth.signInWithPassword({ email, password: pass })
    if (error) setMsg(error.message)
    else if (!data.session) setMsg(L('Check your email to confirm.', 'افتح إيميلك وأكد الحساب.'))
  }
  if (!user) return <div className="max-w-sm mx-auto bg-card rounded-3xl p-6 space-y-3">
    <h1 className="text-3xl font-extrabold">{reg ? L('Register', 'حساب جديد') : L('Log in', 'دخول')}</h1>
    <input className="f" type="email" autoComplete="email" placeholder={L('Email', 'الإيميل')} value={email} onChange={e => setEmail(e.target.value)} />
    <input className="f" type="password" autoComplete={reg ? 'new-password' : 'current-password'} placeholder={L('Password (6+)', 'الباسورد (٦ أو أكتر)')} value={pass} onChange={e => setPass(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} />
    <button className="chip on" onClick={submit}>{reg ? L('Create account', 'اعمل الحساب') : L('Log in', 'دخول')}</button>
    <button className="block underline" onClick={() => setReg(!reg)}>{reg ? L('I have an account', 'عندي حساب') : L('New here? Register', 'جديد؟ سجل')}</button>
    <p role="status">{msg}</p>
  </div>
  const run = async q => { const { error } = await q; setMsg(error ? error.message : L('Done', 'تم')); load() }
  return <div>
    <div className="flex justify-between items-center mb-5"><h1 className="text-3xl font-extrabold">{L('My codes', 'أكوادي')}</h1><button className="chip" onClick={() => db.auth.signOut()}>{L('Log out', 'خروج')}</button></div>
    <p role="status">{msg}</p>
    {rows?.length === 0 && <p>{L('No saved codes yet.', 'لسه مفيش أكواد محفوظة.')}</p>}
    {rows?.map(r => <div key={r.id} className="bg-card rounded-2xl p-4 mb-3">
      <b className="block mb-2">{r.name}</b>
      {r.dynamic ? <>
        <p className="mb-2">{L('Scans', 'مرات المسح')}: {r.scans}</p>
        <input className="f mb-2" dir="ltr" aria-label={L('Destination', 'اللينك')} defaultValue={r.data} onBlur={e => e.target.value !== r.data && run(db.from('codes').update({ data: e.target.value }).eq('id', r.id))} />
      </> : <p className="mb-2 break-all" dir="ltr">{r.data}</p>}
      <div className="flex gap-2">
        <button className="chip on" onClick={() => save(makeSVG(r.dynamic ? `${location.origin}/r/${r.id}` : r.data, r.style))}>PNG</button>
        <button className="chip" onClick={() => confirm(L('Delete? A printed editable code will stop working.', 'تمسحه؟ الكود المطبوع القابل للتعديل هيقف.')) && run(db.from('codes').delete().eq('id', r.id))}>{L('Delete', 'مسح')}</button>
      </div>
    </div>)}
  </div>
}
