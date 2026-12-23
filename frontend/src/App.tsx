import { useEffect, useRef, useState } from 'react'
import { copy, languages, type Language } from './translations'
import pencilCase from './assets/pencil-case.svg'
import './App.css'

type IconName = 'globe' | 'chevron' | 'arrow' | 'cards' | 'folder' | 'book' | 'flip' | 'close'

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z"/></>,
    chevron: <path d="m6 9 6 6 6-6"/>,
    arrow: <><path d="M4 12h15m-6-6 6 6-6 6"/></>,
    cards: <><rect x="7" y="5" width="13" height="15" rx="2"/><path d="M4 16V5a2 2 0 0 1 2-2h10M10 10h7m-7 4h5"/></>,
    folder: <path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>,
    book: <><path d="M12 7c-3-3-7-3-10-2v13c4-1 7-1 10 2 3-3 6-3 10-2V5c-3-1-7-1-10 2Z"/><path d="M12 7v13"/></>,
    flip: <><path d="M20 9a8 8 0 0 0-14-4L3 8m0-5v5h5M4 15a8 8 0 0 0 14 4l3-3m0 5v-5h-5"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function Brand() {
  return <span className="brand">
    <svg className="brand-mark" viewBox="0 0 44 44" aria-hidden="true">
      <rect width="44" height="44" rx="13" fill="#263d59"/>
      <rect x="7" y="13" width="30" height="19" rx="6" fill="#e5edf4"/>
      <path d="M9 21h26" stroke="#526b85" strokeWidth="2.5" strokeDasharray="2 2"/>
      <path d="m30 21 2 5" stroke="#b8d5e6" strokeWidth="3" strokeLinecap="round"/>
      <path d="M13 17h15" stroke="#ffffff" strokeWidth="2" strokeLinecap="round"/>
    </svg>
    <span>CardLearn<span className="brand-end">Liberty</span></span>
  </span>
}

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem('cll-preferred-language')
    if (saved && Object.hasOwn(languages, saved)) return saved as Language
  } catch { /* Storage may be unavailable. */ }
  for (const locale of navigator.languages.length ? navigator.languages : [navigator.language]) {
    const base = locale.toLowerCase().split('-')[0]
    if (Object.hasOwn(languages, base)) return base as Language
  }
  return 'en'
}

function App() {
  const [language, setLanguage] = useState<Language>(initialLanguage)
  const [flipped, setFlipped] = useState(false)
  const [auth, setAuth] = useState<'login' | 'register' | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const t = copy[language]

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  function chooseLanguage(value: Language) {
    setLanguage(value)
    try { localStorage.setItem('cll-preferred-language', value) } catch { /* Storage may be unavailable. */ }
  }

  useEffect(() => {
    const element = dialog.current
    if (auth && element && !element.open) element.showModal()
    if (!auth && element?.open) element.close()
  }, [auth])

  function openAuth(mode: 'login' | 'register') {
    setSubmitted(false)
    setAuth(mode)
  }

  return <div className="site-shell">
    <header className="site-header">
      <div className="header-inner">
        <a className="brand-link" href="#home" aria-label="CardLearnLiberty Home"><Brand /></a>
        <nav className="main-nav" aria-label="CLL">
          <a href="#features">{t.features}</a>
          <a href="#how">{t.how}</a>
        </nav>
        <div className="header-actions">
          <label className="language-picker">
            <Icon name="globe" size={18}/>
            <span className="sr-only">{t.language}</span>
            <select value={language} onChange={event => chooseLanguage(event.target.value as Language)}>
              {Object.entries(languages).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
            </select>
            <Icon name="chevron" size={14}/>
          </label>
          <button className="header-login" onClick={() => openAuth('login')}>{t.login}</button>
          <button className="button button-primary header-register" onClick={() => openAuth('register')}>{t.register}</button>
        </div>
      </div>
    </header>

    <main id="home">
      <section className="hero-section page-width">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot"/> {t.badge}</div>
          <h1>{t.title}<span>{t.titleAccent}</span></h1>
          <p className="hero-intro">{t.intro}</p>
          <div className="hero-actions">
            <button className="button button-primary hero-button" onClick={() => openAuth('register')}>{t.start}<Icon name="arrow"/></button>
            <a className="button button-secondary hero-button" href="#features">{t.explore}</a>
          </div>
        </div>
        <div className="desk-scene">
          <img className="desk-art" src={pencilCase} alt={t.sceneCaption}/>
          <div className="scene-label"><span className="scene-dot"/>{t.caseLabel}</div>
          <button className={`sample-card ${flipped ? 'is-flipped' : ''}`} onClick={() => setFlipped(!flipped)} aria-label={`${flipped ? t.back : t.front}. ${t.flip}`}>
            <span className="sample-top"><span><Icon name="cards" size={17}/> {t.study}</span><Icon name="flip" size={17}/></span>
            <strong key={String(flipped)}>{flipped ? t.back : t.front}</strong>
            <small>{t.flip}</small>
          </button>
        </div>
      </section>

      <section id="features" className="features-section">
        <div className="page-width">
          <div className="section-heading"><div className="section-line"/><h2>{t.section}</h2><p>{t.sectionIntro}</p></div>
          <div className="feature-grid">
            {(['cards', 'folder', 'book'] as const).map((icon, index) => <article className="feature-card" key={icon}>
              <div className={`feature-icon feature-icon-${index}`}><Icon name={icon} size={26}/></div>
              <h3>{t.featureTitles[index]}</h3><p>{t.featureTexts[index]}</p>
            </article>)}
          </div>
        </div>
      </section>
      <section id="how" className="how-section page-width">
        <h2>{t.howTitle}</h2>
        <div className="steps-grid">{t.steps.map((step, index) => <article className="step" key={step}>
          <span className="step-number">0{index + 1}</span><h3>{step}</h3><p>{t.stepTexts[index]}</p>
        </article>)}</div>
      </section>
    </main>
    <footer className="site-footer"><div className="page-width"><Brand/><p>{t.footer}</p></div></footer>

    <dialog ref={dialog} className="auth-dialog" onClose={() => setAuth(null)} onClick={event => { if (event.target === event.currentTarget) setAuth(null) }}>
      {auth && <div className="dialog-content">
        <button className="close-button" aria-label={t.close} onClick={() => setAuth(null)}><Icon name="close"/></button>
        <Brand/>
        <h2>{auth === 'login' ? t.loginTitle : t.registerTitle}</h2>
        <p>{auth === 'login' ? t.loginDesc : t.registerDesc}</p>
        <form key={auth} onSubmit={event => { event.preventDefault(); setSubmitted(true) }}>
          {auth === 'register' && <label>{t.name}<input name="name" autoComplete="name" required/></label>}
          <label>{t.email}<input name="email" type="email" autoComplete="email" required/></label>
          <label>{t.password}<input name="password" type="password" autoComplete={auth === 'login' ? 'current-password' : 'new-password'} required/></label>
          <button className="button button-primary" type="submit">{auth === 'login' ? t.login : t.register}</button>
          {submitted && <p className="form-note" role="status">{t.pending}</p>}
        </form>
        <div className="auth-switch">{auth === 'login' ? t.switchRegister : t.switchLogin} {' '}
          <button onClick={() => openAuth(auth === 'login' ? 'register' : 'login')}>{auth === 'login' ? t.register : t.login}</button>
        </div>
      </div>}
    </dialog>
  </div>
}

export default App
