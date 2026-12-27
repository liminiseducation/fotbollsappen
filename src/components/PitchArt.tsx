export default function PitchArt({ compact = false }: { compact?: boolean }) {
  return <div className={`sport-pitch ${compact ? 'sport-pitch-compact' : ''}`} aria-hidden="true"><div className="sport-pitch-outline"><span className="sport-halfway" /><span className="sport-centre" /><span className="sport-goal sport-goal-left" /><span className="sport-goal sport-goal-right" /><i className="sport-marker sport-marker-one" /><i className="sport-marker sport-marker-two" /><i className="sport-marker sport-marker-three" /></div></div>;
}
