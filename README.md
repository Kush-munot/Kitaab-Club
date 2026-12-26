# Kitaab Club

**Padho. Save karo. Share karo.** Keep the lines you love from physical books.

Built for the Sarvam Year-End Hackathon, Read More track.

You underline something in a book, photograph it, and never find it again. Kitaab Club turns the highlighted part of that photo into text you can keep.

## What works today

- Landing page, email and password sign-in, and password reset
- Photograph a page: marker highlights are detected, and you can add or erase them with a finger
- Only the highlighted parts are sent to Sarvam Parse, in English, Hindi or Sanskrit
- Edit the text that comes back, or join a passage across two pages
- Scan a cover to add a book, or import up to 10 highlighted photos
- Translate a line, listen to it, or ask your library by voice
- Reading journey with book stories, badges and recaps
- Save lines by book, with theme tags from Sarvam-105B
- Search your library, and ask it a question in your own words
- Daily reading streak (saving a line counts, or tap "I read today"), today’s line and share cards

## Coming next

- A daily limit for AI text and speech calls

The full plan is in [docs/FEATURES.md](docs/FEATURES.md).

## Stack

- Next.js 16 and React 19
- Supabase for sign-in and Postgres, with Row Level Security
- Sarvam for reading text from images

## Run it

You need Node 20.9 or newer, a [Supabase](https://supabase.com) project and a [Sarvam](https://www.sarvam.ai) API key.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the three values. Never commit that file.

3. To use your own Supabase project, set up its tables and sign-in settings:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   npx supabase config push
   ```

4. Start the app and open http://localhost:3000:

   ```bash
   npm run dev
   ```

More on the database and sign-in settings is in [docs/SETUP.md](docs/SETUP.md).

## Privacy

- Your page photo is not stored. Only the highlighted parts leave your device, to be read by Sarvam.
- Database rules let each user see only their own rows.

## License

[MIT](LICENSE)
