import { useEffect, useRef, useState } from "react";
import { copy, languages, type Language } from "./i18n/translations";
import { boardCopy } from "./i18n/boardCopy";
import pencilCase from "./assets/pencil-case.svg";
import SchoolCase from "./pages/SchoolCase/SchoolCase";
import { schoolCopy } from "./pages/SchoolCase/schoolCopy";
import { statusCopy } from "./pages/SchoolCase/schoolStatusCopy";
import PasswordField from "./components/PasswordField";
import LanguagePicker from "./components/LanguagePicker";
import BoardClock from "./components/BoardClock";
import { useBoardWriting } from "./hooks/useBoardWriting";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  SessionExpiredError,
  hasSession,
  type AuthUser,
} from "./services/authApi";
import "./styles/App.css";

type IconName =
  | "globe"
  | "chevron"
  | "arrow"
  | "cards"
  | "folder"
  | "book"
  | "flip"
  | "close";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z" />
      </>
    ),
    chevron: <path d="m6 9 6 6 6-6" />,
    arrow: (
      <>
        <path d="M4 12h15m-6-6 6 6-6 6" />
      </>
    ),
    cards: (
      <>
        <rect x="7" y="5" width="13" height="15" rx="2" />
        <path d="M4 16V5a2 2 0 0 1 2-2h10M10 10h7m-7 4h5" />
      </>
    ),
    folder: (
      <path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    ),
    book: (
      <>
        <path d="M12 7c-3-3-7-3-10-2v13c4-1 7-1 10 2 3-3 6-3 10-2V5c-3-1-7-1-10 2Z" />
        <path d="M12 7v13" />
      </>
    ),
    flip: (
      <>
        <path d="M20 9a8 8 0 0 0-14-4L3 8m0-5v5h5M4 15a8 8 0 0 0 14 4l3-3m0 5v-5h-5" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

import IconCLL from "./assets/icon.png";

function Brand() {
  return (
    <span className="brand">
      <img
        className="brand-mark"
        src={IconCLL}
        width={42}
        height={42}
        alt=""
      />
      <span>
        CardLearn<span className="brand-end">Liberty</span>
      </span>
    </span>
  );
}

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem("cll-preferred-language");
    if (saved && Object.hasOwn(languages, saved)) return saved as Language;
  } catch {
    /* Storage may be unavailable. */
  }
  for (const locale of navigator.languages.length
    ? navigator.languages
    : [navigator.language]) {
    const base = locale.toLowerCase().split("-")[0];
    if (Object.hasOwn(languages, base)) return base as Language;
  }
  return "en";
}

const logoutLabels: Record<Language, string> = {
  ko: "로그아웃",
  en: "Log out",
  es: "Cerrar sesión",
  ja: "ログアウト",
};

function App() {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [flipped, setFlipped] = useState(false);
  const [auth, setAuth] = useState<"login" | "register" | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googlePending, setGooglePending] = useState(false);
  const [schoolOpen, setSchoolOpen] = useState(() => {
    // With a saved session, open School Case right away.
    if (hasSession() && ["", "#", "#home"].includes(window.location.hash))
      window.history.replaceState(null, "", "#/school-case");
    return window.location.hash === "#/school-case";
  });
  const [checking, setChecking] = useState(true);
  const [checkFailed, setCheckFailed] = useState(false);
  const [expired, setExpired] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const status = statusCopy[language];
  const t = copy[language];
  const board = boardCopy[language];
  useBoardWriting(language, !schoolOpen);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .catch((error) => {
        if (error instanceof SessionExpiredError) {
          setExpired(true);
          openAuth("login");
        } else setCheckFailed(true);
      })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (schoolOpen && !checking && !checkFailed && !user) openAuth("login");
  }, [schoolOpen, checking, checkFailed, user]);

  useEffect(() => {
    const onHashChange = () => {
      setSchoolOpen(window.location.hash === "#/school-case");
      if (window.location.hash === "#/school-case") window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function chooseLanguage(value: Language) {
    setLanguage(value);
    try {
      localStorage.setItem("cll-preferred-language", value);
    } catch {
      /* Storage may be unavailable. */
    }
  }

  useEffect(() => {
    const element = dialog.current;
    if (auth && element && !element.open) element.showModal();
    if (!auth && element?.open) element.close();
  }, [auth]);

  function openAuth(mode: "login" | "register") {
    setAuthError(null);
    setGooglePending(false);
    setAuth(mode);
  }

  function handleLogout() {
    logoutUser();
    setSchoolOpen(false);
    setUser(null);
    window.location.hash = "#home";
  }

  function handleSessionExpired() {
    setExpired(true);
    setUser(null);
  }

  async function handleAuthSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    try {
      const loggedUser =
        auth === "register"
          ? await registerUser({ name, email, password })
          : await loginUser({ email, password });

      setUser(loggedUser);
      setExpired(false);
      setCheckFailed(false);
      setAuth(null);
      window.location.hash = "#/school-case";
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Error");
    } finally {
      setAuthLoading(false);
    }
  }

  return (
    <div className={schoolOpen ? "site-shell is-school" : "site-shell is-home"}>
      <header className="site-header">
        <div className="header-inner">
          {user ? (
            <span className="brand-link"><Brand /></span>
          ) : (
            <a className="brand-link" href="#home" aria-label="CardLearnLiberty Home">
              <Brand />
            </a>
          )}
          <nav className="main-nav" aria-label="CLL">
            {!schoolOpen && !user && (
              <>
                <a href="#features">{t.features}</a>
                <a href="#how">{t.how}</a>
              </>
            )}
          </nav>
          <div className="header-actions">
            <LanguagePicker value={language} label={t.language} onChange={chooseLanguage} caseStyle={schoolOpen} />
            {user ? (
              <>
                <span className="user-greeting">{user.name}</span>
                <button className="header-login" onClick={handleLogout}>
                  {logoutLabels[language] || logoutLabels.en}
                </button>
              </>
            ) : (
              !schoolOpen && (
                <div className="header-auth-group">
                  <button
                    className="header-login"
                    onClick={() => openAuth("login")}
                  >
                    {t.login}
                  </button>
                  <button
                    className="button button-primary header-register"
                    onClick={() => openAuth("register")}
                  >
                    {t.register}
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      </header>

      {schoolOpen ? (
        user ? (
          <SchoolCase
            key={user.id}
            language={language}
            onSessionExpired={handleSessionExpired}
          />
        ) : (
          <main className="school-page">
            <div className="page-width school-content">
              <div className="school-empty">
                <p role="status">
                  {checking
                    ? status.loading
                    : checkFailed
                      ? status.loadError
                      : status.loginRequired}
                </p>
                {!checking && (
                  <button
                    className="school-primary"
                    onClick={() =>
                      checkFailed
                        ? window.location.reload()
                        : openAuth("login")
                    }
                  >
                    {checkFailed ? status.retry : status.login}
                  </button>
                )}
              </div>
            </div>
          </main>
        )
      ) : (
        <>
          <main id="home" key={language}>
            <section className="hero-section page-width">
              <div className="hero-copy" data-writing-group>
                <h1>
                  <span className="title-main" data-writing>{t.title}</span>
                  <span className="title-accent" data-writing>{t.titleAccent}</span>
                </h1>
                <p className="hero-intro">{t.intro}</p>
                <div className="hero-actions">
                  <button
                    className="button button-primary hero-button"
                    onClick={() =>
                      user
                        ? (window.location.hash = "#/school-case")
                        : openAuth("register")
                    }
                  >
                    {t.start}
                    <Icon name="arrow" />
                  </button>
                  <a
                    className="button button-secondary hero-button"
                    href="#features"
                  >
                    {t.explore}
                  </a>
                </div>
                <div className="hero-board-details">
                  <div className="chalk-writing" data-writing aria-hidden="true">
                    {board.words.map((word, index) => <span key={word}>{index > 0 && <i />}{word}</span>)}
                  </div>
                  <BoardClock language={language} />
                </div>
              </div>
              <div className="board-illustration">
                <div className="board-note" aria-hidden="true">
                  <span>{board.review}</span>
                  <i />
                </div>
                <div className="desk-scene">
                <img
                  className="desk-art"
                  src={pencilCase}
                  alt={t.sceneCaption}
                />
                <div className="scene-label">
                  <span className="scene-dot" />
                  {t.caseLabel}
                </div>
                <button
                  className={`sample-card ${flipped ? "is-flipped" : ""}`}
                  onClick={() => setFlipped(!flipped)}
                  aria-label={`${flipped ? board.back : board.front}. ${t.flip}`}
                >
                  <span className="sample-top">
                    <span>
                      <Icon name="cards" size={17} /> {t.study}
                    </span>
                    <Icon name="flip" size={17} />
                  </span>
                  <strong key={String(flipped)}>
                    {flipped ? board.back : board.front}
                  </strong>
                  <small>{t.flip}</small>
                </button>
                </div>
              </div>
            </section>

            <section id="features" className="features-section">
              <div className="page-width" data-writing-group>
                <div className="board-paper-label" aria-hidden="true">{board.notes}</div>
                <div className="section-heading">
                  <div className="section-line" />
                  <h2 data-writing>{t.section}</h2>
                  <p>{t.sectionIntro}</p>
                </div>
                <div className="feature-grid">
                  {(["cards", "folder", "book"] as const).map((icon, index) => (
                    <article className="feature-card" key={icon}>
                      <div className={`feature-icon feature-icon-${index}`}>
                        <Icon name={icon} size={26} />
                      </div>
                      <h3 data-writing>{t.featureTitles[index]}</h3>
                      <p>{t.featureTexts[index]}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>
            <section id="how" className="how-section page-width" data-writing-group>
              <h2 data-writing>{t.howTitle}</h2>
              <div className="steps-grid">
                {t.steps.map((step, index) => (
                  <article className="step" key={step}>
                    <span className="step-number">0{index + 1}</span>
                    <h3 data-writing>{step}</h3>
                    <p>{t.stepTexts[index]}</p>
                  </article>
                ))}
              </div>
            </section>
          </main>
          <footer className="site-footer">
            <div className="page-width">
              <Brand />
              <p>{t.footer}</p>
            </div>
          </footer>
        </>
      )}

      <dialog
        ref={dialog}
        className="auth-dialog"
        onClose={() => setAuth(null)}
        onCancel={(event) => event.preventDefault()}
      >
        {auth && (
          <div className="dialog-content">
            <button
              className="close-button"
              aria-label={t.close}
              onClick={() => setAuth(null)}
            >
              <Icon name="close" />
            </button>
            <div className="auth-paper-heading">
              <span className="auth-paper-icon" aria-hidden="true">
                <svg viewBox="0 0 32 36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                  <path d="M5 2h17l6 6v25H5zM22 2v7h6M9 15h4v4H9zM16 17h8M9 23h4v4H9zM16 25h8"/>
                  <path d="m9 16 2 2 4-5" strokeLinecap="round"/>
                </svg>
              </span>
              <span><strong>CLL</strong><small>{auth === "login" ? t.login : t.register}</small></span>
            </div>
            <h2>{auth === "login" ? t.loginTitle : t.registerTitle}</h2>
            <p>{auth === "login" ? t.loginDesc : t.registerDesc}</p>
            {expired && (
              <p className="form-note" role="alert">
                {status.expired}
              </p>
            )}
            <form key={auth} onSubmit={handleAuthSubmit}>
              {auth === "register" && (
                <label>
                  {t.name}
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    disabled={authLoading}
                  />
                </label>
              )}
              <label>
                {t.email}
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={authLoading}
                />
              </label>
              <PasswordField
                label={t.password}
                showLabel={t.showPassword}
                hideLabel={t.hidePassword}
                autoComplete={auth === "login" ? "current-password" : "new-password"}
                disabled={authLoading}
              />
              <button
                className="button button-primary"
                type="submit"
                disabled={authLoading}
              >
                {authLoading ? "..." : auth === "login" ? t.login : t.register}
              </button>
              {authError && (
                <p className="form-note" role="alert">
                  {authError}
                </p>
              )}
            </form>
            {auth === "login" && (
              <button
                className="google-placeholder"
                type="button"
                onClick={() => setGooglePending(true)}
              >
                {schoolCopy[language].google}
              </button>
            )}
            {googlePending && (
              <p className="form-note" role="status">
                {schoolCopy[language].pendingGoogle}
              </p>
            )}
            <div className="auth-switch">
              {auth === "login" ? t.switchRegister : t.switchLogin}{" "}
              <button
                type="button"
                onClick={() =>
                  openAuth(auth === "login" ? "register" : "login")
                }
              >
                {auth === "login" ? t.register : t.login}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

export default App;
