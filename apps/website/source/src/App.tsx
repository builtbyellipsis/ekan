import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Menu, Moon, RotateCcw, Sun, X } from 'lucide-react';
import { CaneViewer, ViewerHandle } from './experience/CaneViewer';
import { milestones, problemCopy, team } from './experience/content';
import { inr, loadModelData, ModelData, partName } from './experience/modelData';
import { VideoStory } from './experience/VideoStory';
import { EngineeringDetails } from './experience/EngineeringDetails';

type Page = 'overview' | 'problem' | 'features' | 'inside-ekan' | 'roadmap' | 'team';
const tabs: { id: Page; label: string }[] = [
  { id: 'overview', label: 'Home' }, { id: 'problem', label: 'Problem' },
  { id: 'features', label: 'Features' }, { id: 'inside-ekan', label: 'Inside Ekan' },
  { id: 'roadmap', label: 'Roadmap' }, { id: 'team', label: 'Team' },
];
function route(): Page {
  if (location.pathname.replace(/\/$/, '') === '/problem') return 'problem';
  if (location.pathname.replace(/\/$/, '') === '/engineering') return 'inside-ekan';
  const hash = location.hash.slice(1);
  if (hash === 'ekan-today') return 'roadmap';
  return tabs.find(t => t.id === hash)?.id ?? 'overview';
}
const href = (page: Page) => page === 'problem' ? '/problem' : page === 'overview' ? '/' : `/#${page}`;
export default function App() {
  const [page, setPage] = useState<Page>(route);
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('ekan-theme') ?? 'dark'; } catch { return 'dark'; } });
  const [menu, setMenu] = useState(false);
  const [feature, setFeature] = useState(1);
  const [modelData, setModelData] = useState<ModelData>();
  const [dataError, setDataError] = useState(false);
  const [mode, setMode] = useState<'cane' | 'strap'>('cane');
  const [explode, setExplode] = useState(0);
  const [cutaway, setCutaway] = useState(false);
  const [showPrices, setShowPrices] = useState(false);
  const [wiring, setWiring] = useState(false);
  const [selected, setSelected] = useState('');
  const [flow, setFlow] = useState(0);
  const [tilt, setTilt] = useState(0);
  const viewer = useRef<ViewerHandle>(null);
  const main = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try { localStorage.setItem('ekan-theme', theme); } catch { /* Preference works without storage. */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101214' : '#f2efe8');
  }, [theme]);
  useEffect(() => {
    const change = () => { setPage(route()); setMenu(false); window.scrollTo(0, 0); };
    addEventListener('popstate', change); addEventListener('hashchange', change);
    return () => { removeEventListener('popstate', change); removeEventListener('hashchange', change); };
  }, []);
  useEffect(() => { loadModelData().then(setModelData).catch(() => setDataError(true)); }, []);
  useEffect(() => { document.title = page === 'overview' ? 'EKAN — A cue for the next step' : `${tabs.find(t => t.id === page)?.label} — EKAN`; }, [page]);
  useEffect(() => {
    if (!menu) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setMenu(false); menuButton.current?.focus(); } };
    addEventListener('keydown', escape); return () => removeEventListener('keydown', escape);
  }, [menu]);
  function navigate(next: Page) {
    if (next !== page || location.pathname !== (next === 'problem' ? '/problem' : '/')) history.pushState({}, '', href(next));
    setPage(next); setMenu(false); window.scrollTo({ top: 0, behavior: 'instant' });
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }
  function selectPart(id: string) {
    setSelected(id); setFlow(0);
    if (modelData?.assembly[id]) setMode(modelData.assembly[id].zone === 'strap' ? 'strap' : 'cane');
  }
  const current = modelData?.assembly[selected];
  const availableParts = Object.values(modelData?.assembly ?? {}).filter(p => (p.zone === 'strap') === (mode === 'strap'));
  const mainPartIds = ['shaft', 'grip', 'cane_mcu', 'laser', 'haptic_motor', 'buzzer', 'cue_button', 'sos_button',
    'cane_power', 'strap_mcu', 'strap_imu', 'strap_battery', 'strap_shell', 'strap_band'];
  const mainParts = availableParts.filter(part => mainPartIds.includes(part.id) || part.id === selected);
  const features = modelData?.features ?? [];
  const currentFeature = features.find(f => f.id === (page === 'features' ? feature : flow));
  const budget = modelData?.prices.items.find(item => item.members.includes(selected));
  const showPrice = (id: string) => {
    const item = modelData?.prices.items.find(entry => entry.members.includes(id));
    return showPrices && item?.members.length === 1 ? ' · ' + inr(item.amount) : '';
  };
  const link = (id: Page, label: string, className = 'text-link') => <a className={className} href={href(id)} onClick={event => { event.preventDefault(); navigate(id); }}>{label}<ArrowRight size={17} /></a>;

  return <div className="site-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header">
      <a className="brand" href="/" aria-label="Ekan home" onClick={e => { e.preventDefault(); navigate('overview'); }}>EKAN<span aria-hidden="true">.</span></a>
      <nav className="desktop-nav" aria-label="Main navigation">{tabs.map(tab => <a key={tab.id} href={href(tab.id)} aria-current={page === tab.id ? 'page' : undefined} onClick={e => { e.preventDefault(); navigate(tab.id); }}>{tab.label}</a>)}</nav>
      <div className="header-actions">
        <button className="icon-button theme-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
        <button className="menu-button" ref={menuButton} aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu(!menu)}>{menu ? <X size={17} /> : <Menu size={17} />}<span>{menu ? 'Close' : 'Menu'}</span></button>
      </div>
    </header>
    {menu && <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile navigation">{tabs.map(tab => <a key={tab.id} href={href(tab.id)} aria-current={page === tab.id ? 'page' : undefined} onClick={e => { e.preventDefault(); navigate(tab.id); }}>{tab.label}<ArrowRight size={20} /></a>)}</nav>}

    <main id="main-content" ref={main} tabIndex={-1} className={`page page--${page}`}>
      {page === 'overview' && <section className="home-layout" aria-labelledby="home-title">
        <div className="home-copy">
          <p className="eyebrow">A little support. A little independence.</p>
          <h1 id="home-title">A cue for<br />the <em>next step.</em></h1>
          <p className="intro">A virtual assistive cane, footstrap and Android phone system for exploring walking support in Parkinson’s.</p>
          <div className="hero-actions">{link('inside-ekan', 'Meet Ekan', 'button button--solid')}{link('problem', 'The story')}</div>
          
        </div>
        <div className="home-product"><span className="product-wordmark" aria-hidden="true">EKAN</span><CaneViewer hero theme={theme} /><span className="product-caption">Familiar in the hand. Thoughtful within.</span></div>
      </section>}

      {page === 'problem' && <article className="problem-page">
        <VideoStory />
        <div className="story-heading"><p className="eyebrow">The problem</p><h1>Sometimes, a doorway<br />is <em>more than a doorway.</em></h1></div>
        <div className="story-copy">{problemCopy.map(([title, text], i) => <section key={title}><span className="problem-number">0{i + 1}</span><div><h2>{title}</h2><p>{text}</p></div></section>)}</div>
        <div className="story-end">{link('features', 'How Ekan could help', 'button button--solid')}</div>
      </article>}

      {page === 'features' && <section className="features-page" aria-labelledby="features-title">
        <div className="section-intro"><p className="eyebrow">Designed around everyday movement</p><h1 id="features-title">Features</h1><p className="intro">Small signals. <em>Considered support.</em></p></div>
        <div className="features-layout"><div className="feature-list">{features.map((f, index) => <button className={`feature-row ${feature === f.id ? 'is-active' : ''}`} key={f.id} onClick={() => setFeature(f.id)} aria-pressed={feature === f.id}><span className="feature-number">0{index + 1}</span><span><h2>{f.name}</h2><p>{f.description}</p></span></button>)}</div>
          <div className="feature-model"><CaneViewer theme={theme} mode={mode} highlights={currentFeature?.components} cutaway /><div className="feature-model-caption"><span>{currentFeature?.name}</span><button className="text-link" onClick={() => setMode(mode === 'cane' ? 'strap' : 'cane')}>{mode === 'cane' ? 'Show footstrap' : 'Show cane'}</button></div><p className="fine-print">Planned functions shown through the hardware. Firmware and clinical evaluation are still ahead.</p></div>
        </div>
      </section>}

      {page === 'inside-ekan' && <section className="inside-page" aria-labelledby="inside-title">
        <div className="section-intro inside-heading"><div><p className="eyebrow">Get to know the cane</p><h1 id="inside-title">Inside Ekan</h1></div><p>Take it apart.<br /><em>See what makes it work.</em></p></div>
        <div className="workbench"><div className="workbench-model">
          <div className="assembly-tabs" role="group" aria-label="Assembly">{(['cane', 'strap'] as const).map(m => <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setSelected(''); setFlow(0); }}>{m === 'cane' ? 'Cane' : 'Ankle strap'}</button>)}</div>
          <CaneViewer ref={viewer} theme={theme} mode={mode} explode={explode} cutaway={cutaway} wiring={wiring} selected={selected} highlights={currentFeature?.components} tilt={tilt} onSelect={selectPart} />
          <button className="icon-button reset-view" aria-label="Reset view" onClick={() => { setSelected(''); setFlow(0); setExplode(0); setCutaway(false); setWiring(false); setTilt(0); viewer.current?.reset(); }}><RotateCcw size={17} /></button>
        </div><aside className="workbench-controls" aria-label="Cane controls">
          <div className="primary-controls"><div className="control-heading"><h2>{mode === 'cane' ? 'The whole cane.' : 'In step with you.'}</h2><p>{mode === 'cane' ? 'Explore the assembly, down to the details.' : 'Independent motion sensing, linked over Bluetooth.'}</p></div>
          <label className="explode-label" htmlFor="explode"><span>Explode</span><span>{Math.round(explode * 100)}%</span></label><input id="explode" aria-label="Explode assembly" type="range" min="0" max="1" step="0.01" value={explode} onChange={e => setExplode(Number(e.target.value))} />
          <div className="toggle-row"><span>See inside</span><button role="switch" aria-checked={cutaway} aria-label="See inside" className="switch" onClick={() => setCutaway(!cutaway)} /></div>
          <div className="toggle-row"><span>Prices <small>INR</small></span><button role="switch" aria-checked={showPrices} aria-label="Show prices" className="switch" onClick={() => setShowPrices(!showPrices)} /></div></div>
          <div className="part-picker"><label htmlFor="component">Explore a part</label><div className="select-wrap"><select id="component" value={selected} onChange={e => selectPart(e.target.value)}><option value="">Whole assembly</option>{mainParts.map(p => <option key={p.id} value={p.id}>{partName(p)}{showPrice(p.id)}</option>)}</select><ChevronDown size={16} /></div>
          {dataError && <p className="fine-print">Component data couldn’t load. Reload to try again.</p>}
          {current && <div className="part-detail" aria-live="polite"><h3>{partName(current)}</h3><p>{modelData?.components[selected]?.purpose ?? 'A serviceable part of the cane’s structure and enclosure.'}</p>{modelData?.components[selected]?.terminalStatus && <p>{modelData.components[selected].terminalStatus}</p>}</div>}
          {showPrices && budget && <p className="fine-print">{budget.name} · {inr(budget.amount)} group estimate</p>}

          </div>
          <details className="more-controls"><summary>More to explore<ChevronDown size={15} /></summary><div className="advanced-content"><label htmlFor="all-components">All components</label><select id="all-components" value={selected} onChange={e => selectPart(e.target.value)}><option value="">Whole assembly</option>{availableParts.map(p => <option key={p.id} value={p.id}>{partName(p)}{showPrice(p.id)}</option>)}</select><label htmlFor="flow">Feature</label><select id="flow" value={flow} onChange={e => { const id = Number(e.target.value); setFlow(id); setSelected(''); const parts = features.find(f => f.id === id)?.components ?? []; setMode(parts.some(part => modelData?.assembly[part]?.zone === 'strap') ? 'strap' : 'cane'); }}><option value="0">All parts</option>{features.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
          <div className="toggle-row"><span>Wiring</span><button role="switch" aria-label="Show wiring" aria-checked={wiring} className="switch" onClick={() => setWiring(!wiring)} /></div>{wiring && <p className="fine-print">Mapped routes only. Wiring hides while exploded.</p>}
          <label className="explode-label" htmlFor="tilt"><span>Cane tilt</span><span>{tilt}°</span></label><input id="tilt" type="range" min="-18" max="18" value={tilt} onChange={e => setTilt(Number(e.target.value))} />
          <div className="view-presets" role="group" aria-label="Camera view">{['Front', 'Side', 'Top'].map(v => <button key={v} onClick={() => viewer.current?.view(v.toLowerCase())}>{v}</button>)}</div></div></details>
          <p className="fine-print model-note">Design under development. Fit, power, and performance need physical testing.</p>
        </aside></div>
        {modelData && <EngineeringDetails data={modelData} selected={selected} selectPart={selectPart} /> }
      </section>}

      {page === 'roadmap' && <section className="roadmap-page" aria-labelledby="roadmap-title"><div className="section-intro"><p className="eyebrow">One step at a time</p><h1 id="roadmap-title">Roadmap</h1></div><div className="roadmap"><svg className="road" viewBox="0 0 1000 1020" preserveAspectRatio="none" aria-hidden="true"><path className="road-edge" d="M 500 -40 C 500 40 650 50 650 130 S 350 220 350 330 S 650 420 650 530 S 350 620 350 730 S 500 850 500 1060" /><path className="road-asphalt" d="M 500 -40 C 500 40 650 50 650 130 S 350 220 350 330 S 650 420 650 530 S 350 620 350 730 S 500 850 500 1060" /><path className="road-dashes" d="M 500 -40 C 500 40 650 50 650 130 S 350 220 350 330 S 650 420 650 530 S 350 620 350 730 S 500 850 500 1060" /></svg><ol>{milestones.map(([title, text, state], i) => <li key={title} className={`road-stop road-stop--${i + 1} ${i === 1 ? 'is-current' : ''}`}><span className="road-pin">{i === 0 ? <Check size={16} /> : `0${i + 1}`}</span><article><span className="road-state">{state}</span><h2>{title}</h2><p>{text}</p></article></li>)}</ol></div></section>}

      {page === 'team' && <section className="team-page" aria-labelledby="team-title"><div className="section-intro"><p className="eyebrow">Team Ellipsis</p><h1 id="team-title">Team</h1><p className="intro">Different disciplines.<br /><em>A shared next step.</em></p></div><div className="team-cards">{team.map(([name, role, contribution, image], i) => <article key={name} className="team-card" tabIndex={0}><img src={image} alt={name} /><div className="team-card-copy"><span className="member-number">0{i + 1}</span><h2>{name}</h2><p>{role}</p><div className="member-contribution">{contribution}</div></div></article>)}</div><div className="team-signoff"><span className="ellipsis" aria-hidden="true">···</span><p>Made with care.<br />For the steps that matter.</p></div></section>}
    </main>
    <footer className="site-footer"><a href="/" onClick={e => { e.preventDefault(); navigate('overview'); }}>Ekan by <span>Team Ellipsis.</span></a><span>A cue for the next step.</span></footer>
  </div>;
}
