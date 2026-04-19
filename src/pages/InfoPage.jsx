import { unlockAudio } from '../utils/feedback'

export function InfoPage({ exercise, onBack, onStart }) {
  return (
    <div style={{
      minHeight: '100vh', background: '#F0F2F8',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      paddingBottom: 110,
    }}>

      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '16px 20px', gap: 12, background: '#fff', boxShadow: '0 1px 0 rgba(0,0,0,0.06)' }}>
        <BackButton onClick={onBack} />
        <span style={{ fontSize: 16, fontWeight: 700, color: '#1A1D2E' }}>{exercise.name}</span>
      </div>

      <div style={{ padding: '20px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Title card */}
        <div style={{ background: '#fff', borderRadius: 18, padding: '20px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#1A1D2E', margin: '0 0 4px' }}>{exercise.name}</h1>
          <p style={{ margin: '0 0 16px', color: '#6B7280', fontSize: 14 }}>{exercise.tagline}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Tag label="Level"  value={exercise.difficulty} color="#10B981" bg="#ECFDF5" />
          </div>
        </div>

        {/* About */}
        <Card title="About">
          <p style={{ margin: 0, fontSize: 15, color: '#374151', lineHeight: 1.65 }}>{exercise.description}</p>
        </Card>

        {/* Muscles targeted — full breakdown */}
        <Card title="Muscles targeted">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <MuscleRow label="Primary" muscles={exercise.primaryMuscles} color={exercise.color} />
            <div style={{ height: 1, background: 'rgba(0,0,0,0.05)' }} />
            <MuscleRow label="Secondary" muscles={exercise.secondaryMuscles} color="#9CA3AF" />
          </div>
        </Card>

        {/* Starting position */}
        <Card title="Starting position">
          <p style={{ margin: 0, fontSize: 15, color: '#374151', lineHeight: 1.65 }}>{exercise.setup}</p>
        </Card>

        {/* Common mistakes */}
        <Card title="Common mistakes">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {exercise.commonErrors.map((item, i) => (
              <div key={i} style={{ background: '#F9FAFB', borderRadius: 12, padding: '14px 16px' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span style={{ color: '#EF4444', fontWeight: 700, flexShrink: 0, marginTop: 1 }}>✕</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: '#1A1D2E', marginBottom: 4 }}>{item.label}</div>
                    <div style={{ fontSize: 13, color: '#6B7280', display: 'flex', gap: 6 }}>
                      <span style={{ color: '#10B981', flexShrink: 0 }}>→</span>
                      <span>{item.fix}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Camera setup */}
        <Card title="Camera setup">
          <div style={{ background: exercise.color + '12', border: `1px solid ${exercise.color}30`, borderRadius: 12, padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={exercise.color} strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0, marginTop: 1 }}>
              <path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
            </svg>
            <p style={{ margin: 0, fontSize: 14, color: '#374151', lineHeight: 1.55 }}>{exercise.cameraInstruction}</p>
          </div>
        </Card>

        {/* Exercise demo GIF */}
        <Card title="Exercise demo">
          {exercise.demoGifUrl ? (
            <div style={{ width: '100%', aspectRatio: '16/9', borderRadius: 14, overflow: 'hidden', background: '#F3F4F6' }}>
              <img src={exercise.demoGifUrl} alt={exercise.name + ' demo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ) : (
            <div style={{
              width: '100%', aspectRatio: '16/9', borderRadius: 14,
              background: '#F9FAFB', border: '2px dashed #E5E7EB',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20,
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="1.5" strokeLinecap="round">
                <rect x="2" y="6" width="20" height="14" rx="3"/><circle cx="12" cy="13" r="3"/>
                <path d="M10 6V5a2 2 0 0 1 4 0v1"/>
              </svg>
              <span style={{ fontSize: 13, color: '#9CA3AF', textAlign: 'center', lineHeight: 1.5 }}>
                No demo GIF yet — see below for how to add one
              </span>
            </div>
          )}

        </Card>

      </div>

      {/* Fixed start button */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        padding: '16px 20px 36px',
        background: 'linear-gradient(to top, #F0F2F8 60%, transparent)',
      }}>
        <button
          onClick={() => { unlockAudio(); onStart() }}
          style={{
            width: '100%', background: exercise.color, border: 'none',
            borderRadius: 16, padding: '20px',
            color: 'white', fontSize: 17, fontWeight: 700, letterSpacing: 0.3,
            cursor: 'pointer', boxShadow: `0 8px 24px ${exercise.color}50`,
          }}
        >
          Start Session →
        </button>
      </div>
    </div>
  )
}

function Card({ title, children }) {
  return (
    <div style={{ background: '#fff', borderRadius: 18, padding: '18px 20px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: '#9CA3AF', textTransform: 'uppercase', marginBottom: 14 }}>
        {title}
      </div>
      {children}
    </div>
  )
}

function Tag({ label, value, color, bg }) {
  return (
    <div style={{ background: bg, borderRadius: 10, padding: '7px 14px' }}>
      <div style={{ fontSize: 10, fontWeight: 700, color, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{value}</div>
    </div>
  )
}

function MuscleRow({ label, muscles, color }) {
  const list = muscles.split(',').map(m => m.trim())
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: '#9CA3AF', textTransform: 'uppercase', marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {list.map((muscle, i) => (
          <span key={i} style={{
            fontSize: 13, fontWeight: 600,
            color: color,
            background: color + '14',
            padding: '4px 11px', borderRadius: 20,
            border: `1px solid ${color}25`,
          }}>
            {muscle}
          </span>
        ))}
      </div>
    </div>
  )
}

function BackButton({ onClick }) {
  return (
    <button onClick={onClick} style={{
      background: '#F3F4F6', border: 'none', borderRadius: 10,
      width: 38, height: 38, cursor: 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 18l-6-6 6-6"/>
      </svg>
    </button>
  )
}
