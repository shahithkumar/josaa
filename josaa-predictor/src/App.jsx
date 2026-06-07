import { useState, useEffect, useCallback, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import Navbar from './components/Navbar';
import SidebarFilters from './components/SidebarFilters';
import KpiCards from './components/KpiCards';
import ResultsTable from './components/ResultsTable';
import TrendChart from './components/TrendChart';
import CollegeCompare from './components/CollegeCompare';
import AICounsellor from './components/AICounsellor';
import DreamOptionsSidebar from './components/DreamOptionsSidebar';
import './App.css';

function PredictorTab() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [apiLoading, setApiLoading] = useState(false);

  const [filterOptions, setFilterOptions] = useState({ categories: [], genders: [], quotas: [], rounds: [] });
  const [rankInput, setRankInput] = useState('15000');
  const [rank, setRank] = useState(15000);
  const [category, setCategory] = useState('OPEN');
  const [gender, setGender] = useState('Gender-Neutral');
  const [quota, setQuota] = useState([]);
  const [round, setRound] = useState('All');
  const [matchType, setMatchType] = useState('eligible');
  const [searchInstInput, setSearchInstInput] = useState('');
  const [searchInst, setSearchInst] = useState('');
  const [searchProgInput, setSearchProgInput] = useState('');
  const [searchProg, setSearchProg] = useState('');

  const [filteredData, setFilteredData] = useState([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [kpis, setKpis] = useState({ eligible: 0, dream: 0, safest: 'N/A', closest: 'N/A' });
  const [selectedRowKey, setSelectedRowKey] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [accuracyInsight, setAccuracyInsight] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setRank(Math.max(1, parseInt(rankInput) || 0)), 350);
    return () => clearTimeout(timer);
  }, [rankInput]);

  useEffect(() => {
    const timer = setTimeout(() => setSearchInst(searchInstInput), 350);
    return () => clearTimeout(timer);
  }, [searchInstInput]);

  useEffect(() => {
    const timer = setTimeout(() => setSearchProg(searchProgInput), 350);
    return () => clearTimeout(timer);
  }, [searchProgInput]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/filters')
      .then(res => { if (!res.ok) throw new Error(); return res.json(); })
      .then(data => {
        if (!mounted) return;
        setFilterOptions(data);
        if (data.categories.includes('OPEN')) setCategory('OPEN');
        if (data.quotas.length > 0) setQuota(data.quotas);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setError('Failed to connect to backend server. Make sure backend.py is running.');
        setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (loading) return;
    let mounted = true;
    const apiLoadingTimer = setTimeout(() => { if (mounted) setApiLoading(true); }, 0);
    const params = new URLSearchParams({ rank: rank.toString(), category, gender, quota: quota.join(','), round, matchType, searchInst, searchProg });
    fetch(`/api/predict?${params.toString()}`)
      .then(res => { if (!res.ok) throw new Error(); return res.json(); })
      .then(data => {
        if (!mounted) return;
        if (document.startViewTransition) {
          document.startViewTransition(() => {
            setFilteredData(data.results); setTotalMatches(data.totalMatches); setKpis(data.kpis); setApiLoading(false);
          });
        } else {
          setFilteredData(data.results); setTotalMatches(data.totalMatches); setKpis(data.kpis); setApiLoading(false);
        }
      })
      .catch(() => { if (mounted) setApiLoading(false); });
    return () => { mounted = false; clearTimeout(apiLoadingTimer); };
  }, [loading, rank, category, gender, quota, round, matchType, searchInst, searchProg]);

  const selectedRow = useMemo(() => {
    if (filteredData.length === 0) return null;
    if (selectedRowKey) {
      const found = filteredData.find(r => `${r.institute}-${r.program}-${r.quota}-${r.round}` === selectedRowKey);
      if (found) return found;
    }
    return filteredData[0];
  }, [filteredData, selectedRowKey]);

  useEffect(() => {
    if (!selectedRow) { setChartData([]); setAccuracyInsight(null); return; }
    let mounted = true;
    const params = new URLSearchParams({
      institute: selectedRow.institute, program: selectedRow.program, quota: selectedRow.quota,
      category: selectedRow.category, gender: selectedRow.gender, round: selectedRow.round,
      predCutoff: selectedRow.predCutoff.toString()
    });
    fetch(`/api/trend?${params.toString()}`)
      .then(res => { if (!res.ok) throw new Error(); return res.json(); })
      .then(data => { if (!mounted) return; setChartData(data.chartData); setAccuracyInsight(data.accuracyInsight); })
      .catch(() => {});
    return () => { mounted = false; };
  }, [selectedRow]);

  const handleQuotaToggle = useCallback((q) => {
    setQuota(prev => prev.includes(q) ? prev.filter(item => item !== q) : [...prev, q]);
  }, []);

  if (loading) {
    return (
      <div className="loader-container">
        <Loader2 className="animate-spin text-accent" size={48} aria-hidden="true" />
        <h2>Loading JOSAA Predictor...</h2>
        <p>Connecting to backend API</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <h2>⚠️ Connection Error</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()} className="btn-retry">Retry Connection</button>
      </div>
    );
  }

  return (
    <div className="app-container" id="predictor">
      <nav className="app-nav" aria-label="Dashboard Navigation">
        <div className="nav-left">
          <div className="logo-symbol" title="Predictor Logo"></div>
          <span className="nav-brand">josaa-analytics</span>
          <span className="nav-separator">/</span>
          <span className="project-name">predictor-2026</span>
        </div>
        <div className="nav-right">
          <div className="status-badge">
            <span className="status-dot"></span>
            Production Active
          </div>
        </div>
      </nav>

      <header className="app-header">
        <h1>JoSAA Choice Predictor 2026</h1>
        <p className="subtitle">Instant Rank-to-College matching &amp; machine learning cutoff forecasts for Non-IITs</p>
      </header>

      <div className="dashboard-grid">
        <SidebarFilters
          filterOptions={filterOptions}
          rankInput={rankInput} setRankInput={setRankInput}
          category={category} setCategory={setCategory}
          gender={gender} setGender={setGender}
          round={round} setRound={setRound}
          quota={quota} handleQuotaToggle={handleQuotaToggle}
          searchInstInput={searchInstInput} setSearchInstInput={setSearchInstInput}
          searchProgInput={searchProgInput} setSearchProgInput={setSearchProgInput}
        />
        <main className="main-content">
          <KpiCards kpis={kpis} />
          <div className="predictor-with-dream">
            <div className="split-view">
              <ResultsTable
                apiLoading={apiLoading} matchType={matchType} setMatchType={setMatchType}
                filteredData={filteredData} totalMatches={totalMatches}
                selectedRow={selectedRow} setSelectedRowKey={setSelectedRowKey}
              />
              <TrendChart selectedRow={selectedRow} chartData={chartData} accuracyInsight={accuracyInsight} rank={rank} />
            </div>
            <DreamOptionsSidebar
              filteredData={filteredData}
              selectedRow={selectedRow}
              setSelectedRowKey={setSelectedRowKey}
              rank={rank}
            />
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('predictor');

  return (
    <div className="dashboard-backdrop-wrapper">
      {/* Background organic curves */}
      <div className="bg-curve bg-curve-1" aria-hidden="true"></div>
      <div className="bg-curve bg-curve-2" aria-hidden="true"></div>
      <div className="bg-curve bg-curve-3" aria-hidden="true"></div>

      {/* Floating Outline Shapes */}
      <div className="bg-shapes" aria-hidden="true">
        <div className="bg-shape bg-shape-triangle-1"></div>
        <div className="bg-shape bg-shape-square-1"></div>
        <div className="bg-shape bg-shape-circle-1"></div>
        <div className="bg-shape bg-shape-triangle-2"></div>
        <div className="bg-shape bg-shape-square-2"></div>
      </div>

      {/* Vercel-style Sticky Navbar */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Page Content */}
      <div className="page-content-wrap">
        {activeTab === 'predictor' && <PredictorTab />}
        {activeTab === 'compare' && <CollegeCompare />}
        {activeTab === 'counsellor' && <AICounsellor />}
      </div>
    </div>
  );
}

export default App;
