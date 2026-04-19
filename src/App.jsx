import { useState } from 'react'
import { MenuPage }    from './pages/MenuPage'
import { InfoPage }    from './pages/InfoPage'
import { CameraPage }  from './pages/CameraPage'
import { SummaryPage } from './pages/SummaryPage'

export default function App() {
  const [view, setView]       = useState('menu')
  const [exercise, setExercise] = useState(null)
  const [summary, setSummary] = useState(null)

  return (
    <>
      {view === 'menu' && (
        <MenuPage onSelect={ex => { setExercise(ex); setView('info') }} />
      )}
      {view === 'info' && (
        <InfoPage
          exercise={exercise}
          onBack={() => setView('menu')}
          onStart={() => setView('camera')}
        />
      )}
      {view === 'camera' && (
        <CameraPage
          exercise={exercise}
          onBack={() => setView('info')}
          onFinish={data => { setSummary(data); setView('summary') }}
        />
      )}
      {view === 'summary' && (
        <SummaryPage
          summary={summary}
          onRepeat={() => setView('camera')}
          onMenu={() => setView('menu')}
        />
      )}
    </>
  )
}
