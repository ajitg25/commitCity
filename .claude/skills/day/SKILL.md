---
name: day
description: Record, edit and export the daily "Gitropolis Day N" full-screen video for X and YouTube. Use when the user types /day (optionally with a day number).
---

# Gitropolis daily video

Produces `Day-N.mp4` (16:9, full frame, no frame, no padding, with voiceover) using HyperFrames TTS, Playwright and the OpenScreen MCP tools.
Site: https://www.gitropolis.space

## Inputs
- Day number N: from the argument (`/day 3`). If omitted, read `.claude/skills/day/state.json` (`{"lastDay": n}`) and use n+1. Confirm N in one line, then continue.

## 1. Gather today's changes (for the narration)
- `curl -s "https://www.gitropolis.space/api/leaderboard?limit=10"` and save the result to `.claude/skills/day/snapshots/day-N.json` (create the folder).
- If `snapshots/day-(N-1).json` exists, diff the top 10: new entries, rank moves, new #1, commit-count jumps. Pick 2-3 headline facts.
- If the Supabase MCP is authenticated, read richer numbers from the developers table (read-only SELECT: username, public commits, rank, joined today, language) and use them for the narration. Otherwise the API snapshot is enough.
- Never include private data; usernames and public commit counts only.

## 2. Script (fixed intro and outro, variable middle)
1. "Welcome to Gitropolis, a city built by developers' commits."
2. "It's Day N. Let's see what changed and explore."
3. Middle: today's 2-3 headline facts, in the order they appear on screen.
4. Outro: "Find your tower at gitropolis.space. See you tomorrow on Day N+1."

Print the full script for the user before recording. They read it aloud as narration (microphone is recorded). Keep the total under about 60 seconds.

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
