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
- **Egyptian voice** for every word and dialogue line. With a free Gemini key, Gemini's text-to-speech speaks with a
  Cairo accent and gives each character their own voice (clips are cached in the browser so each is made once).
  Without a key, or when the free limit runs out, the device's best Arabic voice is used; Egyptian ones
  ("Salma"/"Shakir" in Microsoft Edge, "Hoda" on Windows) are picked first, and a voice can be chosen in Settings.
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
- `audio.js`: speech (Gemini text-to-speech with a Cairo accent, or device voices)
- `vendor/anthropic-sdk.js`: the Anthropic TypeScript SDK bundled for the browser. Rebuild with
  `npm i @anthropic-ai/sdk esbuild` and
  `npx esbuild tools/anthropic-entry.js --bundle --format=esm --platform=browser --minify --outfile=vendor/anthropic-sdk.js`.

## Run locally

`python3 -m http.server 8000`, then open `http://localhost:8000/`.

## Hosting on GitHub Pages

In the repo's *Settings → Pages*, choose *Deploy from a branch*, branch `main`, folder `/ (root)`.
Every push to `main` republishes the site.
