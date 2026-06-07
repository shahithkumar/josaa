import { memo } from 'react';
import { CheckCircle, Star, Crosshair, ShieldCheck } from 'lucide-react';

const KpiCards = memo(({ kpis }) => {
  return (
    <section className="kpis-container" aria-label="Key Performance Indicators">
      <div className="kpi-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <span className="kpi-label" id="kpi-eligible">Eligible Choices</span>
          <CheckCircle size={14} className="text-indigo" style={{ opacity: 0.6 }} aria-hidden="true" />
        </div>
        <div className="kpi-val text-indigo">{kpis.eligible.toLocaleString()}</div>
      </div>

      <div className="kpi-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <span className="kpi-label" id="kpi-dream">Dream Choices</span>
          <Star size={14} className="text-pink" style={{ opacity: 0.6 }} aria-hidden="true" />
        </div>
        <div className="kpi-val text-pink">{kpis.dream.toLocaleString()}</div>
      </div>

      <div className="kpi-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <span className="kpi-label" id="kpi-closest">Closest Match</span>
          <Crosshair size={14} className="text-green" style={{ opacity: 0.6 }} aria-hidden="true" />
        </div>
        <div 
          className="kpi-val text-green" 
          style={{ fontSize: '0.75rem', lineHeight: '1.3', fontWeight: '700', marginTop: '6px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '2.6em', width: '100%', wordBreak: 'break-word' }}
          title={kpis.closest}
        >
          {kpis.closest}
        </div>
      </div>

      <div className="kpi-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <span className="kpi-label" id="kpi-safest">Safest Match</span>
          <ShieldCheck size={14} className="text-amber" style={{ opacity: 0.6 }} aria-hidden="true" />
        </div>
        <div 
          className="kpi-val text-amber" 
          style={{ fontSize: '0.75rem', lineHeight: '1.3', fontWeight: '700', marginTop: '6px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '2.6em', width: '100%', wordBreak: 'break-word' }}
          title={kpis.safest}
        >
          {kpis.safest}
        </div>
      </div>
    </section>
  );
});

KpiCards.displayName = 'KpiCards';

export default KpiCards;
