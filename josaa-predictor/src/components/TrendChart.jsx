import { memo } from 'react';
import { TrendingUp, Sparkles } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';

const TrendChart = memo(({
  selectedRow,
  chartData,
  accuracyInsight,
  rank
}) => {
  return (
    <section className="panel-card chart-panel" aria-label="Trend Visualization Panel">
      <div className="panel-header">
        <TrendingUp size={18} aria-hidden="true" style={{ color: 'var(--color-accent)' }} />
        <h2>Cutoff Trend Analysis</h2>
      </div>

      {selectedRow ? (
        <div className="chart-wrapper">
          <div className="chart-details">
            <h3>{selectedRow.institute}</h3>
            <p className="chart-prog-subtitle">{selectedRow.program}</p>
            <div className="meta-grid">
              <span>Category: <strong>{selectedRow.category}</strong></span>
              <span>Quota: <strong>{selectedRow.quota}</strong></span>
              <span>Gender: <strong>{selectedRow.gender}</strong></span>
              <span>Round: <strong>Round {selectedRow.round}</strong></span>
            </div>
          </div>

          <div className="recharts-container" aria-label="Line chart depicting cutoff ranks over recent years" role="img">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={chartData} margin={{ top: 15, right: 15, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis 
                  dataKey="year" 
                  stroke="#71717a" 
                  opacity={0.8}
                  style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}
                />
                <YAxis 
                  reversed 
                  stroke="#71717a" 
                  opacity={0.8}
                  tickFormatter={(tick) => tick.toLocaleString()}
                  style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#ffffff', 
                    border: '1px solid #e4e4e7', 
                    borderRadius: '6px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.75rem',
                    boxShadow: 'var(--shadow-md)',
                    color: '#18181b'
                  }}
                  labelStyle={{ color: '#18181b', fontWeight: 'bold', fontFamily: 'var(--font-heading)' }}
                  formatter={(value) => [parseInt(value).toLocaleString(), 'Closing Rank']}
                />
                <Legend 
                  wrapperStyle={{ 
                    fontFamily: 'var(--font-body)', 
                    fontSize: '0.7rem',
                    paddingTop: '8px'
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="Actual" 
                  stroke="#71717a" 
                  strokeWidth={2} 
                  dot={{ r: 4, strokeWidth: 1.5, stroke: '#71717a', fill: '#ffffff' }}
                  activeDot={{ r: 6 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="Predicted" 
                  stroke="#f97316" 
                  strokeWidth={2} 
                  strokeDasharray="4 4"
                  dot={{ r: 4, strokeWidth: 1.5, stroke: '#f97316', fill: '#ffffff' }}
                  activeDot={{ r: 6 }}
                />
                <ReferenceLine 
                  y={rank} 
                  stroke="#2563eb" 
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                  label={{ 
                    value: 'Your Rank', 
                    position: 'top', 
                    fill: '#2563eb', 
                    fontSize: 9,
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 500
                  }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-insights">
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <Sparkles size={16} style={{ color: 'var(--color-accent)', marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
              <div style={{ fontFamily: 'var(--font-body)', lineHeight: '1.4' }}>
                {selectedRow.safetyMargin >= 0 ? (
                  <span>
                    Your JEE rank is <strong>{rank.toLocaleString()}</strong>, which is <strong>{selectedRow.safetyMargin.toLocaleString()}</strong> ranks safer than the predicted cutoff of <strong>{Math.round(selectedRow.predCutoff).toLocaleString()}</strong>.
                  </span>
                ) : (
                  <span>
                    This choice is ambitious. You are <strong>{Math.abs(selectedRow.safetyMargin).toLocaleString()}</strong> ranks behind the predicted cutoff of <strong>{Math.round(selectedRow.predCutoff).toLocaleString()}</strong>.
                  </span>
                )}
                {accuracyInsight && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-accent)', borderTop: '1px solid var(--color-border)', marginTop: '8px', paddingTop: '6px', opacity: 0.95 }}>
                    {accuracyInsight}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <TrendingUp size={36} aria-hidden="true" />
          <p>Select a college row from the left table to visualize its cutoff trend lines over time.</p>
        </div>
      )}
    </section>
  );
});

TrendChart.displayName = 'TrendChart';

export default TrendChart;
