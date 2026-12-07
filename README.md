# Masri — learn Egyptian Arabic

A web app that teaches Egyptian Arabic (Cairene, "Masri") from scratch, with an AI tutor for conversation practice.
It is a static site with no build step, served by GitHub Pages at `https://<user>.github.io/masri/`.

## What's inside

- **31 lessons in 7 units** (about 500 words and phrases) across three levels:
  - *Beginner*: sounds and writing, greetings, essentials, numbers, introductions, family, feelings, food and cafés,
    shopping and haggling, getting around, time, home, health, weather and colors, work, questions, verb tenses,
    negation, adjectives, everyday expressions, making plans.
  - *Intermediate*: telling a story, "if" and wishes, "used to" and *illi*, object endings (*iddihuuli*), feelings and friendship.
  - *Advanced*: opinions and debate, polite work Masri (*7aDritak*, *ya fandim*), news and everyday issues, street slang, proverbs.
  Each lesson has grammar notes, vocabulary in Arabic script + transliteration + English, and a dialogue.
- **Illustrated conversations**: every dialogue plays out in a drawn scene (café, street, market, pharmacy, Nile…)
  with animated characters and speech bubbles. *Your turn* mode lets you play one character and pick what they say.
- **Talk practice** (no AI, no key): 8 branching conversations — ordering at an ahwa, a taxi ride, meeting a friend,
  haggling in Khan el-Khalili, the pharmacy, renting a flat, catching up with a friend, a job interview. The character
  speaks, you pick a reply, and the story follows your choice; wrong replies show a hint. Lines match the learner's
  gender (*3aayiz/3ayza*, *inta/inti*), and you get stars, points and a list of the phrases you used.
- **Egyptian voices**: every word, dialogue line and Talk line is recorded ahead of time, so it plays instantly with
  no key. With a `GEMINI_API_KEY` repository secret, each character gets their own Gemini voice with a Cairo accent;
  Microsoft's Egyptian voices, Shakir (male) and Salma (female), are always recorded too and fill any gaps.
  Text with no recording (the AI tutor's replies) uses Gemini's text-to-speech if the learner set a Gemini key,
  otherwise the device's best Arabic voice.
- **Quizzes**: meaning, "say it in Masri" and listening questions. Score 70% to complete a lesson.
- **Flashcards** with spaced repetition: words from finished quizzes come back for review on a schedule.
- **AI tutor**, powered by Google Gemini (free) or Claude: free conversation with Ustaz Karim, 14 illustrated role-plays from beginner to
  advanced (café, taxi, haggling, renting a flat, job interview, debate at the ahwa…), practice for any lesson, and grammar Q&A. It corrects mistakes and shows every sentence in
  Arabic script, transliteration and English. You can type in English, Franco (`izzayyak`) or Arabic, or speak
  into the mic in browsers that support speech recognition (Chrome, Edge).
- Progress, streak and points are saved in the browser.

## AI tutor setup

The tutor runs on the learner's own key, chosen in **AI Tutor** or **Settings**:

- **Google Gemini (free):** create a key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) with a Google
  account, no card needed. The free tier has daily limits, and Google may use free-tier conversations to improve its products.
  The app uses the `gemini-flash-latest` model and falls back to other Flash models if Google retires it; a model name can
  also be set under *Settings → Advanced*.
- **Claude (paid):** create a key at [platform.claude.com](https://platform.claude.com/) and add credit.

Keys are stored only in that browser's localStorage and sent only to Google or Anthropic. The lessons, conversations,
quizzes and flashcards work without a key.

The tutor's behaviour is in `buildSystemPrompt` in `tutor.js`; the Claude model is `MODEL` there.

## Files

- `index.html`, `styles.css`, `app.js`: the app (hash routing, lessons, quizzes, flashcards, chat UI)
- `lessons.js`: all lesson content and role-play scenarios. Add a lesson by adding an entry to `LESSONS`.
- `scenes.js`: the SVG scene backdrops and characters, and which scene and characters each lesson dialogue uses
- `tutor.js`: the Gemini and Claude calls and the tutor's prompt
- `conversations.js`: the Talk practice scripts. `{m|f}` in a line picks the form for a male or female learner.
- `audio.js`: speech (recorded clips first, then Gemini text-to-speech, then device voices)
- `audiokey.js`: names each recorded clip by a hash of its text (`audio/<voice>/<key>.mp3`)
- `tools/list-texts.mjs`, `tools/generate-audio.py`: list every spoken text and record it with
  [edge-tts](https://github.com/rany2/edge-tts). The *Record Egyptian audio* GitHub Action runs them whenever the
  lessons or conversations change and commits the new clips to `audio/` (only missing clips are recorded).
  To run it by hand: `pip install edge-tts lameenc`, `node tools/list-texts.mjs > texts.json`,
  `GEMINI_API_KEY=... python tools/generate-audio.py texts.json`.
  For the Gemini voices, add a Gemini key with billing turned on as the repository secret `GEMINI_API_KEY`
  (*Settings → Secrets and variables → Actions*). If Google's limits stop a run, the clips made so far are kept and
  the Action carries on every 6 hours until all are recorded.
  edge-tts uses the voice service behind Microsoft Edge's Read Aloud, which is free but not an official API.
- `vendor/anthropic-sdk.js`: the Anthropic TypeScript SDK bundled for the browser. Rebuild with
  `npm i @anthropic-ai/sdk esbuild` and
  `npx esbuild tools/anthropic-entry.js --bundle --format=esm --platform=browser --minify --outfile=vendor/anthropic-sdk.js`.

## Run locally

`python3 -m http.server 8000`, then open `http://localhost:8000/`.

## Hosting on GitHub Pages

In the repo's *Settings → Pages*, choose *Deploy from a branch*, branch `main`, folder `/ (root)`.
Every push to `main` republishes the site.
