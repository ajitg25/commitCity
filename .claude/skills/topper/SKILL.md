---
name: topper
description: Record and export a "special announcement" video when the Gitropolis top 3 changes (crown story, fireworks, voiceover), ending on the #1 holder with a "can you beat him?" challenge. Use when the user types /topper.
---

# Gitropolis topper announcement

Produces `videos/announcement/<YYYY-MM-DD>/Topper.mp4` (1920x1080, voiceover, fireworks, name cards) from the **local app at http://localhost:3000**. Never commit or push unless the user asks.

Files in this folder: `overlay.js` (banner, name card and firework canvas injected into the page, `window.__ann`), `cap.mjs` (records `scenes.json`), `assemble.py` (cuts and muxes the voice), `state.json` (used openings/closings), `snapshots/last.json` (top 10 at the last run), `snapshots/example-script-*.txt` (a past script).

## 1. Data (top 3 only)
- Check `curl -s localhost:3000` answers; if not, start `npm run dev` in the background and wait for it.
- `curl -s "localhost:3000/api/leaderboard?limit=10"`: for each tower take `developer.username`, `displayName`, `publicCommits`, `streakDays`, `primaryLanguage`, and the height shown on /leaderboard (about `publicCommits`-ordered, e.g. 53.1m).
- Diff the top 3 against `snapshots/last.json` (and anything the user told you: "X was #3, then Y, now Z"). The story is the crown path: who held #2/#3 before, who took it, who holds it now. If the user gives a chain of changes, tell the whole chain in order. If nothing changed in the top 3, tell the user and stop.
- Overwrite `snapshots/last.json` at the end with the new top 10. Usernames and public commit counts only.

## 2. Script (different every time, 30 to 40 s)
- Only the top 3 story, then **finish on #1** with a challenge. Anchors: say "Gitropolis" in the first line, and "gitropolis dot space" in the last line (spoken, since TTS reads it).
- Read `state.json` and the last `videos/announcement/*/script.txt`. Pick an opening and closing that are not in `usedOpenings` / `usedClosings`, and never repeat their first or last sentence. Rotate styles: breaking news, winner announcement, "the crown moved", countdown from #3 to #1, a hook from the data. Closings must challenge the viewer ("Can you beat X?", "Think your tower is taller?", "Who dares to take number one?").
- Numbers in words, names spelled for TTS (`mitchellh` as "Mitchell H", `Karpathy` as written). Congratulate the new holder.
- Print the script for the user as plain text, do not wait for approval. Save to `videos/announcement/<date>/script.txt` and add the opening and closing to `state.json`.

## 3. Voice (HyperFrames, free plan is 3 min/month)
- Work dir: `<scratchpad>/topper/`. `node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs auth status` (if signed out ask the user for `! npx hyperframes auth login`).
- `... media-use resolve --type voice --intent "<ONLY the spoken script>" --project .`, then `... transcribe .media/audio/voice/voice_001.mp3` and read `.media/audio/voice/transcript.json` for word times (Whisper may misspell Gitropolis, that is only the transcript; the audio is what counts).

## 4. Scenes (`scenes.json` in the work dir)
One scene per beat, durations from the word times (voice starts 0.5 s into the video, so a scene's `dur` is the gap between its first word and the next scene's first word). Typical shape:
1. `intro`, `/world`, big title: `__ann.big("GITROPOLIS CITY","SPECIAL<br>ANNOUNCEMENT");__ann.top("THE 3RD CROWN");__ann.fire(10,450,1.2)`
2. one scene per person in the story, `/world?focus=<username>`, card `__ann.card("#3 CROWN HOLDER","Name","@user · N commits",true)` (4th arg true = grey card for the previous holder), the new holder with gold card and `__ann.top("NEW #3 CROWN HOLDER");__ann.fire(18,420,1.5)`
3. optional `board`, `/leaderboard` (about 2 s, scrolls a little)
4. `#1`, `/world?focus=<#1 user>`, `__ann.top("STILL HOLDING #1")` (or "NEW #1" if it changed) and a card
5. `outro`, `/world`, `__ann.big("CAN YOU BEAT HIM?","gitropolis<br>.space");__ann.fire(8,450,1.3)`

Fields: `{name, path, zoomBy, dur, cue, drift}`. **Zoom by tower height** (the focus camera cuts tall towers off): under 40 m none, 40 to 55 m `zoomBy` 300 to 400, 60 m and up 500. Never raise it above 500. Test first with `DRY=1 node cap.mjs` (screenshots `shot-<name>.png`, no video) and look at the tall ones.

CSS gotcha: never use a generic `.on` rule in `overlay.js`; it once shifted the big title by half the screen. Keep state classes scoped (`.card.on`, `.big.on`).

## 4b. Themes (overlay files)
- `overlay.js`: "announce" theme (gold banner, centred name card, fireworks). Default.
- `overlay2.js`: "drama" theme for a #1 change or a big shake-up: suspense scenes (red heartbeat vignette, `__ann.alert`, dark DIN Condensed `__ann.hero(k,html,'dark')`, red `__ann.plate(rank,name,meta,'red')`, `__ann.cover(true)` blurs the tower info panel so the name is not spoiled, `suspense(true)` also blurs the bottom district bar), then a reveal: `__ann.flash(); rays(true); fountain(true); hero(k,name,'gold'); fire(24,380,1.8); confetti(260)`, then a gold plate. Run with `OVERLAY=./overlay2.js node cap.mjs`. Tower over 80 m needs `zoomBy` about 700. Keep every state class scoped.

## 5. Record and export
- Once: `cp <this folder>/cap.mjs <this folder>/overlay.js .` in the work dir, `npm i playwright && npx playwright install chromium`. (`cap.mjs` reads `overlay.js` next to it.)
- `rm -rf video && node cap.mjs` records in real time, off screen, so the user's screen stays free. About 1 to 2 minutes.
- `python3 <this folder>/assemble.py .media/audio/voice/voice_001.mp3 <repo>/videos/announcement/<date>/Topper.mp4` (absolute path).
- Check with ffmpeg stills at a few times (intro, new holder, outro) into one sheet and Read it: title centred, cards readable, fireworks visible. Fix and re-record if not.
- Write `caption.txt` beside it: "Gitropolis special: <winner> takes the #3 crown (<commits> commits). #1 is still <leader>. Can you beat them? gitropolis.space #GitHub #buildinpublic".

## 6. Finish
Report the mp4 path and the script. Do not commit, push or post. Leave the dev server running.
