import { useMemo } from 'react'

// Map cue text to a simple fix tip for the summary
const CUE_FIXES = {
  // Squat
  'Lower your hips':          'Work on sitting back and down — push your hips behind your heels as you descend.',
  'A little deeper':          'Try to lower until your thighs are parallel to the floor before coming back up.',
  'Chest up, back straight':  'Your back was rounding. Keep your chest tall and look slightly upward throughout.',
  'Lift your chest':          'You were leaning forward — focus on keeping your torso upright as you descend.',
  'Push your hips back':      'Initiate the squat by pushing your hips back first, not just bending the knees.',
  'Push your knees out':      'Your knees were caving inward. Actively push them outward to track over your toes.',
  // Lunge
  'Lower your left knee':     'Step further forward and bend your left knee closer to 90 degrees.',
  'Lower your right knee':    'Step further forward and bend your right knee closer to 90 degrees.',
  'Left knee too deep — rise up': 'Your left knee is going past 90 degrees — shorten your stride.',
  'Right knee too deep — rise up': 'Your right knee is going past 90 degrees — shorten your stride.',
  'Stand tall — keep your torso upright': 'Keep your chest up and avoid leaning over your front knee.',
  // Push-up
  'Hips sagging — brace your core': 'Squeeze your abs and glutes to keep your body in a straight line.',
  'Squeeze your core — hips dropping': 'Your hips are starting to drop — keep your core tight throughout.',
  'Lower your hips — keep a straight line': 'Bring your hips down so your body forms a straight line head to heels.',
  'Straighten your body — head to heels': 'Your body is tilted — adjust until you form a straight plank line.',
  'Lower your chest to the floor': 'Go lower — your chest should almost touch the floor at the bottom.',
  // Shoulder press
  'Fully extend — lock out your arms': 'Press all the way until your arms are completely straight at the top.',
  'Keep your torso upright — brace your core': 'Avoid arching your back — tighten your core and keep your ribs down.',
  'Slight lean — tuck your ribs in': 'Small lean detected — focus on keeping your torso vertical as you press.',
}

function buildIssueList(issueCounts) {
  if (!issueCounts) return []
  return Object.entries(issueCounts)
    .filter(([, count]) => count > 5) // only issues that appeared meaningfully
    .sort((a, b) => b[1] - a[1])      // most frequent first
    .slice(0, 5)                        // max 5 items
    .map(([cue]) => ({
      cue,
      fix: CUE_FIXES[cue] || 'Focus on this cue next session.',
    }))
}

export function SummaryPage({ summary, onRepeat, onMenu }) {
  const { reps, seconds, exercise, issueCounts } = summary

  const minutes = Math.floor(seconds / 60)
  const secs    = seconds % 60
  const timeStr = minutes > 0 ? `${minutes}m ${secs}s` : `${secs}s`

  const issues = useMemo(() => buildIssueList(issueCounts), [issueCounts])
  const cleanSession = issues.length === 0

  return (
    <div style={{ minHeight: '100vh', background: '#F0F2F8', fontFamily: 'system-ui, -apple-system, sans-serif', paddingBottom: 32 }}>

      {/* Hero */}
      <div style={{ background: '#5B6CF9', padding: '52px 24px 36px', borderRadius: '0 0 32px 32px', textAlign: 'center' }}>
        <div style={{
          width: 56, height: 56, borderRadius: 16,
          background: 'rgba(255,255,255,0.2)',
          margin: '0 auto 14px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: '#fff', margin: '0 0 6px' }}>Session complete</h1>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.65)', fontSize: 14 }}>{exercise.name}</p>
      </div>

      <div style={{ padding: '20px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Stats — reps and time only */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <StatCard icon={<RepIcon />}  value={reps}    label="Reps" />
          <StatCard icon={<TimeIcon />} value={timeStr} label="Duration" />
        </div>

        {/* Form feedback — only what went wrong */}
        <div style={{ background: '#fff', borderRadius: 18, padding: '18px 20px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 16 }}>
            Form feedback
          </div>

          {cleanSession ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '4px 0' }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#1A1D2E', marginBottom: 2 }}>No issues detected</div>
                <div style={{ fontSize: 13, color: '#6B7280' }}>Good session — keep up the consistency.</div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {issues.map((item, i) => (
                <IssueRow key={i} cue={item.cue} fix={item.fix} rank={i} />
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
          <button onClick={onRepeat} style={{
            width: '100%', background: '#5B6CF9', border: 'none',
            borderRadius: 16, padding: '18px', color: 'white',
            fontSize: 16, fontWeight: 700, cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(91,108,249,0.3)',
          }}>
            Go again
          </button>
          <button onClick={onMenu} style={{
            width: '100%', background: '#fff', border: '1.5px solid rgba(0,0,0,0.08)',
            borderRadius: 16, padding: '18px', color: '#374151',
            fontSize: 16, fontWeight: 600, cursor: 'pointer',
          }}>
            Back to menu
          </button>
        </div>
      </div>
    </div>
  )
}

function IssueRow({ cue, fix, rank }) {
  // Most frequent issue gets red, others get amber
  const color = rank === 0 ? '#EF4444' : '#F59E0B'
  const bg    = rank === 0 ? '#FEF2F2' : '#FEF9EC'

  return (
    <div style={{ display: 'flex', gap: 0, borderRadius: 12, overflow: 'hidden', background: bg }}>
      <div style={{ width: 4, background: color, flexShrink: 0 }} />
      <div style={{ flex: 1, padding: '13px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0 }} />
          <span style={{ fontSize: 14, fontWeight: 700, color: '#1A1D2E' }}>{cue}</span>
        </div>
        <div style={{ fontSize: 13, color: '#6B7280', lineHeight: 1.55, paddingLeft: 15 }}>{fix}</div>
      </div>
    </div>
  )
}

function StatCard({ icon, value, label }) {
  return (
    <div style={{ background: '#fff', borderRadius: 16, padding: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
      <div style={{ marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: '#1A1D2E', lineHeight: 1, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 12, color: '#6B7280' }}>{label}</div>
    </div>
  )
}

const iconBox = { width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }

function RepIcon() {
  return <div style={{ ...iconBox, background: '#EEF0FE' }}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6CF9" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/>
      <polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
    </svg>
  </div>
}
function TimeIcon() {
  return <div style={{ ...iconBox, background: '#EEF0FE' }}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6CF9" strokeWidth="2.5" strokeLinecap="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  </div>
}
