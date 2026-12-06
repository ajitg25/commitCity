---
name: day
description: Record, edit and export the daily "Gitropolis Day N" full-screen video for X and YouTube. Use when the user types /day (optionally with a day number).
---

# Gitropolis daily video

Produces `Day-N.mp4` (16:9, full frame, no frame, no padding, with voiceover) using HyperFrames TTS, Playwright and the OpenScreen MCP tools.
Site: https://www.gitropolis.space

## Inputs
- Day number N: from the argument (`/day 3`). If omitted, read `.claude/skills/day/state.json` (`{"lastDay": n}`) and use n+1. State N in one line, then continue without asking.

## 1. Gather today's changes (for the narration)
- `curl -s "https://www.gitropolis.space/api/leaderboard?limit=10"` and save the result to `.claude/skills/day/snapshots/day-N.json` (create the folder).
- If `snapshots/day-(N-1).json` exists, diff the top 10: new entries, rank moves, new #1, commit-count jumps. Pick 2-3 headline facts.
- If the Supabase MCP is authenticated, read richer numbers from the developers table (read-only SELECT: username, public commits, rank, joined today, language) and use them for the narration. Otherwise the API snapshot is enough.
- Never include private data; usernames and public commit counts only.

## 2. Script (different every day)
Fixed anchors only: say "Gitropolis" and "Day N" somewhere in the first two lines, and say "gitropolis.space" in the last line. Everything else changes daily.

**No repeats.** Read the last 3 days' `videos/daily/day-*/script.txt` and `state.json` (`usedOpenings`, `usedClosings`). Pick an opening and a closing that are not among them, and never reuse the same first or last sentence. Record the chosen ones in `state.json`.

**Openings** (rotate, or write a fresh one in the same spirit; mention the city and Day N):
- "Welcome to Gitropolis, a city built by developers' commits. It's Day N. Let's see and explore."
- "Day N of Gitropolis, the city that grows with every commit. Let's see who moved."
- "Back in Gitropolis for Day N. The skyline changed overnight, so let's take a look."
- "Gitropolis, Day N. Every tower here is a developer's year of commits. Let's fly in."
- A hook from the data: "Somebody just took the number one spot in Gitropolis. It's Day N, let's look."

**Closings** (rotate or write fresh, always include gitropolis.space and a tease for Day N+1):
- "Find your tower at gitropolis.space. See you tomorrow on Day N+1."
- "Want a tower of your own? Search your username at gitropolis.space. Day N+1 is next."
- "That's Day N. Claim your plot at gitropolis.space, and we'll see who climbs by Day N+1."
- A closing that teases something from today's data ("will mitchellh hold second? Find out on Day N+1").

**Middle: 2 or 3 data stories, in the order they appear on screen.** Pick from this menu using the Supabase read-only data and the diff against yesterday's snapshot. Prefer the stories that changed, and rotate away from ones used yesterday:
- Newest joinee and where they landed ("Pranshu Gupta just joined and landed at number eight").
- The 10th place cutoff ("levelsio sits at number ten with a 90-day streak"), and anyone who entered or fell out of the top 10.
- A new number one, or any rank swap in the top 3.
- Biggest climber or biggest commit jump since yesterday.
- Longest active streak in the city.
- Totals: developers, towers, plots, rings; a milestone ("we passed 25 developers").
- A language story ("JavaScript owns four of the top ten").
- Highest tower, or the lowest-ranked newcomer.
Say numbers in words, spell names for TTS (mitchellh = "Mitchell H"), no private data.

Print the full script for the user, as plain text, before generating the voice or starting the capture. This is display only: do not ask for approval and do not wait, go straight on to the next step. Keep it to about 30 to 40 seconds. Save it as `videos/daily/day-N/script.txt`.

## 3. Voiceover (HyperFrames Voice Turbo, free plan is 3 min a month)
- `node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs auth status` (if signed out, ask the user to run `! npx hyperframes auth login`).
- Work dir: the scratchpad, `day$N/`. Run `... media-use resolve --type voice --intent "<ONLY the spoken script>" --project .`. The intent is read aloud verbatim, so never put style notes in it. Spell names for TTS: `mitchellh` as "Mitchell H", `levelsio` as "Levels I O", write numbers in words, "gitropolis dot space".
- `... transcribe .media/audio/voice/voice_001.mp3` and read `.media/audio/voice/transcript.json` to check the pronunciation and get per-word times.

## 4. Capture (no manual recording, no screen use)
- `drive.mjs` (in this folder) drives headless-style Playwright Chromium through the site and records the page itself at 1920x1080 (`recordVideo`), so there is no desktop, Dock or window frame, and the user's screen stays free. Copy it into the work dir, then `npm i playwright && npx playwright install chromium` once, then `node drive.mjs`.
- Tall towers (torvalds, mitchellh, about 60m+) get cut off by the site's focus camera, so `drive.mjs` zooms out by a wheel total of 500 (10 events of 50, `zoom(500, 10, 1200)`, line 78) after the fly-in. Do not raise it: 1400 is far too much, 90 only just fits. Shorter towers (karpathy) get no zoom. Tune with a one-off screenshot first, never by re-recording.
- It does: home, Enter World, slow orbit, top-down view, low angle, focus on torvalds / mitchellh / karpathy (edit that list to today's movers), the leaderboard scrolled top to bottom, a wide outro. It writes `timeline.json` (marks plus page-load `skips`) and the video path.

## 5. Assemble and export
1. With ffmpeg, cut the load gaps (`skips`), speed up the city moves to about 1.8x, and fit the clips to the voice timing (voice delayed about 1.5s). ffmpeg here has no drawtext, so do text in OpenScreen. Output `base.mp4`.
2. `createProject` from `base.mp4`, titled `Gitropolis Day N`.
3. `setEditorSettings`: `frame none, padding 0, borderRadius 0, shadowIntensity 0, backgroundBlur 0, wallpaper #000000, aspectRatio 16:9, cursor.show false`.
4. `addAnnotation`: title `Gitropolis · Day N` (80, bold, pop) 0.3s to 3.8s, then a small `Day N` badge at x 43, y 5 (clear of the site's header) to the end.
5. `exportVideo` to `<repo>/videos/daily/day-N/Day-N.mp4` (absolute path, create the folder first), good, 30fps; check with `getContactSheet`. Also write `script.txt` (the narration) and `caption.txt` (the post text) in the same folder. Commit the mp4 with the text files (GitHub rejects files over 100 MB).

## 6. Finish
- Update `state.json` with `lastDay: N`.
- Suggest a post caption: "Gitropolis Day N: <headline fact>. Find your tower: gitropolis.space #GitHub #buildinpublic".
- Report the output path. Do not post anywhere.
