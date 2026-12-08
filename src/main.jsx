import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Activity, ArrowDown, ArrowRight, ChevronDown, Crosshair, Gift, Goal, Megaphone, Shuffle, Siren } from 'lucide-react'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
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
        <a href="#top" className="wordmark"><span className="brand-icon"><Siren size={19} aria-hidden="true" /></span> UNITED SURVIVAL KIT</a>
        <span className="gift-tag"><Gift size={15} aria-hidden="true" /> Secret Santa edition</span>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="kicker"><span className="red-mark" /> Manchester United <span className="kicker-divider">/</span> {season} season</p>
        <h1>United<span>Survival Kit<span className="hero-period">.</span></span></h1>
        <p className="hero-description">Ninety minutes of football. A full week to explain it.</p>
        <a className="hero-link" href="#dashboard">Check the damage <ArrowDown size={15} aria-hidden="true" /></a>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="pitch">
          <div className="pitch-halfway" />
          <div className="pitch-circle" />
          <div className="pitch-box pitch-box-left" />
          <div className="pitch-box pitch-box-right" />
        </div>
        <div className="hero-scanline" />
        <div className="hero-cross hero-cross-first">+</div>
        <div className="hero-cross hero-cross-second">+</div>
        <div className="hero-beacon"><Activity size={30} strokeWidth={1.5} /></div>
      </div>
    </section>
  )
}

function SurvivalMonitor({ openTable }) {
  const { probability, pointsNeeded, progress } = outlook
  const riskText = probability === null ? 'Awaiting final tiebreaker'
    : probability === 100 ? 'Relegation confirmed'
      : probability === 0 ? 'Safety confirmed'
        : probability >= 60 ? 'High alert' : probability >= 30 ? 'Elevated risk' : 'Low risk'

  return (
    <section className="survival-panel" aria-labelledby="survival-title">
      <div className="panel-heading">
        <span className="section-icon"><Activity size={20} aria-hidden="true" /></span>
        <h2 id="survival-title">Survival monitor</h2>
        <span className="position-tag"><span className={united.position >= 18 ? 'red-dot' : 'green-dot'} />{united.position}{ordinalSuffix(united.position)} place</span>
      </div>
      <div className="metrics">
        <div className="metric">
          <h3>Relegation risk</h3>
          <div className="metric-value risk-value">{probability ?? '—'}{probability !== null && <small>%</small>}</div>
          {probability !== null && (
            <div className="risk-meter" role="meter" aria-label="Relegation probability" aria-valuenow={probability} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ left: `clamp(4px, ${probability}%, calc(100% - 4px))` }} />
            </div>
          )}
          <p className="metric-note">
            <span className={probability !== null && probability < 30 ? 'green-dot' : 'red-dot'} />
            {riskText}{probability > 0 && probability < 100 && ' · Estimate'}
          </p>
        </div>
        <div className="metric">
          <h3>Points to safety</h3>
          <div className="metric-value">{pointsNeeded}<small>pts</small></div>
          <div className="safety-meter" role="meter" aria-label="Progress toward the 40-point target" aria-valuemin={0} aria-valuemax={safetyTarget} aria-valuenow={Math.min(safetyTarget, united.points)}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <p className="metric-note">{united.points} points earned <span className="note-separator">/</span> {safetyTarget} target</p>
        </div>
      </div>
      <div className="form-row">
        <span className="micro-label">Last five</span>
        <Form results={united.form} />
        <a className="text-link" href="#table" onClick={openTable}>Full table <ArrowRight size={14} aria-hidden="true" /></a>
      </div>
      <MatchStrip />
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
      <div className="panel-heading">
        <span className="section-icon"><Megaphone size={20} aria-hidden="true" /></span>
        <div>
          <h2 id="excuse-title">Excuse generator</h2>
          <p>One tap for an excuse. Your Liverpool mate already has the table open.</p>
        </div>
      </div>
      <div className="excuse-content">
        {excuses.map(excuse => (
          <span className="excuse-measure" key={excuse} aria-hidden="true">“{excuse}”</span>
        ))}
        <blockquote aria-live="polite" aria-atomic="true">“{excuses[current]}”</blockquote>
      </div>
      <button className="excuse-button" type="button" onClick={generate}>
        <Shuffle size={17} aria-hidden="true" /> Give me an excuse <ArrowRight size={17} aria-hidden="true" />
      </button>
    </section>
  )
}

function MatchStrip() {
  const active = fixtures.current ?? fixtures.latest
  const status = { final: 'Last result', provisional: 'Provisional result', live: 'Match in progress' }
  const hasScore = active?.homeScore != null && active?.awayScore != null
  return (
    <section className="match-strip" aria-label="Manchester United fixtures">
      <div className="match-item">
        <span className="match-icon"><Goal size={20} aria-hidden="true" /></span>
        <div>
          <p className="micro-label">{active ? status[active.status] : 'Last result'}</p>
          {active ? (
            <p className="match-detail">{active.home}{' '}
              <strong className="score">{hasScore ? `${active.homeScore} – ${active.awayScore}` : 'vs'}</strong>{' '}{active.away}
            </p>
          ) : <p className="match-detail">No result yet</p>}
        </div>
      </div>
      <div className="match-item">
        <span className="match-icon"><Crosshair size={20} aria-hidden="true" /></span>
        <div>
          <p className="micro-label">Next fixture</p>
          {fixtures.next ? (
            <>
              <p className="match-detail">{fixtures.next.home} <span className="muted">vs</span> {fixtures.next.away}</p>
              <time className="match-date" dateTime={fixtures.next.kickoff}>{matchDate.format(new Date(fixtures.next.kickoff))} UK</time>
            </>
          ) : <p className="match-detail">No upcoming fixture scheduled</p>}
        </div>
      </div>
    </section>
  )
}

function LeagueTable({ tableRef }) {
  return (
    <details className="league-details" id="table" ref={tableRef}>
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
  const tableRef = useRef(null)

  return (
    <div id="top">
      <Masthead />
      <main className="shell">
        <Hero />
        <div id="dashboard" className="dashboard">
          <div className="dashboard-label">
            <span className="kicker"><span className="red-mark" /> The damage report</span>
            <span className="snapshot-date"><span className="green-dot" /> FPL snapshot <time dateTime={updatedAt}>{shortDate.format(new Date(updatedAt))}</time></span>
          </div>
          <div className="dashboard-grid">
            <SurvivalMonitor openTable={() => { tableRef.current.open = true }} />
            <ExcuseGenerator />
          </div>
          <LeagueTable tableRef={tableRef} />
        </div>
      </main>
      <footer className="shell site-footer">
        <p>The relegation estimate uses league position, season pace and recent form. The 40-point target is a rule of thumb.</p>
        <a href="https://fantasy.premierleague.com/">Data from Fantasy Premier League <ArrowRight size={13} aria-hidden="true" /></a>
      </footer>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
