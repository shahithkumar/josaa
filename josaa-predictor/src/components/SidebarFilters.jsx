import { memo, useState, useEffect } from 'react';
import { SlidersHorizontal, Search, Hash, Tag, User, Layers, ChevronDown, ChevronUp } from 'lucide-react';

const SidebarFilters = memo(({
  filterOptions,
  rankInput,
  setRankInput,
  category,
  setCategory,
  gender,
  setGender,
  round,
  setRound,
  quota,
  handleQuotaToggle,
  searchInstInput,
  setSearchInstInput,
  searchProgInput,
  setSearchProgInput
}) => {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (window.innerWidth <= 768) {
      setCollapsed(true);
    }
  }, []);

  return (
    <aside className="sidebar-card" aria-label="Filters Panel">
      <div className="sidebar-header" style={{ cursor: 'pointer' }} onClick={() => setCollapsed(v => !v)}>
        <SlidersHorizontal size={18} aria-hidden="true" />
        <h2 style={{ flex: 1 }}>Filters &amp; Inputs</h2>
        <span className="sidebar-collapse-toggle" aria-label={collapsed ? 'Expand filters' : 'Collapse filters'}>
          {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </span>
      </div>

      {!collapsed && (
        <>
          <div className="sidebar-section-title">Rank &amp; Profile</div>

          <div className="form-group">
            <label htmlFor="rankInput" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Hash size={11} aria-hidden="true" />
              JEE Mains Rank
            </label>
            <input 
              id="rankInput"
              type="number" 
              value={rankInput} 
              onChange={(e) => setRankInput(e.target.value)}
              min="1"
              placeholder="e.g. 15000"
              aria-label="Enter your JEE Mains Rank"
            />
          </div>

          <div className="form-group">
            <label htmlFor="categorySelect" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Tag size={11} aria-hidden="true" />
              Seat Category
            </label>
            <select 
              id="categorySelect"
              value={category} 
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Select Seat Category"
            >
              {filterOptions.categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="genderSelect" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={11} aria-hidden="true" />
              Gender Preference
            </label>
            <select 
              id="genderSelect"
              value={gender} 
              onChange={(e) => setGender(e.target.value)}
              aria-label="Select Gender Preference"
            >
              {filterOptions.genders.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div className="sidebar-section-title">Counseling Details</div>

          <div className="form-group">
            <label htmlFor="roundSelect" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Layers size={11} aria-hidden="true" />
              Counseling Round
            </label>
            <select 
              id="roundSelect"
              value={round} 
              onChange={(e) => setRound(e.target.value)}
              aria-label="Select Counseling Round"
            >
              <option value="All">All Rounds</option>
              {filterOptions.rounds.map(r => (
                <option key={r} value={r}>Round {r}</option>
              ))}
            </select>
          </div>

          <div className="form-group" role="group" aria-labelledby="quotaLabel">
            <label id="quotaLabel" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Layers size={11} aria-hidden="true" />
              Quotas
            </label>
            <div className="quota-checkbox-grid">
              {filterOptions.quotas.map(q => (
                <button 
                  key={q} 
                  type="button"
                  className={`quota-chip ${quota.includes(q) ? 'active' : ''}`}
                  onClick={() => handleQuotaToggle(q)}
                  aria-pressed={quota.includes(q)}
                  aria-label={`Toggle ${q} quota`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar-section-title">Quick Search</div>

          <div className="form-group">
            <label htmlFor="searchInstInput" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Search size={11} aria-hidden="true" />
              Search Institute
            </label>
            <div className="search-input-wrapper">
              <Search size={12} className="search-icon" aria-hidden="true" />
              <input 
                id="searchInstInput"
                type="text" 
                placeholder="e.g. NIT Trichy" 
                value={searchInstInput}
                onChange={(e) => setSearchInstInput(e.target.value)}
                aria-label="Search Institute"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="searchProgInput" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Search size={11} aria-hidden="true" />
              Search Program
            </label>
            <div className="search-input-wrapper">
              <Search size={12} className="search-icon" aria-hidden="true" />
              <input 
                id="searchProgInput"
                type="text" 
                placeholder="e.g. Computer Science" 
                value={searchProgInput}
                onChange={(e) => setSearchProgInput(e.target.value)}
                aria-label="Search Program"
              />
            </div>
          </div>
        </>
      )}
    </aside>
  );
});

SidebarFilters.displayName = 'SidebarFilters';

export default SidebarFilters;
