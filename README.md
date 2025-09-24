Puter AI Playground (Vercel-ready)
===================================

A static web app showcasing chat, image generation, text-to-speech, speech-to-text, and embeddings using Puter.js v2.

Quick start
-----------

- Open `index.html` locally, or
- Deploy to Vercel with one click or CLI.

Local
-----

Open `index.html` in a modern browser. Click "Connect Puter" to authorize then try the features.

Deploy to Vercel
----------------

Using CLI:

```bash
npm i -g vercel
vercel --yes --prod
```

Or connect the repo in the Vercel Dashboard; it will auto-detect a static site. No build step required.

Tech
----

- Script CDN: `https://js.puter.com/v2/`
- No server code required. Features run entirely in the browser.

Notes
-----

- Microphone permission is required for STT.
- Some models may vary by availability. Try alternatives in the dropdowns.
- This starter uses optimistic shapes based on common AI SDKs for: `ai.chat.completions.create`, `ai.images.generate`, `ai.audio.speech.create`, `ai.audio.transcriptions.create`, and `ai.embeddings.create`.

License
-------

MIT


