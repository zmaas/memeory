# memeory

A tiny, privacy-first capture-and-search app built because I was always in the use case of "oh, I have something saved about that"—but could never find it with existing tools.

memeory keeps everything on device, does OCR locally, and gives you a fast fuzzy search over what you’ve saved. It’s a small portfolio piece to show practical product engineering beyond academic work.

## The "I know I saved that somewhere" problem

Screenshots, receipts, whiteboard photos, snippets—most tools either:
- make your data leave your device,
- bury content in albums or folders, or
- don’t search the text that actually matters.

memeory solves this by extracting text on device and indexing it locally so you can quickly search across your captures without giving up privacy.

## Privacy-first architecture

✅ Zero data leaves your device  
✅ On-device OCR with Google MLKit  
✅ Local-only storage with SQLite  
✅ Fuzzy search that runs entirely on device

```
[User Device]
│
├─ Capture (camera / gallery)
│         │
│         └─ MLKit OCR (on device) → Text Extraction
│                              │
│                              └─ Store: SQLite (local only)
│
└─ Search (query) → Fuzzy Matching (local) → Ranked Results
```

Planned: On-device semantic embeddings once torchexec is mature enough for a smooth mobile integration.

## Tech stack

- UI: React Native + Expo, Material Design styling
- OCR: Google MLKit Vision (on-device)
- Search: Fuzzy search (current), embeddings planned
- Storage: SQLite (local database)
- Notable modules:
  - src/hooks/useImageProcessing.ts — image preprocessing pipeline
  - src/hooks/useSemanticSearch.ts — fuzzy matching/search strategy
  - src/services/database.ts — SQLite access layer

## Why this is interesting (portfolio)

- Privacy-constrained product design: all core functionality runs on device
- Practical OCR + search pipeline for real-world screenshots and docs
- Clear path to future semantic search with on-device embeddings

## Getting started

Prereqs:
- Node.js and npm
- Android tooling (since MLKit requires native libs)
- Expo CLI

Install dependencies:
```bash
npm install
```

Because MLKit requires native modules, prebuild Android before running:
```bash
npx expo prebuild --platform android
```

Run the app:
```bash
npx expo start
```

- Open on Android (device or emulator). iOS support depends on equivalent native setup and is not the default path for MLKit in this project.
- If using a physical device, scan the QR with Expo Go or run via Android Studio.

## Current status and roadmap

- v0: On-device OCR + fuzzy search + local SQLite storage
- Next:
  - On-device embeddings (torchexec) to enable semantic search
  - Better capture flows (batch import, quick actions)
  - Lightweight sharing UX while preserving on-device defaults

## Notes on privacy

- No network calls are made for OCR or search.
- Data is stored in SQLite locally on the device.
- If sharing features are enabled in the future, they will be explicit and opt-in.

## License

MIT
