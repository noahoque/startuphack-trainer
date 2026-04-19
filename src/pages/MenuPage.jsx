import { exerciseList } from '../utils/exercises'

// Individual icon images — centered, no cropping needed
const EXERCISE_ICONS = {
  squat:         '/icon-squat2.png',
  lunge:         '/icon-lunge2.png',
  pushup:        '/icon-pushup2.png',
  shoulderPress: '/icon-press2.png',
}

const DIFFICULTY_COLOR = { Beginner: '#10B981', Intermediate: '#F59E0B', Advanced: '#EF4444' }

export function MenuPage({ onSelect }) {
  return (
    <div style={{ minHeight: '100vh', background: '#F0F2F8', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Hero header */}
      <div style={{ background: '#5B6CF9', padding: '48px 24px 36px', borderRadius: '0 0 32px 32px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 4, color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase', marginBottom: 10 }}>
          AI Form Coach
        </div>
        <h1 style={{ fontSize: 38, fontWeight: 800, color: '#fff', letterSpacing: 1, margin: '0 0 10px' }}>
          TRAINER
        </h1>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.65)', fontSize: 15, lineHeight: 1.55 }}>
          Choose an exercise. Your phone camera<br />coaches your form in real time.
        </p>
      </div>

      <div style={{ padding: '28px 16px 0' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 16, paddingLeft: 4 }}>
          Exercises
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {exerciseList.map(ex => (
            <ExerciseCard key={ex.id} exercise={ex} onSelect={onSelect} />
          ))}
        </div>
      </div>
      <div style={{ height: 40 }} />
    </div>
  )
}

function ExerciseCard({ exercise, onSelect }) {
  const diffColor = DIFFICULTY_COLOR[exercise.difficulty] || '#888'
  const imgSrc    = EXERCISE_ICONS[exercise.id]

  return (
    <button
      onClick={() => onSelect(exercise)}
      style={{
        width: '100%', background: '#fff', border: 'none', borderRadius: 20,
        padding: '16px 18px', cursor: 'pointer', textAlign: 'left',
        display: 'flex', alignItems: 'center', gap: 18,
        boxShadow: '0 2px 16px rgba(0,0,0,0.08)',
        transition: 'transform 0.12s, box-shadow 0.12s',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(0,0,0,0.13)' }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 2px 16px rgba(0,0,0,0.08)' }}
    >
      {/* Icon — square, centered image on warm background matching each exercise */}
      <div style={{
        width: 72, height: 72, borderRadius: 16, flexShrink: 0,
        background: '#F7F5F0',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
        border: '1px solid rgba(0,0,0,0.06)',
      }}>
        {imgSrc && (
          <img
            src={imgSrc}
            alt={exercise.name}
            style={{
              width: '88%',
              height: '88%',
              objectFit: 'contain',
              objectPosition: 'center center',
            }}
          />
        )}
      </div>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 19, fontWeight: 700, color: '#1A1D2E', marginBottom: 4 }}>
          {exercise.name}
        </div>
        <div style={{ fontSize: 13, color: '#6B7280', lineHeight: 1.4 }}>
          {exercise.tagline}
        </div>
      </div>

      {/* Right: difficulty + arrow */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10, flexShrink: 0 }}>
        <span style={{
          fontSize: 10, fontWeight: 700, letterSpacing: 0.6,
          color: diffColor, background: diffColor + '1A',
          padding: '3px 10px', borderRadius: 20,
        }}>
          {exercise.difficulty.toUpperCase()}
        </span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={exercise.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18l6-6-6-6"/>
        </svg>
      </div>
    </button>
  )
}
