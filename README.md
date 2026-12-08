[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/suyin31/frostlight-cup/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/suyin31/frostlight-cup/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Frostlight Cup — 5-a-side winter-night soccer

A complete, original 5-a-side soccer game that plays offline in a desktop
browser from its own files. Frostlight FC (ice blue) host Ember Rovers (ember
orange) under the floodlights: three-minute matches, lead passes, pressing
traps, sprint stamina, rising shots, diving keepers and a crowd that erupts
when the ball crosses the line.

## How to play

Open `game/index.html` in a desktop browser, or serve `game/` and open
http://localhost:8080 (`node serve.ts`).

- **WASD / arrows** — move (you are the circled player, nearest the ball)
- **SPACE** — lead pass to the best team-mate up the pitch
- **J** — rising shot at the corner the keeper is not covering
- **SHIFT** — sprint (drains the stamina bar above your player)
- **P** — pause, **R** — play again after full time

## What is in it

- A real match: kickoff, 3:00 clock, goals, full-time whistle, final score.
  The clock only runs while the ball is in play.
- Passing with depth: lead passes aimed ahead of the receiver's run,
  through balls that split the defence, and shots that rise over the keeper.
- Pressing: the nearest defender closes the carrier while the next one cuts
  the lane to the striker; the keeper holds the line and dives at shots.
- Feel: ball friction and bounce off posts, a ball trail and shadow that
  shrinks as a shot rises, screen banners, synthesised whistle, kick and
  crowd-roar sounds (WebAudio, no audio files).
- The crowd: 420 fans in the stands who watch the ball, jump when it flies
  near them and erupt in a wave from the goal end when it goes in.
- Structure: one job per file — `ballPhysics`, `passing`, `pressing`,
  `players`, `crowd`, `world`, `render`, `shots`, `input`, `audio`.

## Shots

`screenshots/` holds four real renders of the game's own code:
kickoff, open play, a goal, and full time. They are staged deterministically
with `?shot=kickoff|play|goal|fulltime&seed=20261208` (see `shots.json`).

## Entry

Built for [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)
on make.fun. MIT licensed.
