# Kitaab Club

**Padho. Save karo. Share karo.** Keep the lines you love from physical books.

Built for the Sarvam Year-End Hackathon. Track: **Read More** (a New Year resolution).

**Live app: https://kitaab-club.netlify.app**

**Demo video: https://youtu.be/VprTQHqgDQ8**

No test account is needed. Go to https://kitaab-club.netlify.app/login and create an account with your own email: use a password of at least 8 characters, with a capital letter, a small letter, a digit and a symbol. No confirmation email is sent.

You underline something in a book, photograph it, and never find it again. Kitaab Club turns the highlighted part of that photo into text you can keep.

**A multimodal reading companion for Indian languages:** photograph a page, ask by voice, hear a line read aloud and translate it, in English and 22 Indian languages.

## What it does

- Landing page, email and password sign-in, and password reset
- Photograph a page: marker highlights are detected, and you can add or erase them with a finger
- Only the highlighted parts are sent to Sarvam Parse. It reads English and 22 Indian languages, and the language is detected for you
- Edit the text that comes back, or join a passage across two pages. Saved lines can be edited too
- Import up to 10 highlighted photos at once
- Translate a line between 23 languages, listen to it in 11, or ask your library by voice
- Reading journey with book stories, badges and recaps, and wraps for the week, month, year and each finished book
- Tap a word to see what it means in that line, in your language
- Add a book by photographing its cover, then check the details it fills in
- Save lines by book, with theme tags from Sarvam-105B
- Search your library, and ask it a question in your own words
- Daily reading streak (saving a line counts, or tap "I read today"), today’s line and share cards
- Install it as an app, and turn on a daily line notification if you want one (off by default)
- Export your lines as CSV or everything as a JSON backup, and delete your account

## Coming next

- A daily limit for AI text and speech calls

The full plan is in [docs/FEATURES.md](docs/FEATURES.md).

## Stack

- Next.js 16 and React 19
- Supabase for sign-in and Postgres, with Row Level Security
- Sarvam for all the AI (below)

## Sarvam products used

| Product | Used for |
|---|---|
| Parse | Reading the highlighted parts of a page, and book covers |
| Sarvam-105B | Theme tags, share captions, word meanings, cover details, recaps and book summaries |
| Sarvam-Translate (`sarvam-translate:v1`) | Translating a saved line |
| Bulbul (`bulbul:v3`) | Reading a line aloud |
| Saaras (`saaras:v3`) | Speaking a line or a question |
| Dictate | Turning a spoken book takeaway into clean text |
| Prism | Finding the saved lines that fit your question, and ranking book suggestions |

All calls are made from the server, so the API key never reaches the browser.

## Run it

You need Node 20.9 or newer, a [Supabase](https://supabase.com) project and a [Sarvam](https://www.sarvam.ai) API key.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the Sarvam and Supabase values. The three push values are needed only for the daily notification (see [docs/SETUP.md](docs/SETUP.md)). Never commit that file.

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

- Your page photo is not stored. Only the highlighted parts leave your device, to be read by Sarvam (a cover scan sends the whole cover photo).
- Database rules let each user see only their own rows.
- Looking up a word sends that saved line to Sarvam.
- Speaking a takeaway sends the recording, with your book titles and authors for spelling, to Sarvam.
- A daily line notification can show on a locked screen.

## Team

Solo project by Kush Munot.

## License

[MIT](LICENSE)
