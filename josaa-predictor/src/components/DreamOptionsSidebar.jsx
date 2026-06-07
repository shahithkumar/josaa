import { memo } from 'react';
import { Star, TrendingUp, Flame, ArrowRight } from 'lucide-react';

const DreamOptionsSidebar = memo(({ filteredData, selectedRow, setSelectedRowKey, rank }) => {
  // Get dream options — where safetyMargin < 0 (rank is worse than cutoff)
  // but within a reasonable stretch (e.g., up to 8000 rank gap)
  const dreamOptions = filteredData
    .filter(row => row.safetyMargin < 0 && row.safetyMargin > -8000)
    .sort((a, b) => b.safetyMargin - a.safetyMargin) // closest dreams first
    .slice(0, 8);

  const getStretchLabel = (margin) => {
    const gap = Math.abs(margin);
    if (gap < 1000) return { label: 'Very Close', color: '#f97316', bg: '#fff7ed' };
    if (gap < 3000) return { label: 'Reachable', color: '#ea580c', bg: '#ffedd5' };
    return { label: 'Stretch', color: '#b91c1c', bg: '#fee2e2' };
  };

  return (
    <aside className="dream-sidebar" aria-label="Dream Options Panel">
      <div className="dream-sidebar-header">
        <div className="dream-sidebar-icon">
          <Star size={14} />
        </div>
        <div>
          <h3 className="dream-sidebar-title">Dream Options</h3>
          <p className="dream-sidebar-sub">Aspirational picks near your rank</p>
        </div>
      </div>

      {dreamOptions.length === 0 ? (
        <div className="dream-sidebar-empty">
          <Flame size={28} style={{ color: 'rgba(249,115,22,0.3)' }} />
          <p>No dream options found in this filter. Switch to <strong>Dream Options</strong> tab or widen filters.</p>
        </div>
      ) : (
        <div className="dream-list">
          {dreamOptions.map((row, i) => {
            const rowKey = `${row.institute}-${row.program}-${row.quota}-${row.round}`;
            const isSelected = selectedRow &&
              `${selectedRow.institute}-${selectedRow.program}-${selectedRow.quota}-${selectedRow.round}` === rowKey;
            const stretch = getStretchLabel(row.safetyMargin);
            const gap = Math.abs(row.safetyMargin);

            return (
              <button
                key={rowKey}
                className={`dream-item ${isSelected ? 'dream-item-active' : ''}`}
                onClick={() => setSelectedRowKey(rowKey)}
                aria-label={`${row.institute} - ${row.program}`}
              >
                <div className="dream-item-rank">#{i + 1}</div>
                <div className="dream-item-body">
                  <div className="dream-item-inst">{row.institute}</div>
                  <div className="dream-item-prog">{row.program}</div>
                  <div className="dream-item-meta">
                    <span className="dream-stretch-tag" style={{ color: stretch.color, background: stretch.bg }}>
                      <TrendingUp size={9} />
                      {stretch.label}
                    </span>
                    <span className="dream-gap">
                      {gap.toLocaleString()} rank gap
                    </span>
                  </div>
                </div>
                <ArrowRight size={12} className="dream-item-arrow" />
              </button>
            );
          })}
        </div>
      )}

      <div className="dream-sidebar-footer">
        <p>💡 Dream options need rank improvement or lucky rounds. Always lock an eligible choice first!</p>
      </div>
    </aside>
  );
});

DreamOptionsSidebar.displayName = 'DreamOptionsSidebar';

export default DreamOptionsSidebar;
