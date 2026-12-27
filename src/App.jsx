import { useEffect, useState } from "react";
import {
  ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays,
  Check, ChevronDown, ChevronLeft, ChevronRight, Download, Dumbbell, Flower2,
  HeartPulse, KeyRound, LogOut, MapPin, Menu, Moon, ParkingSquare, Play,
  Send, ShieldCheck, Sun, Trees, UserPlus, Waves, Wrench, X,
} from "lucide-react";
import { demoContent, gallery } from "./data.js";

const navItems = [
  ["About", "about"], ["Amenities", "amenities"], ["Life at Solacia", "gallery"],
  ["Community", "community"], ["Contact", "contact"],
];
const iconMap = { fitness: Dumbbell, pool: Waves, garden: Trees, club: Flower2, parking: ParkingSquare, play: Play };
const contactIconMap = { shield: ShieldCheck, wrench: Wrench, heart: HeartPulse };

function SectionEyebrow({ children }) {
  return <p className="eyebrow"><span />{children}</p>;
}

function BrandMark({ className = "brand-mark" }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path d="M16 27V15" />
        <path d="M16 20C9.8 20 6 16 6 9c6.5 0 10 3.8 10 11Z" />
        <path d="M16 16C16 9.5 20 5 27 5c0 6.5-4 11-11 11Z" />
      </svg>
    </span>
  );
}

function App() {
  const [content, setContent] = useState(demoContent);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(-1);
  const [formStatus, setFormStatus] = useState({ state: "idle", message: "" });
  const [form, setForm] = useState({ name: "", email: "", subject: "General enquiry", message: "" });
  const [apiAvailable, setApiAvailable] = useState(false);
  const [theme, setTheme] = useState(() => window.localStorage.getItem("solacia-theme") === "dark" ? "dark" : "light");
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState(null);
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", inviteCode: "", whatsappPhone: "", whatsappOptIn: false });
  const [authStatus, setAuthStatus] = useState({ state: "idle", message: "" });
  const [notices, setNotices] = useState([]);
  const [noticesStatus, setNoticesStatus] = useState({ state: "idle", message: "" });
  const [noticeComposerOpen, setNoticeComposerOpen] = useState(false);
  const [noticeForm, setNoticeForm] = useState({ category: "Community update", title: "", summary: "" });
  const [noticeStatus, setNoticeStatus] = useState({ state: "idle", message: "" });
  const [residentInvite, setResidentInvite] = useState("");

  useEffect(() => {
    fetch("/api/content")
      .then((response) => {
        if (!response.ok) throw new Error("The public content service is unavailable.");
        return response.json();
      })
      .then((data) => {
        setContent((current) => ({ ...current, ...data }));
        setApiAvailable(true);
      })
      .catch(() => setApiAvailable(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then(async (response) => {
        if (!response.ok) throw new Error("Member sign-in is unavailable right now.");
        return response.json();
      })
      .then(({ user }) => {
        if (!cancelled) setAuthUser(user);
      })
      .catch(() => {
        if (!cancelled) setAuthUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthReady(true);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!authUser) {
      setNotices([]);
      setNoticesStatus({ state: "idle", message: "" });
      return undefined;
    }
    let cancelled = false;
    setNoticesStatus({ state: "loading", message: "" });
    fetch("/api/notices")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Notices could not be loaded.");
        return result;
      })
      .then(({ notices: residentNotices }) => {
        if (!cancelled) {
          setNotices(residentNotices);
          setNoticesStatus({ state: "loaded", message: "" });
        }
      })
      .catch((error) => {
        if (!cancelled) setNoticesStatus({ state: "error", message: error.message });
      });
    return () => { cancelled = true; };
  }, [authUser]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("solacia-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!authMode) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setAuthMode(null);
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.classList.add("no-scroll");
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("no-scroll");
    };
  }, [authMode]);

  useEffect(() => {
    if (activeImage < 0) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setActiveImage(-1);
      if (event.key === "ArrowRight") setActiveImage((index) => (index + 1) % gallery.length);
      if (event.key === "ArrowLeft") setActiveImage((index) => (index - 1 + gallery.length) % gallery.length);
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.classList.add("no-scroll");
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("no-scroll");
    };
  }, [activeImage]);

  const closeMenu = () => setMenuOpen(false);
  const onFormChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const onAuthFormChange = (event) => {
    const { name, value, type, checked } = event.target;
    setAuthForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };
  const openAuth = (mode) => {
    setAuthStatus({ state: "idle", message: "" });
    setAuthMode(mode);
  };
  const handleNoticeAccess = () => {
    if (!authUser) {
      openAuth("login");
      return;
    }
    document.getElementById("notices")?.scrollIntoView({ behavior: "smooth" });
  };
  const submitAuth = async (event) => {
    event.preventDefault();
    setAuthStatus({ state: "sending", message: "" });
    const isSignup = authMode === "signup";
    const payload = isSignup
      ? { ...authForm }
      : { email: authForm.email, password: authForm.password };
    try {
      const response = await fetch(isSignup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Resident access could not be confirmed.");
      setAuthUser(result.user);
      setAuthMode(null);
      setAuthForm({ name: "", email: "", password: "", inviteCode: "", whatsappPhone: "", whatsappOptIn: false });
      document.getElementById("notices")?.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      setAuthStatus({ state: "error", message: error.message || "Could not reach the resident sign-in service." });
    }
  };
  const signOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setAuthUser(null);
      setNotices([]);
      setAuthMode(null);
    }
  };
  const onNoticeFormChange = (event) => setNoticeForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submitNotice = async (event) => {
    event.preventDefault();
    setNoticeStatus({ state: "sending", message: "" });
    try {
      const response = await fetch("/api/admin/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(noticeForm),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The notice could not be published.");
      setNotices((current) => [result.notice, ...current]);
      setNoticeForm({ category: "Community update", title: "", summary: "" });
      setNoticeComposerOpen(false);
      const notificationMessage = result.notifications.status === "queued"
        ? `WhatsApp alerts queued for ${result.notifications.recipients} opted-in resident(s).`
        : result.notifications.status === "not_configured"
          ? "Notice published. WhatsApp settings are not configured, so no alerts were sent."
          : "Notice published. No residents have opted in to WhatsApp alerts yet.";
      setNoticeStatus({ state: "sent", message: notificationMessage });
    } catch (error) {
      setNoticeStatus({ state: "error", message: error.message || "The notice could not be published." });
    }
  };
  const createResidentInvite = async () => {
    setNoticeStatus({ state: "sending", message: "" });
    setResidentInvite("");
    try {
      const response = await fetch("/api/admin/invites", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "An invitation could not be created.");
      setResidentInvite(result.code);
      setNoticeStatus({ state: "sent", message: "One-time resident invitation created. Share it privately; it is shown only once." });
    } catch (error) {
      setNoticeStatus({ state: "error", message: error.message || "An invitation could not be created." });
    }
  };
  const copyResidentInvite = async () => {
    try {
      await navigator.clipboard.writeText(residentInvite);
      setNoticeStatus({ state: "sent", message: "Invitation code copied. Share it only with the intended resident." });
    } catch {
      setNoticeStatus({ state: "error", message: "Could not copy automatically. Select and copy the invitation code." });
    }
  };
  const submitEnquiry = async (event) => {
    event.preventDefault();
    setFormStatus({ state: "sending", message: "" });
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your message could not be sent.");
      setFormStatus({ state: "sent", message: "Thank you. Your enquiry has been received." });
      setForm({ name: "", email: "", subject: "General enquiry", message: "" });
    } catch (error) {
      setFormStatus({ state: "error", message: error.message || "Could not reach the enquiry service. Please try again later." });
    }
  };

  return (
    <>
      <div className="announcement">
        <span className="announcement-label"><span className="announcement-dot" />NEW COMMUNITY NOTICE</span>
        <div className="announcement-ticker" aria-label="Community notices are available to signed-in residents">
          <span className="announcement-ticker-track" aria-hidden="true">COMMUNITY UPDATES · A CLOSER LOOK AT LIFE AT SOLACIA · COMMUNITY UPDATES · A CLOSER LOOK AT LIFE AT SOLACIA ·&nbsp;</span>
        </div>
        <button type="button" className="announcement-view" onClick={handleNoticeAccess}>
          {authUser ? "View notice board" : authReady ? "Resident sign in" : "Resident access"} <ArrowUpRight size={14} />
        </button>
      </div>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Solacia home" onClick={closeMenu}>
          <BrandMark />
          <span className="brand-name">Solacia<span>ROW HOUSE COMMUNITY</span></span>
        </a>
        <div className="header-right">
          <nav className={menuOpen ? "main-nav nav-open" : "main-nav"} aria-label="Main navigation">
            {navItems.map(([label, id]) => <a key={id} href={`#${id}`} onClick={closeMenu}>{label}</a>)}
            <a className="nav-cta" href="#contact" onClick={closeMenu}>Get in touch <ArrowUpRight size={15} /></a>
          </nav>
          <button className="menu-toggle" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <button className="theme-toggle" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-image" role="img" aria-label="Solacia Row House community entrance" />
          <div className="hero-shade" />
          <div className="hero-copy">
            <SectionEyebrow>A GREENER WAY TO COME HOME</SectionEyebrow>
            <h1>A home in<br /><em>green luxury.</em></h1>
            <p>A considered lifestyle, shaped around green, comfort and community.</p>
            <a className="button button-light" href="#about">Discover Solacia <ArrowDownRight size={17} /></a>
          </div>
          <div className="hero-caption"><span>01 / 05</span><span>THE SOLACIA COMMUNITY</span><span>01</span></div>
          <div className="hero-stamp"><BrandMark className="brand-stamp-mark" /><span>A COMMUNITY<br />TO CALL HOME</span></div>
        </section>

        <section className="intro section-pad" id="about">
          <div className="intro-label"><SectionEyebrow>A NOTE FROM HOME</SectionEyebrow><span className="intro-index">01 — ABOUT</span></div>
          <div className="intro-content">
            <h2>A more<br />considered<br /><em>way to live.</em></h2>
            <div className="intro-description">
              <p className="lead">Solacia is a neighbourhood shaped around a simple idea: home should feel like more than four walls.</p>
              <p>Here, quiet mornings, familiar hellos and the little rituals of community come together. Explore the shared spaces, stay close to what’s happening and find the details that make this place yours.</p>
              <p className="story-placeholder"><strong>Our story, still being written.</strong> Add the society’s verified founding year, milestones and community history here.</p>
              <a className="text-link" href="#community">A closer look at community life <ArrowRight size={16} /></a>
            </div>
          </div>
          <div className="intro-foot"><span>EST. WITH CARE</span><span>AN OPEN INVITATION TO FEEL AT HOME</span></div>
        </section>

        <section className="highlights">
          <div className="highlights-image" />
          <div className="highlights-panel">
            <SectionEyebrow>THE GOOD THINGS, CLOSE BY</SectionEyebrow>
            <h2>Green spaces.<br /><em>Peace of mind.</em></h2>
            <p>A little green, a little movement, a lot of reasons to step outside. Find your own rhythm in the shared places around you.</p>
            <div className="highlight-stats">
              <div><span className="stat-icon"><Trees size={19} /></span><span>Green corners</span><small>FOR A BREATH OF FRESH AIR</small></div>
              <div><span className="stat-icon"><HeartPulse size={19} /></span><span>Everyday wellness</span><small>YOUR PACE, YOUR PLACE</small></div>
              <div><span className="stat-icon"><Bell size={19} /></span><span>Neighbourhood life</span><small>ALWAYS SOMETHING TO SHARE</small></div>
            </div>
            <a className="text-link" href="#amenities">Explore the amenities <ArrowRight size={16} /></a>
          </div>
        </section>

        <section className="amenities section-pad" id="amenities">
          <div className="section-heading">
            <div><SectionEyebrow>THE SHARED SPACES</SectionEyebrow><h2>Amenities for a<br /><em>life well lived.</em></h2></div>
            <p>Small pleasures, right around the corner. Take a look at the places that make room for a fuller kind of living.</p>
          </div>
          <div className="amenity-grid">
            {content.amenities.map((amenity, index) => {
              const Icon = iconMap[amenity.icon] || Flower2;
              return <article className="amenity-card" key={amenity.name}>
                <div className="amenity-photo"><img src={amenity.photo} alt="" loading="lazy" /><span className="amenity-icon"><Icon size={18} /></span><span className="amenity-number">0{index + 1}</span></div>
                <div className="amenity-copy"><h3>{amenity.name}</h3><p>{amenity.detail}</p><ArrowUpRight size={16} /></div>
              </article>;
            })}
          </div>
          <p className="sample-note">Amenity imagery and descriptions are illustrative. Please confirm available facilities and timings with the committee.</p>
        </section>

        <section className="gallery-section" id="gallery">
          <div className="gallery-heading section-pad">
            <div><SectionEyebrow>A FEEL FOR THE PLACE</SectionEyebrow><h2>The Solacia<br /><em>lifestyle.</em></h2></div>
            <p>A glimpse of the spaces and little in-between moments that make a neighbourhood feel like yours.</p>
          </div>
          <div className="gallery-grid">
            {gallery.map((image, index) => <button type="button" className={`gallery-item ${image.className}`} key={image.src} onClick={() => setActiveImage(index)} aria-label={`View image: ${image.caption}`}>
              <img src={image.src} alt={image.alt} loading="lazy" />
              <span className="gallery-caption">{image.caption}<span><ArrowUpRight size={15} /></span></span>
            </button>)}
          </div>
          <p className="sample-note">The entrance photograph is from Solacia; other images are illustrative stock photography and should be replaced with approved community photos.</p>
          <div className="gallery-foot"><span>THE SOLACIA JOURNAL</span><span>IMAGES 01 — 05</span></div>
        </section>

        <section className="community section-pad" id="community">
          <div className="community-intro">
            <SectionEyebrow>A COMMUNITY IN GOOD COMPANY</SectionEyebrow>
            <h2>A connected<br /><em>community.</em></h2>
            <p>The little updates, the upcoming get-togethers and the practical details—all in one place.</p>
            <a className="text-link" href="#downloads">Visit the download centre <ArrowRight size={16} /></a>
          </div>
          <div className="community-content">
            <div className="content-block" id="notices">
              <div className="content-title"><div><span className="content-icon"><Bell size={17} /></span><h3>Notice board</h3></div><span className="demo-tag">{authUser ? "RESIDENT ACCESS" : "MEMBERS ONLY"}</span></div>
              {!authUser ? (
                <div className="notice-gate">
                  <span className="gate-icon"><KeyRound size={22} /></span>
                  <div><h4>For the people who call Solacia home.</h4><p>Community notices are shared privately with registered residents. Sign in or use a committee invitation to join.</p>
                    <div className="gate-actions"><button className="button button-dark" type="button" onClick={() => openAuth("login")}>Resident sign in <ArrowRight size={16} /></button><button className="text-link" type="button" onClick={() => openAuth("signup")}>Create resident account <ArrowUpRight size={15} /></button></div>
                  </div>
                  <span className="gate-lock"><KeyRound size={18} /></span>
                </div>
              ) : (
                <div className="member-notice-area">
                  {authUser.role === "admin" && <div className="admin-tools">
                    <div className="admin-tools-heading"><div><span className="notice-category">COMMITTEE ADMIN</span><h4>Resident notice tools</h4></div><span className="admin-badge"><ShieldCheck size={14} /> ADMIN</span></div>
                    <div className="admin-actions">
                      <button className="button button-dark" type="button" onClick={() => { setNoticeComposerOpen((open) => !open); setNoticeStatus({ state: "idle", message: "" }); }}><Bell size={15} /> {noticeComposerOpen ? "Close composer" : "Write a notice"}</button>
                      <button className="button button-outline" type="button" onClick={createResidentInvite} disabled={noticeStatus.state === "sending"}><UserPlus size={15} /> Create resident invite</button>
                    </div>
                    {residentInvite && <div className="invite-code"><span><small>ONE-TIME RESIDENT INVITE</small><code>{residentInvite}</code></span><button type="button" onClick={copyResidentInvite} aria-label="Copy resident invitation"><Check size={16} /> Copy</button></div>}
                    {noticeComposerOpen && <form className="notice-composer" onSubmit={submitNotice}>
                      <label>Notice type<select name="category" value={noticeForm.category} onChange={onNoticeFormChange}><option>Community update</option><option>Maintenance</option><option>Safety</option><option>Event</option><option>Important circular</option></select></label>
                      <label>Headline<input name="title" value={noticeForm.title} onChange={onNoticeFormChange} placeholder="A clear, useful headline" required minLength={4} maxLength={160} /></label>
                      <label>Details<textarea name="summary" value={noticeForm.summary} onChange={onNoticeFormChange} placeholder="Share the key details residents need to know." required minLength={10} maxLength={1000} rows="4" /></label>
                      <div className="composer-footer"><span><Bell size={14} /> WhatsApp alerts go only to residents who opted in.</span><button className="button button-dark" type="submit" disabled={noticeStatus.state === "sending"}>{noticeStatus.state === "sending" ? "Publishing…" : "Publish notice"} <Send size={15} /></button></div>
                    </form>}
                    {noticeStatus.message && <p className={`notice-feedback ${noticeStatus.state}`} aria-live="polite">{noticeStatus.message}</p>}
                  </div>}
                  <div className="resident-board-head"><span>COMMUNITY CIRCULARS</span><div><span className="resident-greeting">Welcome, {authUser.name.split(" ")[0]}</span><button type="button" className="sign-out-button" onClick={signOut}><LogOut size={14} /> Sign out</button></div></div>
                  {noticesStatus.state === "loading" && <p className="notice-load-state">Loading the resident notice board…</p>}
                  {noticesStatus.state === "error" && <p className="notice-load-state error" role="alert">{noticesStatus.message}</p>}
                  {noticesStatus.state === "loaded" && notices.length === 0 && <div className="notice-empty"><Bell size={19} /><p>There are no current notices. Check back here for committee updates.</p></div>}
                  {noticesStatus.state === "loaded" && <div className="notice-list">
                    {notices.map((notice) => <article className="notice-item" key={notice.id}>
                      <span className="notice-date">{notice.date}</span><div><span className="notice-category">{notice.category}</span><h4>{notice.title}</h4><p>{notice.summary}</p></div><ArrowUpRight className="notice-arrow" size={17} />
                    </article>)}
                  </div>}
                  {authUser.role !== "admin" && <button className="sign-out-button resident-signout" type="button" onClick={signOut}><LogOut size={14} /> Sign out of resident access</button>}
                </div>
              )}
            </div>
            <div className="content-block events-block" id="events">
              <div className="content-title"><div><span className="content-icon"><CalendarDays size={17} /></span><h3>On the calendar</h3></div><span className="demo-tag">SAMPLE EVENTS</span></div>
              <div className="event-list">
                {content.events.map((event) => <article className="event-item" key={event.id}>
                  <div className="event-date"><span>{event.month}</span><strong>{event.day}</strong></div><div className="event-info"><span className="notice-category">{event.type} · {event.year}</span><h4>{event.title}</h4><p>{event.time} <span>·</span> {event.location}</p></div><ArrowUpRight className="notice-arrow" size={17} />
                </article>)}
              </div>
            </div>
          </div>
        </section>

        <section className="committee section-pad">
          <div className="section-heading">
            <div><SectionEyebrow>THE PEOPLE WHO HELP</SectionEyebrow><h2>Peace of mind.<br /><em>In good hands.</em></h2></div>
            <p>Meet the committee that helps keep community life thoughtful, welcoming and running smoothly.</p>
          </div>
          <div className="committee-grid">
            {content.committee.map((member) => <article className="committee-card" key={member.role}>
              <div className="member-monogram">{member.initials}</div><span className="notice-category">COMMUNITY COMMITTEE</span><h3>{member.name}</h3><p>{member.role}</p><small>{member.note}</small>
            </article>)}
          </div>
          <p className="sample-note">Committee names and roles are sample placeholders until verified by the society.</p>
        </section>

        <section className="contacts-section" id="contacts">
          <div className="contacts-copy">
            <SectionEyebrow>A HELPING HAND, CLOSE BY</SectionEyebrow>
            <h2>Here for your<br /><em>peace of mind.</em></h2>
            <p>For day-to-day help, a little guidance or an urgent community matter, start with the right contact.</p>
            <span className="demo-tag">SAMPLE CONTACT DETAILS — PLEASE VERIFY</span>
          </div>
          <div className="contact-cards">
            {content.contacts.map((contact) => {
              const Icon = contactIconMap[contact.icon] || ShieldCheck;
              return <article className="contact-card" key={contact.title}>
                <span className="contact-icon"><Icon size={19} /></span><div><h3>{contact.title}</h3><p>{contact.subtitle}</p><a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}<ArrowUpRight size={14} /></a></div>
              </article>;
            })}
          </div>
        </section>

        <section className="downloads section-pad" id="downloads">
          <div className="downloads-heading"><div><SectionEyebrow>THE PRACTICAL DETAILS</SectionEyebrow><h2>Everything for a<br /><em>well-run home.</em></h2></div><p>Find a quick reference or take a form with you. These sample documents are ready to download and customise.</p></div>
          <div className="download-list">
            {content.downloads.map((item) => <a className="download-item" href={item.file} download key={item.title}>
              <span className="download-icon"><Download size={18} /></span><span className="download-text"><strong>{item.title}</strong><small>{item.description}</small></span><span className="download-type">{item.type}</span><ArrowDown size={16} className="download-arrow" />
            </a>)}
          </div>
        </section>

        <section className="contact-section section-pad" id="contact">
          <div className="contact-main">
            <div className="contact-copy">
              <SectionEyebrow>LET'S START A CONVERSATION</SectionEyebrow>
              <h2>Find your way<br /><em>home.</em></h2>
              <p>Have a question, a suggestion or a note for the committee? Leave us a message and we’ll be in touch.</p>
              <div className="location-card">
                <span className="location-icon"><MapPin size={17} /></span><div><strong>Solacia Row House</strong><p>Society address to be confirmed</p><a href="https://maps.app.goo.gl/nddmNjnbW5AZhrrj6" target="_blank" rel="noreferrer">Open in Google Maps <ArrowUpRight size={14} /></a></div>
              </div>
              <div className="map-frame"><iframe title="Demo Google Maps search for Solacia Row House" src="https://maps.google.com/maps?q=Solacia%20Row%20House&t=&z=12&ie=UTF8&iwloc=&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
              <p className="map-note">Demo map search only; please replace with the verified society address and pin.</p>
            </div>
            <form className="enquiry-form" onSubmit={submitEnquiry}>
              <span className="form-heading">SEND A NOTE</span>
              <label>Your name<input type="text" name="name" placeholder="How should we address you?" value={form.name} onChange={onFormChange} autoComplete="name" required minLength={2} maxLength={100} /></label>
              <label>Email address<input type="email" name="email" placeholder="you@example.com" value={form.email} onChange={onFormChange} autoComplete="email" required maxLength={254} /></label>
              <label>What is this about?<span className="select-wrap"><select name="subject" value={form.subject} onChange={onFormChange}><option>General enquiry</option><option>Facilities</option><option>Community event</option><option>Committee contact</option><option>Other</option></select><ChevronDown size={16} /></span></label>
              <label>Your message<textarea name="message" placeholder="Tell us a little more..." value={form.message} onChange={onFormChange} rows="4" required minLength={10} maxLength={3000} /></label>
              <button className="button button-dark" type="submit" disabled={formStatus.state === "sending"}>{formStatus.state === "sending" ? "Sending…" : "Send your enquiry"} {formStatus.state === "sent" ? <Check size={16} /> : <ArrowRight size={16} />}</button>
              <p className={`form-status ${formStatus.state}`} aria-live="polite">{formStatus.message || (apiAvailable ? "Your enquiry will be stored for committee follow-up." : "Enquiry service unavailable. Start the API and configure its PostgreSQL connection to send a message.")}</p>
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top"><a className="brand footer-brand" href="#home"><BrandMark /><span className="brand-name">Solacia<span>ROW HOUSE COMMUNITY</span></span></a><p>A place to belong.<br />A community to call home.</p><a className="back-top" href="#home">BACK TO THE TOP <ArrowUpRight size={14} /></a></div>
        <div className="footer-bottom"><span>© 2026 SOLACIA ROW HOUSE COMMUNITY</span><span>MADE FOR THE NEIGHBOURHOOD</span><span className="footer-links"><a href="#notices">Notices</a><a href="#events">Events</a><a href="#contacts">Important contacts</a><a href="#downloads">Downloads</a></span></div>
        <p className="footer-disclaimer">Community details, contacts, events and committee information on this preview are illustrative sample content. Please verify and update before publishing.</p>
      </footer>

      {authMode && <div className="auth-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthMode(null); }}>
        <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <button className="auth-close" type="button" onClick={() => setAuthMode(null)} aria-label="Close resident access"><X size={19} /></button>
          <a className="brand auth-brand" href="#home" onClick={() => setAuthMode(null)}><BrandMark /><span className="brand-name">Solacia<span>RESIDENT COMMUNITY</span></span></a>
          <SectionEyebrow>YOUR NEIGHBOURHOOD, A LITTLE CLOSER</SectionEyebrow>
          <h2 id="auth-title">{authMode === "signup" ? "Welcome home." : "Good to have you back."}</h2>
          <p className="auth-intro">{authMode === "signup" ? "Create a private resident account using a one-time invitation from your committee." : "Sign in to read the latest community notices."}</p>
          <div className="auth-tabs" role="tablist" aria-label="Resident access">
            <button type="button" role="tab" aria-selected={authMode === "login"} className={authMode === "login" ? "active" : ""} onClick={() => { setAuthMode("login"); setAuthStatus({ state: "idle", message: "" }); }}>Sign in</button>
            <button type="button" role="tab" aria-selected={authMode === "signup"} className={authMode === "signup" ? "active" : ""} onClick={() => { setAuthMode("signup"); setAuthStatus({ state: "idle", message: "" }); }}>Create account</button>
          </div>
          <form className="auth-form" onSubmit={submitAuth}>
            {authMode === "signup" && <>
              <label>Full name<input name="name" type="text" autoComplete="name" value={authForm.name} onChange={onAuthFormChange} placeholder="Your name" required minLength={2} maxLength={100} /></label>
            </>}
            <label>Email address<input name="email" type="email" autoComplete="email" value={authForm.email} onChange={onAuthFormChange} placeholder="you@example.com" required maxLength={254} /></label>
            {authMode === "signup" && <>
              <label>Committee invitation code<input name="inviteCode" type="text" autoComplete="off" value={authForm.inviteCode} onChange={onAuthFormChange} placeholder="Enter your one-time code" required minLength={12} maxLength={100} /></label>
              <label>WhatsApp number <span className="optional-label">OPTIONAL</span><input name="whatsappPhone" type="tel" autoComplete="tel" inputMode="tel" value={authForm.whatsappPhone} onChange={onAuthFormChange} placeholder="+91 98765 43210" maxLength={24} /><small>Use international format if you opt in to alerts.</small></label>
            </>}
            <label>Password<input name="password" type="password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} value={authForm.password} onChange={onAuthFormChange} placeholder={authMode === "signup" ? "At least 10 characters" : "Your password"} required minLength={10} maxLength={128} /></label>
            {authMode === "signup" && <label className="whatsapp-consent"><input name="whatsappOptIn" type="checkbox" checked={authForm.whatsappOptIn} onChange={onAuthFormChange} /><span>Yes, I agree to receive community notice alerts on WhatsApp at the number above. This is optional; only opted-in numbers receive alerts.</span></label>}
            {authStatus.message && <p className="auth-error" role="alert">{authStatus.message}</p>}
            <button className="button button-dark auth-submit" type="submit" disabled={authStatus.state === "sending"}>{authStatus.state === "sending" ? "Please wait…" : authMode === "signup" ? "Create resident account" : "Sign in to notices"} <ArrowRight size={16} /></button>
          </form>
          <p className="auth-privacy"><KeyRound size={14} /> Resident-only access. WhatsApp alerts are sent only to residents who opt in.</p>
        </section>
      </div>}

      {activeImage >= 0 && <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo gallery" onClick={() => setActiveImage(-1)}>
        <button className="lightbox-close" onClick={() => setActiveImage(-1)} aria-label="Close gallery"><X size={24} /></button>
        <button className="lightbox-nav lightbox-prev" aria-label="Previous image" onClick={(event) => { event.stopPropagation(); setActiveImage((activeImage - 1 + gallery.length) % gallery.length); }}><ChevronLeft size={28} /></button>
        <figure onClick={(event) => event.stopPropagation()}><img src={gallery[activeImage].src} alt={gallery[activeImage].alt} /><figcaption>{gallery[activeImage].caption}<span>0{activeImage + 1} / 0{gallery.length}</span></figcaption></figure>
        <button className="lightbox-nav lightbox-next" aria-label="Next image" onClick={(event) => { event.stopPropagation(); setActiveImage((activeImage + 1) % gallery.length); }}><ChevronRight size={28} /></button>
      </div>}
    </>
  );
}

export default App;
