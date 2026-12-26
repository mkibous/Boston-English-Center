https://boston-english-center-nine.vercel.app/
# Boston English Center

An interactive, responsive English lesson built with the Next.js App Router. The lesson uses short slides, practice activities, spoken dialogue, saved learner progress, and dark/light themes.

## Frontend architecture

- `app/page.tsx` renders the lesson reader at the site root.
- `app/layout.tsx` provides the shared HTML layout, page metadata, Geist fonts, and global stylesheet.
- `app/lesson-reader.tsx` is the client-side reader. It owns slide navigation, theme and progress state, activity interactions, and rendering for each slide type.
- `app/lesson-data.ts` holds slide definitions, dialogue, vocabulary, quiz questions, video links, and practice answers separately from the UI.
- `app/globals.css` imports Tailwind CSS and defines theme tokens, responsive reader layout, scrollbar styling, and shared component styles.

The reader maps each slide's `kind` to its activity component. Shared components handle repeated patterns such as matching cards; quiz, vocabulary, dialogue, sentence-building, phrase-sorting, writing, and reflection activities manage their own interactions. The header, slide navigation, progress indicator, and footer provide a consistent frame around each activity.

Activity state is validated and stored with versioned keys in browser `localStorage`. This preserves the current slide, theme, and in-progress answers when learners navigate away and return. Layout and controls adapt for desktop, tablet, and mobile, and motion respects the browser's reduced-motion preference.

## Libraries and browser APIs

- **Next.js 16 / React 19** provide the App Router, page shell, and interactive component model.
- **TypeScript** checks lesson data, state, and component interfaces.
- **Tailwind CSS 4** provides responsive utility styling; CSS variables in `globals.css` keep dark and light palettes consistent.
- **Framer Motion** animates slide changes and lesson interactions, with reduced-motion support.
- **`@dnd-kit/core`** powers accessible drag-and-drop card activities, including pointer and keyboard interactions.
- **Web Speech API** reads dialogue and vocabulary aloud without adding an audio dependency.

## Run locally

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
