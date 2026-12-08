import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const api = 'https://fantasy.premierleague.com/api/'
const directory = new URL('../src/data/', import.meta.url)
const snapshot = new URL('league.json', directory)
const temporaryFile = new URL(`league-${process.pid}.tmp`, directory)

async function fetchJson(path) {
  const response = await fetch(new URL(path, api), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`FPL ${path} returned HTTP ${response.status}`)
  return response.json()
}

function describeFixture(fixture, clubs) {
  return {
    id: fixture.id,
    gameweek: fixture.event,
    kickoff: fixture.kickoff_time,
    home: clubs.get(fixture.team_h).name,
    away: clubs.get(fixture.team_a).name,
    homeScore: fixture.team_h_score,
    awayScore: fixture.team_a_score,
    status: fixture.finished ? 'final'
      : fixture.finished_provisional ? 'provisional'
        : fixture.started ? 'live' : 'scheduled',
  }
}

function recordResult(club, goalsFor, goalsAgainst) {
  const result = goalsFor === goalsAgainst ? 'D' : goalsFor > goalsAgainst ? 'W' : 'L'
  club.played += 1
  club.goalsFor += goalsFor
  club.goalsAgainst += goalsAgainst
  club.points += { W: 3, D: 1, L: 0 }[result]
  club.form.push(result)
}

async function refresh() {
  const [{ teams }, fixtures] = await Promise.all([
    fetchJson('bootstrap-static/'),
    fetchJson('fixtures/'),
  ])
  if (teams?.length !== 20 || !Array.isArray(fixtures) || fixtures.length === 0) {
    throw new Error('FPL returned an incomplete fixture list or club roster')
  }

  const clubs = new Map(teams.map(({ id, code, name, short_name }) => [
    id, { id, code, name, shortName: short_name, played: 0, points: 0, goalsFor: 0, goalsAgainst: 0, form: [] },
  ]))
  const completed = fixtures
    .filter(fixture => fixture.finished && Number.isInteger(fixture.team_h_score) && Number.isInteger(fixture.team_a_score))
    .sort((first, second) => Date.parse(first.kickoff_time) - Date.parse(second.kickoff_time))
  for (const fixture of completed) {
    recordResult(clubs.get(fixture.team_h), fixture.team_h_score, fixture.team_a_score)
    recordResult(clubs.get(fixture.team_a), fixture.team_a_score, fixture.team_h_score)
  }

  function compareClubs(first, second) {
    return second.points - first.points
      || second.goalDifference - first.goalDifference
      || second.goalsFor - first.goalsFor
  }

  const table = [...clubs.values()]
    .map(club => ({
      ...club,
      form: club.form.slice(-5),
      goalDifference: club.goalsFor - club.goalsAgainst,
    }))
    .sort((first, second) => compareClubs(first, second) || first.name.localeCompare(second.name))
    .map((club, _index, ordered) => ({
      ...club,
      position: ordered.findIndex(other => compareClubs(club, other) === 0) + 1,
    }))
  const united = table.find(club => club.code === 1 && club.shortName === 'MUN')
  if (!united) throw new Error('Manchester United is missing from the FPL club roster')

  const isUnited = fixture => fixture.team_h === united.id || fixture.team_a === united.id
  const unitedFixtures = fixtures.filter(isUnited)
  const current = unitedFixtures.find(fixture => fixture.started && !fixture.finished)
  const latest = completed.findLast(isUnited)
  const next = unitedFixtures
    .filter(fixture => !fixture.started && !fixture.finished && fixture.kickoff_time)
    .sort((first, second) => Date.parse(first.kickoff_time) - Date.parse(second.kickoff_time))[0]
  const totalMatches = unitedFixtures.length
  const seasonStart = new Date(completed[0]?.kickoff_time ?? fixtures.find(fixture => fixture.kickoff_time)?.kickoff_time)
    .getUTCFullYear()

  if (!Number.isFinite(seasonStart) || totalMatches !== 38) {
    throw new Error('FPL has not published a complete season schedule')
  }
  const data = {
    updatedAt: new Date().toISOString(),
    season: `${seasonStart}/${String(seasonStart + 1).slice(-2)}`,
    totalMatches,
    unitedId: united.id,
    table,
    fixtures: {
      current: current ? describeFixture(current, clubs) : null,
      latest: latest ? describeFixture(latest, clubs) : null,
      next: next ? describeFixture(next, clubs) : null,
    },
  }

  await mkdir(directory, { recursive: true })
  try {
    await writeFile(temporaryFile, `${JSON.stringify(data, null, 2)}\n`)
    await rename(temporaryFile, snapshot)
  } finally {
    await rm(temporaryFile, { force: true })
  }
  console.log(`Saved the ${data.season} snapshot to ${fileURLToPath(snapshot)} (${completed.length} results)`)
}

refresh().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
