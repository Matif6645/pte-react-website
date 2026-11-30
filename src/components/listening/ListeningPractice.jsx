import { useState } from "react";
import "./ListeningPractice.css";

// ==========================================
// LISTENING QUESTION TYPES AND ICON COLOURS
// Keys are UI identifiers, not assumed database values.
// ==========================================
const TYPES = [
  ["sst", "Summarize Spoken Text", "SST", "#7653e3", "#eee7ff"],
  ["mcma", "Multiple Choice, Multiple Answers", "MCMA", "#2563eb", "#e2efff"],
  ["fib", "Fill in the Blanks", "FIB", "#059669", "#dff6eb"],
  ["hcs", "Highlight Correct Summary", "HCS", "#c66b00", "#fff0d5"],
  ["mcsa", "Multiple Choice, Single Answer", "MCSA", "#c21878", "#fce4f3"],
  ["smw", "Select Missing Word", "SMW", "#087fa5", "#e0f5fc"],
  ["hiw", "Highlight Incorrect Words", "HIW", "#dc354e", "#ffe6e9"],
  ["wfd", "Write From Dictation", "WFD", "#6940cf", "#eee7ff"],
];

// ==========================================
// CUSTOM SVG ICONS — no extra package required
// ==========================================
function Icon({ name, className }) {
  const paths = {
    sst: <><rect x="3" y="2" width="15" height="20" rx="2"/><path d="M7 7h7M7 11h5M7 15h3M15 14v4m3-7v10m3-7v4"/></>,
    mcma: <>{[4,11,18].map(y=><g key={y}><rect x="2" y={y-2} width="5" height="5" rx="1"/><path d={`M3 ${y}l1 1 2-2M11 ${y}h10`}/></g>)}</>,
    fib: <><path d="M2 9l3-7 3 7M3 7h4M16 2v7h4a2 2 0 0 0 0-4h-4M11 9h3M2 16h6m8 0h6M2 21h20"/><rect x="9" y="13" width="6" height="6" rx="1" strokeDasharray="2 2"/></>,
    hcs: <><rect x="3" y="2" width="15" height="20" rx="2"/><path d="M6 6h9M6 10h9M6 14h5"/><circle cx="18" cy="18" r="5" fill="white"/><path d="m15.5 18 1.5 1.5 3-3"/></>,
    mcsa: <>{[4,12,20].map(y=><g key={y}><circle cx="5" cy={y} r="3"/><path d={`M11 ${y}h10`}/></g>)}<circle cx="5" cy="12" r="1.2" fill="currentColor"/></>,
    smw: <><path d="M2 7v2m4-5v8m4-10v12m4-10v8m4-5v2m4-1v1"/><rect x="3" y="17" width="18" height="5" rx="1" strokeDasharray="2 2"/></>,
    hiw: <><path d="M3 4h18M3 9h18M3 14h9M3 19h9m4-5 6 6m0-6-6 6"/></>,
    wfd: <><rect x="2" y="7" width="20" height="15" rx="2"/><path d="M6 11h1m4 0h1m4 0h2M6 15h1m4 0h1m4 0h2M7 19h10M9 3v1m3-2v3m3-2v1"/></>,
    headphones: <><path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/></>,
    repeat: <><path d="M20 7H7a4 4 0 0 0-4 4m13-8 4 4-4 4M4 17h13a4 4 0 0 0 4-4m-13 8-4-4 4-4"/></>,
    layers: <><path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/></>,
    chart: <><path d="M4 21V12m8 9V7m8 14V2" strokeWidth="4"/></>,
    arrow: <><path d="M3 12h17m-6-6 6 6-6 6"/></>,
    clock: <><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></>,
    star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>,
  };
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

// ==========================================
// LISTENING HOME PAGE
// statsByType: { sst: { total, real, completed, recent, repeated, favourites }, ... }
// onSelect(typeKey, filter): connect to your existing question navigation.
// Missing statistics remain unknown rather than displaying invented counts.
// ==========================================
export default function ListeningPractice({ statsByType = {}, onSelect }) {
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const tabs = [["all", "All Questions (8)", "layers"], ["recent", "Recently Added", "clock"], ["repeated", "Most Repeated", "repeat"], ["favourites", "Favourites", "star"]];
  const sum = field => TYPES.every(([id]) => Number.isFinite(statsByType[id]?.[field])) ? TYPES.reduce((n,[id]) => n + statsByType[id][field], 0) : null;
  const total = sum("total"), real = sum("real"), completed = sum("completed");
  const progress = (done, count) => Number.isFinite(done) && Number.isFinite(count) ? (count > 0 ? Math.max(0, Math.min(100, Math.round(done / count * 100))) : 0) : null;
  const format = n => Number.isFinite(n) ? n.toLocaleString() : "—";
  const visible = filter === "all" ? TYPES : TYPES.filter(([id]) => statsByType[id]?.[filter] > 0).sort((a,b) => statsByType[b[0]][filter] - statsByType[a[0]][filter]);
  const overall = progress(completed, total);
  const start = id => {
    if (onSelect) onSelect(id, filter);
    else setNotice("Connect the onSelect callback to your existing listening question navigation.");
  };

  return (
    <section className="lp-page">
      {/* Page header — existing dashboard header and sidebar stay outside */}
      <div className="lp-breadcrumb">Practice Tests <span>›</span> Listening</div>
      <header className="lp-hero">
        <div className="lp-brand-icon"><Icon name="hcs"/><span><Icon name="repeat"/></span></div>
        <div className="lp-hero-copy"><h1>Real Exam Questions Bank</h1><h2><Icon name="headphones"/> Listening Practice</h2><p>Practise frequently reported PTE exam questions and build your confidence.</p></div>
        <div className="lp-hero-art" aria-hidden="true"><Icon name="headphones"/><div className="lp-art-paper"><Icon name="hcs"/><span><Icon name="repeat"/></span></div></div>
      </header>

      {/* Summary statistics — supplied by the parent */}
      <div className="lp-stats">
        {[["layers",8,"Question Types"],["sst",total,"Total Questions"],["repeat",real,"Real Exam Questions"],["chart",overall === null ? null : `${overall}%`,"Your Progress"]].map(([icon,value,label])=>(
          <div className="lp-stat" key={label}><Icon name={icon}/><div><strong>{typeof value === "string" ? value : format(value)}</strong><span>{label}</span></div></div>
        ))}
      </div>

      {/* Question filters — no mock counts */}
      <nav className="lp-tabs" aria-label="Listening question filters">
        {tabs.map(([id,label,icon])=><button type="button" key={id} aria-pressed={filter === id} className={filter === id ? "lp-active" : ""} onClick={()=>{setFilter(id);setNotice("");}}><Icon name={icon}/>{label}</button>)}
      </nav>
      {notice && <p className="lp-notice" role="status">{notice}</p>}

      {/* Eight responsive question cards */}
      <div className="lp-grid">
        {visible.map(([id,title,short,accent,tint])=>{
          const data = statsByType[id] || {};
          const percent = progress(data.completed,data.total);
          return <article className="lp-card" key={id} style={{"--lp-accent":accent,"--lp-tint":tint}}>
            <div className="lp-card-top"><div className="lp-question-icon"><Icon name={id}/></div><div><h3>{title}</h3><span className="lp-short">{short}</span>{data.real > 0 && <span className="lp-real">Real Exam</span>}</div></div>
            <div className="lp-count"><Icon name="sst"/><strong>{format(data.total)}</strong> Questions</div>
            <div className="lp-count"><Icon name="repeat"/><strong>{format(data.real)}</strong> Real Exam</div>
            <div className="lp-progress"><div className="lp-track" role="progressbar" aria-label={`${title} completion`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent ?? undefined}><div style={{width:`${percent ?? 0}%`}}/></div><strong>{percent === null ? "—" : `${percent}%`}</strong></div>
            <button className="lp-practice" type="button" onClick={()=>start(id)}>Practice Now <Icon name="arrow"/></button>
          </article>;
        })}
      </div>
      {!visible.length && <p className="lp-notice">{Object.keys(statsByType).length ? "No matching question types." : "Question statistics are not connected yet."}</p>}
    </section>
  );
}
