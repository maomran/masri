# Masri — learn Egyptian Arabic

A web and iPhone app for learning the Arabic spoken in Cairo. Live at https://maomran.github.io/masri/.
No build step for the web: plain HTML, CSS and JavaScript modules.

## What's inside

- **Learn**: 31 lessons in 7 units, from *Foundations* to *Speak Like a Cairene* (about 500 words and phrases), laid out
  as a journey down Egypt: Alexandria, Cairo, Khan el-Khalili, Giza, the Nile, Luxor and Abu Simbel, with the lessons
  as stops along the river. A *List* view shows them by level (Beginner · Intermediate · Advanced) instead.
  Each lesson opens on its vocabulary as flashcards: hear the word, flip for the meaning, then *I know it* or
  *Still learning*. Each lesson also has an illustrated conversation (watch it, or play one part), a quiz and short tips.
- **Quiz**: every Talk conversation is also a quiz. A character says their line and you pick the right reply (or
  say it out loud: where speech recognition isn't available, as in an iPhone home-screen app, you record yourself and
  compare with the native voice), say what they meant, build your reply from word tiles, or pick the reply you heard. A *Mixed quiz*
  draws lines from all of them. Word flashcards (spaced review, Leitner boxes) are linked at the bottom of the Quiz tab.
- **Talk**: 16 branching conversations, from ordering at an ahwa, taking a taxi, checking into a hotel and eating
  koshari to haggling for a camel at the pyramids, dinner with a friend's family, getting a repair done, a job interview
  and the Ahly-or-Zamalek debate. Each plays like a short video: the camera cuts to whoever is speaking, subtitles
  light up word by word, and on your turn it stops for you to pick a reply or say it out loud (the mic works in
  browsers with speech recognition, such as Chrome and Safari). The story follows your choice; wrong replies show a hint. Lines match the learner's gender (*3aayiz/3ayza*, *inta/inti*).
- **Egyptian voices**: every word and line is recorded ahead of time with Microsoft's Egyptian neural voices,
  Shakir (men) and Salma (women), so it plays instantly, for free, with no key. The device's Arabic voice is only a
  last resort.
- **Settings** is a grid of pages (You, Appearance, Progress, Reading Franco) with a version check at the
  bottom. Appearance has light, dark, or match-the-device themes.
- Progress, streak and points are saved on the device.

## Files

- `index.html`, `styles.css`, `app.js`: the app (hash routing, Learn, flashcards, quizzes, Review, Talk, Settings)
- `lessons.js`: the units and lessons. Add a lesson by adding an entry to `LESSONS`.
- `map.js`: draws the Learn map (river, landmarks, lesson stops).
- `conversations.js`: the Talk scripts. `{m|f}` in a line picks the form for a male or female learner.
- `scenes.js`: the SVG scenes and characters, and which characters each lesson conversation uses
- `audio.js`: plays the recorded clips, or the device voice when there is none
- `audiokey.js`: names each recorded clip by a hash of its text (`audio/<voice>/<key>.mp3`)
- `tools/list-texts.mjs`, `tools/generate-audio.py`: list every spoken text and record it with
  [edge-tts](https://github.com/rany2/edge-tts). The *Record Egyptian audio* GitHub Action runs them whenever the
  lessons or conversations change and commits the new clips to `audio/` (only missing clips are recorded).
  By hand: `pip install edge-tts lameenc`, `node tools/list-texts.mjs > texts.json`, `python tools/generate-audio.py texts.json`.
  edge-tts uses the voice service behind Microsoft Edge's Read Aloud, which is free but not an official API.
- **Gemini voices for the characters**: with a `GEMINI_API_KEY` repository secret (Settings → Secrets and variables →
  Actions; billing on), the Action also records every line the conversation characters say (Talk and the lesson
  dialogues) in each character's own Gemini voice, and every vocabulary word in Ustaz Karim's voice (about 1,160
  clips), in Cairo Arabic, and the app plays those first.
  The key is used only by the Action, never by the app. Each TTS model allows about 100 clips a day, so a run moves
  down a chain of models (`gemini-3.8-flash-tts` → `gemini-2.5-flash-preview-tts` → `gemini-3.8-flash-lite-tts`) and
  the run every 6 hours carries on where it stopped. Spending is totalled in `audio/gemini-usage.json` and the run stops
  at US$3.60 (about C$5) by default. *Run workflow* also takes a clip limit, a redo (`all` or a voice such as
  `charon`), a model list and a budget. Conversations are made first, then the words; until a clip is made, Microsoft's voice plays.
- `ios/`, `capacitor.config.json`, `tools/build-www.mjs`: the iPhone app (below)

## Run locally

`python3 -m http.server 8000`, then open `http://localhost:8000/`.

## Hosting on GitHub Pages

In the repo's *Settings → Pages*, choose *Deploy from a branch*, branch `main`, folder `/ (root)`.
Every push to `main` republishes the site.

## iPhone app

The iPhone app is the same web app inside a native shell ([Capacitor](https://capacitorjs.com/)). The recordings are
bundled, so it works offline, and the sound plays even with the ringer switch on silent.

On a Mac with Xcode 16 or later:

```sh
npm install
npm run ios        # copies the app into www/, syncs it into ios/, and opens Xcode
```

In Xcode, select the *App* target → *Signing & Capabilities*, pick your team (a free Apple ID works for your own
phone), plug in the iPhone and press ▶. The bundle id is `com.maomran.masri`; change it there if it is taken.
After changing the web app, run `npm run sync` and build again.
