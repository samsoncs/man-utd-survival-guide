# United Survival Kit

A Secret Santa gift for a Manchester United supporter, built with React, Vite and Tailwind CSS.

## Run locally

Use Node.js 24 or newer.

```sh
npm ci
npm run dev
```

To pull the latest Premier League fixtures and rebuild the snapshot, run `npm run refresh:data`. The app reads `src/data/league.json`, which already contains a usable snapshot. Run `npm run build` to create the static site in `dist/`.

## Data and estimates

- The [official FPL team roster](https://fantasy.premierleague.com/api/bootstrap-static/) and [fixtures](https://fantasy.premierleague.com/api/fixtures/) supply the data. The script calculates the table from finished results and sorts by points, goal difference and goals scored. Exact ties share a position. The fixture feed omits administrative adjustments such as points deductions.
- The relegation percentage is a playful estimate from league position, season points per game and the last five results. It uses projected points around the relegation places and reports a definitive outcome when the numbers settle it. The counter uses 40 points as a rule-of-thumb safety target.
- The dashboard shows the time of the exported snapshot via its date label. Running the refresh again is the way to update match status.

## GitHub Pages

Set **Settings → Pages → Source** to **GitHub Actions**. Pushing to `main` or running **Deploy survival kit** from the Actions tab builds and publishes the site. The workflow tries to refresh FPL data before each deployment and uses the committed snapshot if that fetch fails.
