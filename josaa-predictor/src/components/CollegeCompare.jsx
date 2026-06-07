import { useState, useEffect, useRef } from 'react';
import { GitCompare, ChevronDown, Search, Sparkles, TrendingUp, TrendingDown, Minus, RotateCcw, AlertCircle } from 'lucide-react';

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const GROQ_MODEL = 'llama-3.1-8b-instant';

/* ── Searchable Dropdown ─────────────────────────────────────────── */
function SearchDropdown({ placeholder, value, onSelect, fetchOptions, disabled }) {
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  // Display text: selected value or typed query
  const displayValue = value || query;

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const load = async (q) => {
    setLoading(true);
    try {
      const results = await fetchOptions(q);
      setOptions(results);
      setOpen(true);
    } catch { setOptions([]); }
    setLoading(false);
  };

  const handleInput = (e) => {
    const v = e.target.value;
    setQuery(v);
    if (value) onSelect(''); // clear selection if typing again
    if (v.length >= 1) load(v);
    else { setOptions([]); setOpen(false); }
  };

  const handleFocus = () => { if (!value && query.length >= 1) load(query); else if (!value) load(''); };

  const handleSelect = (opt) => {
    onSelect(opt);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="sdd-wrap" ref={ref}>
      <div className={`sdd-trigger ${disabled ? 'sdd-disabled' : ''} ${value ? 'sdd-has-value' : ''}`}>
        <Search size={13} className="sdd-icon" />
        <input
          className="sdd-input"
          placeholder={placeholder}
          value={value || query}
          onChange={handleInput}
          onFocus={handleFocus}
          disabled={disabled}
          autoComplete="off"
        />
        {loading && <span className="sdd-spinner" />}
        {value && !disabled && (
          <button className="sdd-clear" onClick={() => { onSelect(''); setQuery(''); }} aria-label="Clear">×</button>
        )}
        <ChevronDown size={13} className={`sdd-chevron ${open ? 'sdd-chevron-open' : ''}`} />
      </div>
      {open && options.length > 0 && (
        <ul className="sdd-list" role="listbox">
          {options.map((opt, i) => (
            <li key={i} className="sdd-item" role="option" onClick={() => handleSelect(opt)}>
              {opt}
            </li>
          ))}
        </ul>
      )}
      {open && !loading && options.length === 0 && (
        <div className="sdd-empty">No results found</div>
      )}
    </div>
  );
}

/* ── Compare Slot Card ───────────────────────────────────────────── */
function SlotCard({ label, color, institute, program, onInstituteChange, onProgramChange, data }) {
  const fetchInstitutes = async (q) => {
    const res = await fetch(`/api/institutes?q=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    const d = await res.json();
    return d.institutes || [];
  };

  const fetchPrograms = async (q) => {
    const res = await fetch(`/api/programs?institute=${encodeURIComponent(institute)}&q=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    const d = await res.json();
    return d.programs || [];
  };

  return (
    <div className={`slot-card slot-${color}`}>
      <div className="slot-label-row">
        <span className={`slot-badge slot-badge-${color}`}>{label}</span>
        {data && <span className="slot-cutoff-badge">Cutoff: {data.predCutoff2026?.toLocaleString()}</span>}
      </div>

      <div className="slot-fields">
        <div className="slot-field-group">
          <label className="slot-field-label">🏛 College / Institute</label>
          <SearchDropdown
            placeholder="Type to search colleges..."
            value={institute}
            onSelect={onInstituteChange}
            fetchOptions={fetchInstitutes}
          />
        </div>

        <div className="slot-field-group">
          <label className="slot-field-label">📚 Branch / Program</label>
          <SearchDropdown
            placeholder={institute ? 'Select a branch...' : 'Select college first'}
            value={program}
            onSelect={onProgramChange}
            fetchOptions={fetchPrograms}
            disabled={!institute}
          />
        </div>
      </div>

      {data && (
        <div className="slot-data-preview">
          <div className="slot-data-row">
            <span className="slot-data-label">Category</span>
            <span className="slot-data-val">{data.category}</span>
          </div>
          <div className="slot-data-row">
            <span className="slot-data-label">Quota</span>
            <span className="slot-data-val">{data.quota}</span>
          </div>
          <div className="slot-data-row">
            <span className="slot-data-label">2026 Pred. Rank</span>
            <span className="slot-data-val slot-data-accent">{data.predCutoff2026?.toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Trend indicator helper ──────────────────────────────────────── */
function Trend({ aVal, bVal }) {
  if (aVal == null || bVal == null) return null;
  if (aVal < bVal) return <TrendingUp size={14} className="trend-better" title="Lower rank = harder to get = more competitive" />;
  if (aVal > bVal) return <TrendingDown size={14} className="trend-worse" />;
  return <Minus size={14} className="trend-equal" />;
}

/* ── Main Component ──────────────────────────────────────────────── */
export default function CollegeCompare() {
  const [instA, setInstA] = useState('');
  const [progA, setProgA] = useState('');
  const [instB, setInstB] = useState('');
  const [progB, setProgB] = useState('');
  const [category, setCategory] = useState('OPEN');
  const [gender, setGender] = useState('Gender-Neutral');

  const [compareData, setCompareData] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState('');

  const [aiAnalysis, setAiAnalysis] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStreaming, setAiStreaming] = useState(false);

  const canCompare = instA && progA && instB && progB;

  // Auto-fetch compare data when both slots are filled
  useEffect(() => {
    if (!canCompare) { setCompareData(null); setAiAnalysis(''); return; }
    setCompareLoading(true);
    setCompareError('');
    setAiAnalysis('');

    const params = new URLSearchParams({
      institute_a: instA, program_a: progA,
      institute_b: instB, program_b: progB,
      category, gender
    });

    fetch(`/api/compare-info?${params}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => { setCompareData(d); setCompareLoading(false); })
      .catch(() => { setCompareError('Could not load comparison data.'); setCompareLoading(false); });
  }, [instA, progA, instB, progB, category, gender]);

  const handleReset = () => {
    setInstA(''); setProgA('');
    setInstB(''); setProgB('');
    setCompareData(null);
    setAiAnalysis('');
    setCompareError('');
  };

  const getAiAnalysis = async () => {
    if (!compareData) return;
    setAiLoading(true);
    setAiAnalysis('');

    const a = compareData.a;
    const b = compareData.b;

    // Build history strings
    const histStr = (h) => h ? Object.entries(h).map(([y, v]) => `${y}: ${v.toLocaleString()}`).join(', ') : 'No data';

    const prompt = `You are India's top JEE counsellor and career expert. A student is comparing two engineering programs. Give an EXPERT, DETAILED, and HONEST analysis.

═══════════════════════════════════════
OPTION A: ${a?.institute}
Branch: ${a?.program}
Predicted 2026 Cutoff: ${a?.predCutoff2026?.toLocaleString() ?? 'N/A'}
Historical Cutoffs: ${histStr(a?.history)}
Category: ${a?.category} | Quota: ${a?.quota}
═══════════════════════════════════════
OPTION B: ${b?.institute}
Branch: ${b?.program}
Predicted 2026 Cutoff: ${b?.predCutoff2026?.toLocaleString() ?? 'N/A'}
Historical Cutoffs: ${histStr(b?.history)}
Category: ${b?.category} | Quota: ${b?.quota}
═══════════════════════════════════════

Provide a comprehensive analysis in this EXACT format:

## 🏛 College Reputation & Ranking
Compare both institutes — NIRF ranking, reputation, location, infrastructure.

## 📚 Branch Analysis: Is It Worth It?
For EACH branch individually:
- What does this field offer? (CS, ECE, Mechanical etc.)
- Current industry demand and future scope (2024–2030 outlook)
- Average salary package (on-campus & off-campus)
- Top recruiters for this branch at this college
- Higher education potential (MS/MBA/GATE)

## ⚔️ Head-to-Head Comparison
| Factor | Option A | Option B |
|--------|----------|----------|
| Admission Difficulty | ... | ... |
| Avg Package | ... | ... |
| Industry Demand | ... | ... |
| Research Opportunities | ... | ... |
| Campus Life | ... | ... |

## 🎯 My Recommendation
Give a CLEAR, DIRECT recommendation — which one to pick and exactly WHY. Consider both the branch and the college together. Don't be vague. Be decisive.

## 💡 Pro Tips
2-3 actionable tips for the student (e.g., prepare for campus placements, GATE prep, specific certifications).

Keep the tone encouraging, honest, and expert. Use real data where you know it.`;

    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            {
              role: 'system',
              content: 'You are India\'s most trusted JEE/JoSAA college counsellor with 20 years of experience. You know every NIT, IIIT, GFTI inside out — their placements, culture, alumni network, branch-wise packages. Be direct, data-driven, and genuinely helpful.'
            },
            { role: 'user', content: prompt }
          ],
          max_tokens: 1200,
          temperature: 0.7,
        }),
      });

      if (!res.ok) throw new Error(`Groq API error ${res.status}`);
      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content || 'Could not generate analysis.';
      setAiAnalysis(reply);
    } catch (e) {
      setAiAnalysis('❌ AI analysis unavailable. Check your connection and try again.');
    }
    setAiLoading(false);
  };

  // Rich structured markdown renderer — each ## becomes a styled card
  const renderMarkdown = (text) => {
    // Split into sections by ## headers
    const sections = [];
    let current = null;
    text.split('\n').forEach(line => {
      if (line.startsWith('## ')) {
        if (current) sections.push(current);
        current = { heading: line.slice(3).trim(), lines: [] };
      } else if (current) {
        current.lines.push(line);
      } else {
        // content before first heading
        sections.push({ heading: null, lines: [line] });
      }
    });
    if (current) sections.push(current);

    const renderLines = (lines) => {
      // group table rows together
      const elements = [];
      let tableRows = [];
      let inTable = false;

      const flushTable = () => {
        if (tableRows.length === 0) return;
        const headers = tableRows[0];
        const body = tableRows.slice(2); // skip separator row
        elements.push(
          <div key={`tbl-${elements.length}`} className="ai-rich-table">
            <div className="ai-rich-table-head">
              {headers.map((h, i) => <span key={i} className="ai-rich-th">{h}</span>)}
            </div>
            {body.map((row, ri) => (
              <div key={ri} className={`ai-rich-tr ${ri % 2 === 0 ? 'ai-rich-tr-even' : ''}`}>
                {row.map((cell, ci) => (
                  <span key={ci} className={`ai-rich-td ${ci === 0 ? 'ai-rich-td-label' : ''}`}>{cell}</span>
                ))}
              </div>
            ))}
          </div>
        );
        tableRows = [];
        inTable = false;
      };

      lines.forEach((line, i) => {
        if (line.startsWith('|')) {
          inTable = true;
          const cells = line.split('|').filter(c => c.trim() !== '').map(c => c.trim());
          tableRows.push(cells);
        } else {
          if (inTable) flushTable();
          if (line.startsWith('- ') || line.startsWith('* ')) {
            elements.push(<div key={i} className="ai-rich-bullet"><span className="ai-rich-bullet-dot">▸</span><span>{line.slice(2)}</span></div>);
          } else if (line.startsWith('### ')) {
            elements.push(<p key={i} className="ai-rich-subhead">{line.slice(4)}</p>);
          } else if (line.trim() === '') {
            elements.push(<div key={i} className="ai-rich-spacer" />);
          } else {
            elements.push(<p key={i} className="ai-rich-p">{line}</p>);
          }
        }
      });
      if (inTable) flushTable();
      return elements;
    };

    // Section icon + color map
    const sectionMeta = (heading) => {
      const h = heading?.toLowerCase() || '';
      if (h.includes('college') || h.includes('reputation') || h.includes('ranking'))
        return { emoji: '🏛', color: '#6366f1', bg: '#eef2ff', border: '#c7d2fe' };
      if (h.includes('branch') || h.includes('worth'))
        return { emoji: '📚', color: '#0ea5e9', bg: '#f0f9ff', border: '#bae6fd' };
      if (h.includes('head') || h.includes('comparison') || h.includes('vs'))
        return { emoji: '⚔️', color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe' };
      if (h.includes('recommend'))
        return { emoji: '🎯', color: '#f97316', bg: '#fff7ed', border: '#fed7aa' };
      if (h.includes('pro') || h.includes('tip'))
        return { emoji: '💡', color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0' };
      return { emoji: '📋', color: '#71717a', bg: '#f9f9f9', border: '#e4e4e7' };
    };

    return (
      <div className="ai-rich-sections">
        {sections.map((sec, si) => {
          if (!sec.heading) return <div key={si}>{renderLines(sec.lines)}</div>;
          const meta = sectionMeta(sec.heading);
          const isRecommend = sec.heading.toLowerCase().includes('recommend');
          return (
            <div
              key={si}
              className={`ai-rich-card ${isRecommend ? 'ai-rich-card-recommend' : ''}`}
              style={{ '--section-color': meta.color, '--section-bg': meta.bg, '--section-border': meta.border }}
            >
              <div className="ai-rich-card-header">
                <span className="ai-rich-card-emoji">{meta.emoji}</span>
                <span className="ai-rich-card-title">{sec.heading.replace(/^[^a-zA-Z]+/, '').trim()}</span>
              </div>
              <div className="ai-rich-card-body">
                {renderLines(sec.lines)}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="compare-page">
      {/* Header */}
      <div className="compare-header">
        <div className="compare-header-icon-wrap">
          <GitCompare size={20} />
        </div>
        <div>
          <h2 className="compare-title">AI Branch Comparison</h2>
          <p className="compare-subtitle">Select two college + branch combos — AI gives you a deep career & admission analysis</p>
        </div>
        {(instA || instB) && (
          <button className="cmp-reset-btn" onClick={handleReset}>
            <RotateCcw size={13} /> Reset
          </button>
        )}
      </div>

      {/* Global filters row */}
      <div className="cmp-filters-row">
        <div className="cmp-filter-group">
          <label className="cmp-filter-label">Category</label>
          <select className="cmp-filter-select" value={category} onChange={e => setCategory(e.target.value)}>
            {['OPEN', 'OBC-NCL', 'SC', 'ST', 'EWS'].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="cmp-filter-group">
          <label className="cmp-filter-label">Gender</label>
          <select className="cmp-filter-select" value={gender} onChange={e => setGender(e.target.value)}>
            <option>Gender-Neutral</option>
            <option>Female-Only (including Supernumerary)</option>
          </select>
        </div>
      </div>

      {/* Slot Cards */}
      <div className="cmp-slots-row">
        <SlotCard
          label="Option A" color="a"
          institute={instA} program={progA}
          onInstituteChange={(v) => { setInstA(v); setProgA(''); }}
          onProgramChange={setProgA}
          data={compareData?.a}
        />

        <div className="cmp-vs-center">
          <div className="cmp-vs-circle">VS</div>
        </div>

        <SlotCard
          label="Option B" color="b"
          institute={instB} program={progB}
          onInstituteChange={(v) => { setInstB(v); setProgB(''); }}
          onProgramChange={setProgB}
          data={compareData?.b}
        />
      </div>

      {/* Loading state */}
      {compareLoading && (
        <div className="cmp-loading">
          <span className="cmp-loading-spinner" />
          Fetching cutoff data...
        </div>
      )}

      {compareError && (
        <div className="cmp-error">
          <AlertCircle size={14} /> {compareError}
        </div>
      )}

      {/* Quick Stats comparison */}
      {compareData && !compareLoading && (
        <div className="cmp-stats-card">
          <div className="cmp-stats-header">
            <span className="cmp-stats-title">📊 Quick Stats</span>
          </div>
          <div className="cmp-stats-grid">
            {[
              { label: '2026 Predicted Cutoff', a: compareData.a?.predCutoff2026?.toLocaleString(), b: compareData.b?.predCutoff2026?.toLocaleString(), hint: 'Lower = harder to get in', aNum: compareData.a?.predCutoff2026, bNum: compareData.b?.predCutoff2026, lowerBetter: false },
              ...Object.entries(compareData.a?.history || {}).map(([year, aVal]) => ({
                label: `${year} Actual Cutoff`,
                a: aVal?.toLocaleString(),
                b: compareData.b?.history?.[year]?.toLocaleString() ?? '—',
                aNum: aVal,
                bNum: compareData.b?.history?.[year],
                lowerBetter: false
              }))
            ].map((row, i) => {
              const aWins = row.aNum != null && row.bNum != null && (row.lowerBetter ? row.aNum < row.bNum : row.aNum > row.bNum);
              const bWins = row.aNum != null && row.bNum != null && (row.lowerBetter ? row.bNum < row.aNum : row.bNum > row.aNum);
              return (
                <div key={i} className="cmp-stats-row">
                  <span className={`cmp-stats-val ${aWins ? 'cmp-val-win' : bWins ? 'cmp-val-lose' : ''}`}>{row.a ?? '—'}</span>
                  <span className="cmp-stats-label">{row.label}</span>
                  <span className={`cmp-stats-val cmp-stats-val-b ${bWins ? 'cmp-val-win' : aWins ? 'cmp-val-lose' : ''}`}>{row.b ?? '—'}</span>
                </div>
              );
            })}
          </div>
          <div className="cmp-stats-names">
            <span className="cmp-stats-name-a">{compareData.a?.program?.slice(0, 35)}</span>
            <span className="cmp-stats-name-b">{compareData.b?.program?.slice(0, 35)}</span>
          </div>
        </div>
      )}

      {/* AI Analysis CTA */}
      {compareData && !compareLoading && (
        <div className="cmp-ai-cta">
          <button
            className="cmp-ai-analyze-btn"
            onClick={getAiAnalysis}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <><span className="cmp-ai-spinner" /> Analysing with AI...</>
            ) : (
              <><Sparkles size={16} /> Get AI Career & Branch Analysis</>
            )}
          </button>
          <p className="cmp-ai-cta-hint">AI will analyse branch value, career prospects, salary, placements &amp; give a recommendation</p>
        </div>
      )}

      {/* AI Analysis Output */}
      {aiAnalysis && (
        <div className="cmp-ai-output">
          <div className="cmp-ai-output-header">
            <Sparkles size={15} className="cmp-ai-output-icon" />
            AI Expert Analysis — Career, Branch &amp; Admission Guide
          </div>
          <div className="cmp-ai-output-body">
            {renderMarkdown(aiAnalysis)}
          </div>
        </div>
      )}

      {/* Empty hint */}
      {!canCompare && !instA && !instB && (
        <div className="cmp-hint-banner">
          <div className="cmp-hint-steps">
            <div className="cmp-hint-step"><span className="cmp-hint-num">1</span>Select a college for Option A</div>
            <div className="cmp-hint-arrow">→</div>
            <div className="cmp-hint-step"><span className="cmp-hint-num">2</span>Pick its branch</div>
            <div className="cmp-hint-arrow">→</div>
            <div className="cmp-hint-step"><span className="cmp-hint-num">3</span>Do the same for Option B</div>
            <div className="cmp-hint-arrow">→</div>
            <div className="cmp-hint-step"><span className="cmp-hint-num">4</span>Get AI analysis</div>
          </div>
        </div>
      )}
    </div>
  );
}
