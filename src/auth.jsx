import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { db } from './db'
import { makeSVG } from './qr'

const COUNTRIES = [['EG', 'Egypt', 'مصر'], ['SA', 'Saudi Arabia', 'السعودية'], ['AE', 'UAE', 'الإمارات'], ['KW', 'Kuwait', 'الكويت'], ['QA', 'Qatar', 'قطر'], ['JO', 'Jordan', 'الأردن'], ['OTHER', 'Other', 'دولة تانية']]
const EMPTY = { full_name: '', phone: '', country: 'EG', city: '', account_type: 'personal', company: '', job: '', email: '', password: '', confirm: '' }

// Field must stay outside Auth, otherwise inputs lose focus on every keystroke
function Field({ label, hint, wide, children }) {
  return <label className={`field ${wide ? 'sm:col-span-2' : ''}`}><span>{label}{hint && <small> {hint}</small>}</span>{children}</label>
}

export function Auth({ ar, mode }) {
  const L = (en, a) => ar ? a : en
  const reg = mode === 'register', from = useLocation().state?.from
  const [f, setF] = useState(EMPTY), [step, setStep] = useState(1), [show, setShow] = useState(false), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(false)
  const bind = k => ({ name: k, value: f[k], onChange: e => { setF({ ...f, [k]: e.target.value }); setMsg('') } })
  // the side panel code is built from the name as it is typed
  const art = makeSVG((reg && f.full_name.trim()) || 'OFAQR', { dot: 'rounded', corner: 'soft', color: '#3b2f20' })
  const score = [f.password.length >= 8, /[a-z]/i.test(f.password) && /\d/.test(f.password), /[^a-z0-9]/i.test(f.password), f.password.length >= 12].filter(Boolean).length

  const submit = async e => {
    e.preventDefault(); setMsg('')
    if (reg && step === 1) {
      if (f.full_name.trim().length < 3) return setMsg(L('Enter your full name.', 'اكتب اسمك بالكامل.'))
      if (!/^\+?\d{8,15}$/.test(f.phone.replace(/[\s-]/g, ''))) return setMsg(L('Enter a phone number using digits (8 to 15).', 'اكتب رقم موبايل صحيح بالأرقام الإنجليزي (من ٨ لـ ١٥ رقم).'))
      return setStep(2)
    }
    if (reg && f.password.length < 8) return setMsg(L('The password needs at least 8 characters.', 'الباسورد لازم ٨ حروف على الأقل.'))
    if (reg && f.password !== f.confirm) return setMsg(L('The two passwords do not match.', 'الباسوردين مش زي بعض.'))
    setBusy(true)
    const { email, password, confirm, ...profile } = f
    try {
      const { data, error } = reg
        ? await db.auth.signUp({ email, password, options: { emailRedirectTo: location.origin, data: profile } })
        : await db.auth.signInWithPassword({ email, password })
      if (error) setMsg(error.message === 'Invalid login credentials' ? L('Wrong email or password.', 'الإيميل أو الباسورد غلط.') : error.message)
      else if (!data.session) setSent(true)
    } catch { setMsg(L('No connection. Try again.', 'مفيش اتصال. جرب تاني.')) }
    setBusy(false)
  }

  const password = (key, label, auto, wide) => <Field label={label} wide={wide}>
    <span className="relative block" dir="ltr">
      <input className="inp !pe-20" dir="ltr" type={show ? 'text' : 'password'} autoComplete={auto} required {...bind(key)} />
      <button type="button" className="absolute end-3 top-1/2 -translate-y-1/2 text-sm underline" onClick={() => setShow(!show)}>{show ? L('Hide', 'اخفي') : L('Show', 'اظهر')}</button>
    </span>
  </Field>

  return <div className="auth">
    <div className="auth-side">
      <h2>{reg ? L('Your name is already a code', 'اسمك نفسه ممكن يبقى كود') : L('Your codes are waiting', 'أكوادك مستنياك')}</h2>
      <div className="auth-qr" dir="ltr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
      <p>{reg ? L('Type your name and watch it change.', 'اكتب اسمك وشوف الكود بيتغير.') : L('Create, save, and change where printed codes go.', 'اعمل الأكواد واحفظها وغير اللينك حتى بعد الطباعة.')}</p>
    </div>

    <div className="auth-main">
      {sent ? <div role="status">
        <h1>{L('Check your email', 'افتح إيميلك')}</h1>
        <p className="mb-6">{L('We sent a confirmation link to', 'بعتنا لينك تأكيد على')} <b dir="ltr">{f.email}</b></p>
        <Link className="btn" to="/login">{L('Go to log in', 'روح لتسجيل الدخول')}</Link>
      </div> : <>
        <nav className="tabs">
          <Link to="/login" state={{ from }} aria-current={!reg ? 'page' : undefined}>{L('Log in', 'دخول')}</Link>
          <Link to="/register" state={{ from }} aria-current={reg ? 'page' : undefined}>{L('Register', 'حساب جديد')}</Link>
        </nav>
        <h1>{reg ? (step === 1 ? L('Tell us about you', 'عرفنا بنفسك') : L('Secure your account', 'أمّن حسابك')) : L('Welcome back', 'أهلا بيك تاني')}</h1>
        {reg && <div className="steps" role="img" aria-label={L(`Step ${step} of 2`, `الخطوة ${step} من ٢`)}><i className="on" /><i className={step === 2 ? 'on' : ''} /></div>}
        <form onSubmit={submit} noValidate={reg} className="grid gap-4 sm:grid-cols-2">
          {reg && step === 1 && <>
            <Field label={L('Full name', 'الاسم بالكامل')} wide><input className="inp" dir="auto" autoComplete="name" maxLength="60" {...bind('full_name')} /></Field>
            <Field label={L('Mobile number', 'رقم الموبايل')} wide><input className="inp" dir="ltr" type="tel" autoComplete="tel" placeholder="+20 10 0000 0000" {...bind('phone')} /></Field>
            <Field label={L('Country', 'الدولة')}><select className="inp" {...bind('country')}>{COUNTRIES.map(([k, en, a]) => <option key={k} value={k}>{L(en, a)}</option>)}</select></Field>
            <Field label={L('City', 'المدينة')} hint={L('(optional)', '(اختياري)')}><input className="inp" dir="auto" maxLength="40" {...bind('city')} /></Field>
            <Field label={L('Account for', 'الحساب ده لـ')} wide><select className="inp" {...bind('account_type')}><option value="personal">{L('Personal use', 'استخدام شخصي')}</option><option value="business">{L('A business', 'شغل أو بيزنس')}</option></select></Field>
            <Field label={L('Company or shop', 'الشركة أو المحل')} hint={L('(optional)', '(اختياري)')}><input className="inp" dir="auto" autoComplete="organization" maxLength="60" {...bind('company')} /></Field>
            <Field label={L('Job title', 'الوظيفة')} hint={L('(optional)', '(اختياري)')}><input className="inp" dir="auto" autoComplete="organization-title" maxLength="60" {...bind('job')} /></Field>
          </>}
          {(!reg || step === 2) && <>
            <Field label={L('Email', 'الإيميل')} wide><input className="inp" dir="ltr" type="email" autoComplete="email" required placeholder="name@example.com" {...bind('email')} /></Field>
            {password('password', L('Password', 'الباسورد'), reg ? 'new-password' : 'current-password', true)}
            {reg && <>
              <div className="sm:col-span-2 -mt-2">
                <div className="meter" aria-hidden="true">{[1, 2, 3, 4].map(n => <i key={n} className={score >= n ? 'on' : ''} />)}</div>
                <small>{L('8 characters or more. Letters, numbers and symbols make it stronger.', '٨ حروف أو أكتر. الحروف والأرقام والرموز بتقويه.')}</small>
              </div>
              {password('confirm', L('Repeat password', 'أعد كتابة الباسورد'), 'new-password', true)}
            </>}
          </>}
          <p role="alert" className="sm:col-span-2 err">{msg}</p>
          <div className="sm:col-span-2 flex gap-3">
            {reg && step === 2 && <button type="button" className="btn ghost" onClick={() => { setStep(1); setMsg('') }}>{L('Back', 'رجوع')}</button>}
            <button className="btn flex-1" disabled={busy}>{busy ? L('One moment…', 'لحظة…') : !reg ? L('Log in', 'دخول') : step === 1 ? L('Continue', 'كمّل') : L('Create account', 'اعمل الحساب')}</button>
          </div>
        </form>
      </>}
    </div>
  </div>
}
