# Star Dodger

A small browser game with a shared high-score board stored in Smartsheet.

**Play:** https://dyunck.github.io/star-dodger/

## How scores work

1. After a game, the player taps **Post my score**. A Smartsheet form opens with their name and score filled in, and they tap Submit.
2. The form adds a row to the **High Scores** sheet (workspace *Game Leaderboard*).
3. Every ~10 minutes a GitHub Action (`.github/workflows/update-leaderboard.yml`) reads the sheet, skips scores that fail basic checks, and writes the top 10 to `leaderboard.json`, which the game shows.

The Smartsheet token lives only in this repo's Actions secrets. It is never in the game code.

## Setup

1. **Token:** in Smartsheet, Profile > Apps & Integrations > API Access > generate a token.
   In this repo: Settings > Secrets and variables > Actions > New repository secret, name `SMARTSHEET_TOKEN`.
2. **Form:** in the High Scores sheet, create a form with the fields Player, Score, Seconds and Code.
   Hide Score, Seconds and Code (they are filled in automatically). Copy the form link.
3. **Game:** paste the form link into `FORM_URL` near the top of the script in `index.html`.

To refresh the board right away: Actions tab > Update leaderboard > Run workflow.

## Notes

- To remove a bad score, delete its row in the sheet; it disappears on the next update.
- GitHub pauses scheduled workflows in a public repo after 60 days with no repo activity. If the board stops updating, re-enable it from the Actions tab.
