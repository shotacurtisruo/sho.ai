# sho.ai

An AI version of me that answers questions about my work, school and projects. It shares its look with [shotacurtisruo.cc](https://shotacurtisruo.cc).

## Changing things

- **What it knows**: the `.txt` files in `data/personal`. Everything in there is public, both in this repo and through the chatbot.
- **Profile picture**: replace `public/pfp.jpg` (strip its metadata first, phone photos carry GPS). Adjust the crop with `PORTRAIT.focus` in `lib/site.ts`.
- **Starter questions**: `STARTERS` in `lib/site.ts`.
- **Model**: set `GEMINI_MODEL`.

## Voice journal

`/journal` is a private page that asks a few questions a day. You talk, AI tidies it up, and you choose what the chatbot may know.

- Raw entries and approved lines are stored in the private `sho-journal` repo. The chatbot reads only `published.json`, live, so no redeploy is needed.
- Gemini reads the entries to clean them up and to pick the next day's questions. On its free tier, Google may use and review what you send.
- Needs `JOURNAL_PASSWORD` and `JOURNAL_GITHUB_TOKEN` (see `.env.example`). Changing the password signs every device out.

## Getting Started

### Prerequisites

- Node.js 18+ installed
- A Google Gemini API key (get one from [Google AI Studio](https://makersuite.google.com/app/apikey))

### Installation

1. Clone the repository:
```bash
git clone https://github.com/shotacurtisruo/sho.ai.git
cd sho.ai
```

2. Install dependencies:
```bash
npm install
```

3. Set up your environment variables:
```bash
cp .env.example .env.local
```

4. Edit `.env.local` and add your Gemini API key:
```
GEMINI_API_KEY=your_api_key_here
```

### Running the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the application.

## Project Structure

- `/app` - page, theme (`globals.css`) and the `/api/chat` route that calls Gemini
- `/components` - home screen, conversation, composer, past chats, cursor ink
- `/hooks/use-chat.ts` - chat state: asking, streaming, stopping, retrying, saving
- `/app/journal`, `/app/api/journal`, `/lib/journal`, `/components/journal` - the voice journal
- `/lib` - site content, Gemini and chat helpers
- `/data/personal` - what the chatbot knows

## Technologies Used

- **Next.js 15** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **Framer Motion** - Animations
- **Google Generative AI** - AI chat functionality
- **Lucide React** - Icons

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme).

Don't forget to add your `GEMINI_API_KEY` environment variable in the Vercel project settings!

## License

MIT
