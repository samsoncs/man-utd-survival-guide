import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronDown, Shuffle, Siren } from 'lucide-react'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource-variable/inter'
import snapshot from './data/league.json'
import { getSurvivalOutlook, safetyTarget } from './survival'
import './styles.css'

const { fixtures, season, table, totalMatches, unitedId, updatedAt } = snapshot
const united = table.find(club => club.id === unitedId)
const outlook = getSurvivalOutlook(united, table, totalMatches)
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' })
const matchDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London',
})
const formLabels = { W: 'Win', D: 'Draw', L: 'Loss' }

const excuses = [
  'We’re still in transition. The transition is due a testimonial.',
  'The grass was too long. Our passing game never stood a chance at ankle height.',
  'Individual errors. There just happened to be eleven individuals.',
  'We won on xG. I’ve muted the actual score.',
  'We won the warm-up. Nobody wants to talk about that.',
  'Their keeper picked a very convenient day to turn into prime Buffon.',
  'It’s a difficult place to go. Yes, I know it was Old Trafford.',
  'VAR checked every angle except the one in my head.',
  'We’re two transfer windows away. I didn’t say which year.',
  'The lads showed character. The ball showed no interest.',
]

function Form({ results }) {
  return (
    <div className="form-strip" aria-label="Recent form, oldest first">
      {results.length ? results.map((result, index) => (
        <span key={index} className={`form-result form-${result.toLowerCase()}`} title={formLabels[result]} aria-label={formLabels[result]}>{result}</span>
      )) : <span className="muted">No results yet</span>}
    </div>
  )
}

function Masthead() {
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <h1><a href="#top" className="wordmark"><span className="brand-icon"><Siren size={19} aria-hidden="true" /></span> United Survival Kit</a></h1>
        <span className="gift-tag">Secret Santa</span>
      </div>
    </header>
  )
}

function SurvivalMonitor() {
  const { probability, pointsNeeded, progress } = outlook
  const riskText = probability === null ? 'Awaiting final tiebreaker'
    : probability === 100 ? 'Relegation confirmed'
      : probability === 0 ? 'Safety confirmed' : 'Estimate from league position and form'

  return (
    <section className="survival-panel" aria-labelledby="survival-title">
      <div className="panel-heading">
        <h2 id="survival-title">Survival monitor</h2>
        <span className={`position${united.position >= 18 ? ' position-danger' : ''}`}>{united.position}{ordinalSuffix(united.position)} place</span>
      </div>
      <div className="metrics">
        <div className="metric">
          <h3>Relegation risk</h3>
          <div className="metric-value risk-value">{probability ?? '—'}{probability !== null && <small>%</small>}</div>
          {probability === null ? <div className="metric-track" aria-hidden="true" /> : (
            <div className="metric-track risk-track" role="meter" aria-label="Relegation probability" aria-valuenow={probability} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${probability}%` }} />
            </div>
          )}
          <p className="metric-note">{riskText}</p>
        </div>
        <div className="metric">
          <h3>Points to safety</h3>
          <div className="metric-value">{pointsNeeded}<small>pts</small></div>
          <div className="metric-track safety-track" role="meter" aria-label={`Progress toward the ${safetyTarget}-point target`} aria-valuemin={0} aria-valuemax={safetyTarget} aria-valuenow={Math.min(safetyTarget, united.points)}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <p className="metric-note">{united.points} of {safetyTarget} points</p>
        </div>
      </div>
      <div className="form-row">
        <span className="micro-label">Last 5</span>
        <Form results={united.form} />
      </div>
    </section>
  )
}

function ordinalSuffix(number) {
  if (number >= 11 && number <= 13) return 'th'
  return ({ 1: 'st', 2: 'nd', 3: 'rd' })[number % 10] ?? 'th'
}

function ExcuseGenerator() {
  const [current, setCurrent] = useState(0)

  function generate() {
    const step = 1 + Math.floor(Math.random() * (excuses.length - 1))
    setCurrent(index => (index + step) % excuses.length)
  }

  return (
    <section className="excuse-panel" aria-labelledby="excuse-title">
      <h2 id="excuse-title">Excuse generator</h2>
      <div className="excuse-content">
        {excuses.map(excuse => (
          <span className="excuse-measure" key={excuse} aria-hidden="true">“{excuse}”</span>
        ))}
        <blockquote aria-live="polite" aria-atomic="true">“{excuses[current]}”</blockquote>
      </div>
      <button className="excuse-button" type="button" onClick={generate}>
        <Shuffle size={17} aria-hidden="true" /> Give me an excuse
      </button>
    </section>
  )
}

function MatchPredictor({ fixture }) {
  const [prediction, setPrediction] = useState(null)

  function predict(event) {
    event.preventDefault()
    const scores = new FormData(event.currentTarget)
    const homeGoals = Number(scores.get('homeGoals'))
    const awayGoals = Number(scores.get('awayGoals'))
    const goalDifference = fixture.home === united.name ? homeGoals - awayGoals : awayGoals - homeGoals

    setPrediction({ score: `${homeGoals}–${awayGoals}`, goalDifference })
  }

  return (
    <section className="match-predictor" aria-labelledby="predictor-title">
      <div className="predictor-heading">
        <h2 id="predictor-title">Next Match Delusion Predictor</h2>
        {fixture && <time className="match-date" dateTime={fixture.kickoff}>{matchDate.format(new Date(fixture.kickoff))} UK</time>}
      </div>
      {fixture ? (
        <>
          <form className="prediction-form" onSubmit={predict}>
            <div className="prediction-scoreline">
              <label>
                {fixture.home}
                <input name="homeGoals" type="number" inputMode="numeric" min="0" max="99" step="1" defaultValue="0" required />
              </label>
              <span className="prediction-separator" aria-hidden="true">–</span>
              <label>
                {fixture.away}
                <input name="awayGoals" type="number" inputMode="numeric" min="0" max="99" step="1" defaultValue="0" required />
              </label>
            </div>
            <button className="prediction-button" type="submit">Check my prediction</button>
          </form>
          <div className="prediction-result" role="status">
            {prediction && (
              <>
                <strong>{prediction.score}</strong> {predictionMessage(prediction.goalDifference)}
              </>
            )}
          </div>
        </>
      ) : <p className="match-detail muted">No upcoming fixture scheduled.</p>}
    </section>
  )
}

function predictionMessage(goalDifference) {
  if (goalDifference > 0) return 'This is a highly unlikely scenario, but you’re legally entitled to say “we’re back” until the next kickoff.'
  if (goalDifference === 0) return 'A point. Call it a platform to build on and leave the group chat before anyone asks what that means.'

  const measures = Math.min(3, -goalDifference)
  return `Pre-pour forecast: ${measures} imaginary ${measures === 1 ? 'measure' : 'measures'} of whisky. Keep the receipt for the rebuild.`
}

function MatchStrip() {
  const active = fixtures.current ?? fixtures.latest
  const status = { final: 'Last result', provisional: 'Provisional result', live: 'Match in progress' }
  const hasScore = active?.homeScore != null && active?.awayScore != null
  return (
    <section className="match-strip" aria-label="Manchester United fixtures">
      <div className="match-item">
        <div>
          <p className="micro-label">{active ? status[active.status] : 'Last result'}</p>
          {active ? (
            <p className="match-detail">{active.home}{' '}
              <strong className="score">{hasScore ? `${active.homeScore} – ${active.awayScore}` : 'vs'}</strong>{' '}{active.away}
            </p>
          ) : <p className="match-detail">No result yet</p>}
        </div>
      </div>
      <MatchPredictor key={fixtures.next?.id} fixture={fixtures.next} />
    </section>
  )
}

function LeagueTable() {
  return (
    <details className="league-details" id="table">
      <summary>
        <span>Premier League table</span>
        <span className="season-label">{season}</span>
        <ChevronDown size={20} aria-hidden="true" />
      </summary>
      <div className="table-wrap">
        <table>
          <caption className="sr-only">Premier League standings based on finished FPL fixtures</caption>
          <thead><tr><th scope="col">#</th><th scope="col">Club</th><th scope="col"><abbr title="Played">P</abbr></th><th scope="col"><abbr title="Goal difference">GD</abbr></th><th scope="col">Pts</th></tr></thead>
          <tbody>
            {table.map(club => (
              <tr key={club.id} className={club.id === unitedId ? 'united-row' : undefined}>
                <td>{club.position}</td><th scope="row">{club.name}</th><td>{club.played}</td>
                <td>{club.goalDifference > 0 ? '+' : ''}{club.goalDifference}</td><td>{club.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

function App() {
  return (
    <div id="top">
      <Masthead />
      <main id="dashboard" className="shell dashboard">
        <div className="dashboard-grid">
          <SurvivalMonitor />
          <ExcuseGenerator />
        </div>
        <MatchStrip />
        <LeagueTable />
      </main>
      <footer className="shell site-footer">
        <p>The {safetyTarget}-point target is a rule of thumb.</p>
        <p><a href="https://fantasy.premierleague.com/">FPL data</a> · <time dateTime={updatedAt}>{shortDate.format(new Date(updatedAt))}</time></p>
      </footer>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
