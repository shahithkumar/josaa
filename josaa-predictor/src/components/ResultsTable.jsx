import { memo, useCallback } from 'react';
import { Award, Loader2, HelpCircle, Download, Info } from 'lucide-react';

const ResultsTable = memo(({
  apiLoading,
  matchType,
  setMatchType,
  filteredData,
  totalMatches,
  selectedRow,
  setSelectedRowKey
}) => {

  const handleMatchTypeChange = useCallback((newType) => {
    if (newType === matchType) return;
    
    // Smooth transitions for data switching
    if (document.startViewTransition) {
      document.startViewTransition(() => {
        setMatchType(newType);
      });
    } else {
      setMatchType(newType);
    }
  }, [matchType, setMatchType]);

  const getSafetyBadgeStyle = (margin) => {
    if (margin < 0) return 'badge-dream';
    if (margin < 2000) return 'badge-close';
    return 'badge-safe';
  };

  // PDF Download handler
  const handleDownloadPDF = useCallback(() => {
    // Build printable HTML
    const rows = filteredData.map(row => {
      const margin = row.safetyMargin >= 0 ? `+${row.safetyMargin.toLocaleString()}` : row.safetyMargin.toLocaleString();
      const category = row.safetyMargin < 0 ? 'Dream' : row.safetyMargin < 2000 ? 'Close' : 'Safe';
      return `
        <tr>
          <td>${row.institute}</td>
          <td>${row.program}</td>
          <td>${row.quota}</td>
          <td>Round ${row.round}</td>
          <td style="text-align:right">${Math.round(row.predCutoff).toLocaleString()}</td>
          <td style="text-align:right">${margin} (${category})</td>
        </tr>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>JoSAA Predictor Results 2026</title>
        <style>
          body { font-family: Arial, sans-serif; color: #111; padding: 24px; }
          h1 { font-size: 20px; color: #ea580c; margin-bottom: 4px; }
          p { font-size: 13px; color: #555; margin: 0 0 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #ea580c; color: white; padding: 8px 10px; text-align: left; }
          td { padding: 7px 10px; border-bottom: 1px solid #eee; }
          tr:nth-child(even) { background: #fff7ed; }
          .footer { margin-top: 16px; font-size: 11px; color: #999; }
        </style>
      </head>
      <body>
        <h1>JoSAA Choice Predictor 2026</h1>
        <p>Predicted cutoffs — Filter: ${matchType === 'eligible' ? 'Eligible Only' : matchType === 'dream' ? 'Dream Options' : 'All Predicted'} | Generated: ${new Date().toLocaleString()}</p>
        <table>
          <thead>
            <tr>
              <th>Institute</th>
              <th>Program</th>
              <th>Quota</th>
              <th>Round</th>
              <th>Predicted Cutoff</th>
              <th>Safety Margin</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
        <div class="footer">* Cutoffs are ML-predicted estimates. Verify official JoSAA data before making decisions.</div>
      </body>
      </html>
    `;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const printWindow = window.open(url, '_blank');
    printWindow.onload = () => {
      printWindow.print();
      URL.revokeObjectURL(url);
    };
  }, [filteredData, matchType]);

  return (
    <section className="panel-card table-panel" style={{ position: 'relative' }} aria-label="Forecasted Choices Section">
      <div className="panel-header">
        <Award size={18} aria-hidden="true" style={{ color: 'var(--color-accent)' }} />
        <h2>Forecasted Choices</h2>
        {apiLoading && <Loader2 className="animate-spin" size={16} style={{ marginLeft: '10px', color: 'var(--color-accent)' }} aria-label="Updating forecasts" />}
        <div className="tab-control" role="tablist" aria-label="Match Options Filter">
          <button 
            role="tab"
            aria-selected={matchType === 'eligible'}
            className={matchType === 'eligible' ? 'active' : ''} 
            onClick={() => handleMatchTypeChange('eligible')}
          >
            Eligible Only
          </button>
          <button 
            role="tab"
            aria-selected={matchType === 'dream'}
            className={matchType === 'dream' ? 'active' : ''} 
            onClick={() => handleMatchTypeChange('dream')}
          >
            Dream Options
          </button>
          <button 
            role="tab"
            aria-selected={matchType === 'all'}
            className={matchType === 'all' ? 'active' : ''} 
            onClick={() => handleMatchTypeChange('all')}
          >
            All Predicted
          </button>
        </div>

        {/* PDF Download button */}
        <button
          className="pdf-download-btn"
          onClick={handleDownloadPDF}
          disabled={filteredData.length === 0 || apiLoading}
          aria-label="Download results as PDF"
          title="Download results as PDF"
        >
          <Download size={13} />
          PDF
        </button>
      </div>

      {/* Info banner for current filter mode */}
      {matchType === 'eligible' && (
        <div className="match-info-banner match-info-eligible">
          <Info size={13} />
          <span>
            <strong>Eligible Only</strong> — Shows colleges where your predicted cutoff rank is <em>better than or equal to</em> their closing rank. These are options you are realistically likely to get a seat in.
          </span>
        </div>
      )}
      {matchType === 'dream' && (
        <div className="match-info-banner match-info-dream">
          <Info size={13} />
          <span>
            <strong>Dream Options</strong> — Shows colleges slightly out of your current rank range (up to ~5,000 rank gap). These are aspirational choices where you'd need a rank improvement or a lucky round.
          </span>
        </div>
      )}

      {filteredData.length === 0 && !apiLoading ? (
        <div className="empty-state">
          <HelpCircle size={36} aria-hidden="true" />
          <p>No matching college options found. Try relaxing your filters.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table aria-label="Forecasted College Cutoffs">
            <thead>
              <tr>
                <th scope="col">Institute</th>
                <th scope="col">Program</th>
                <th scope="col">Quota</th>
                <th scope="col">Round</th>
                <th scope="col" style={{ textAlign: 'right' }}>Predicted Cutoff</th>
                <th scope="col" style={{ textAlign: 'right' }}>Margin</th>
              </tr>
            </thead>
            <tbody>
              {apiLoading ? (
                Array.from({ length: 7 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="skeleton-row">
                    <td><div className="skeleton-bar" style={{ width: '85%' }}></div></td>
                    <td><div className="skeleton-bar" style={{ width: '90%' }}></div></td>
                    <td><div className="skeleton-badge"></div></td>
                    <td><div className="skeleton-bar" style={{ width: '40%' }}></div></td>
                    <td><div className="skeleton-bar" style={{ width: '60%', marginLeft: 'auto' }}></div></td>
                    <td><div className="skeleton-badge" style={{ marginLeft: 'auto', display: 'block' }}></div></td>
                  </tr>
                ))
              ) : (
                filteredData.map(row => {
                  const rowKey = `${row.institute}-${row.program}-${row.quota}-${row.round}`;
                  const isSelected = selectedRow && `${selectedRow.institute}-${selectedRow.program}-${selectedRow.quota}-${selectedRow.round}` === rowKey;
                  
                  return (
                    <tr 
                      key={rowKey}
                      className={isSelected ? 'selected-row' : ''}
                      onClick={() => setSelectedRowKey(rowKey)}
                      tabIndex={0}
                      role="button"
                      aria-pressed={isSelected}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedRowKey(rowKey);
                        }
                      }}
                    >
                      <td className="inst-cell" title={row.institute}>{row.institute}</td>
                      <td className="prog-cell" title={row.program}>{row.program}</td>
                      <td><span className="quota-tag">{row.quota}</span></td>
                      <td>Round {row.round}</td>
                      <td className="number-cell font-bold">{Math.round(row.predCutoff).toLocaleString()}</td>
                      <td className="number-cell">
                        <span className={`badge ${getSafetyBadgeStyle(row.safetyMargin)}`}>
                          {row.safetyMargin >= 0 ? '+' : ''}{row.safetyMargin.toLocaleString()}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          {!apiLoading && totalMatches > 200 && (
            <div style={{ padding: '12px 16px', fontSize: '0.75rem', color: 'var(--color-foreground)', opacity: 0.5, borderTop: '1px solid var(--color-border)', textAlign: 'center', fontFamily: 'var(--font-body)' }}>
              * Displaying top 200 closest forecast matches out of {totalMatches.toLocaleString()} total options.
            </div>
          )}
        </div>
      )}
    </section>
  );
});

ResultsTable.displayName = 'ResultsTable';

export default ResultsTable;
