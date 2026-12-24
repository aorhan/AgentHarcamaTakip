# AgentHarcamaTakip

A bilingual (English, Turkish) Next.js panel for subscriptions, card spending and installments kept in Google Sheets. Claude Duet or ChatGPT Dot fills the sheet, the panel shows it.

**If the user wants to install it**, run the setup wizard step by step: `docs/tr/kurulum.md` if they write in Turkish, otherwise `docs/en/setup.md`. Ask each question with your multiple-choice tool (`AskUserQuestion`, `request_user_input`), one at a time, and do the work yourself.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development. Sample data when there is no `.env.local` |
| `npm run setup` (`kur`) | Prepares the sheet, writes `.env.local` |
| `npm run check` (`kontrol`) | Checks the sheet, read-only |
| `npm run writer -- duet` (`yazici`) | Text to paste into Duet or Dot |
| `npm test` | Tests. No network or real sheet; run `npm run build` first |

## Files

- `proxy.ts`, `app/access.ts`: password sign-in and session. With a sheet connected, every path needs a session.
- `app/sheets.ts`, `app/api/`: reading and writing Google Sheets.
- `app/model.ts`, `app/finance.ts`: row validation and calculations. Amounts are in minor units.
- `app/Panel.tsx`, `Cards.tsx`, `Debts.tsx`, `History.tsx`: screens.
- `app/lang.ts`, `app/en.ts`, `app/i18n.tsx`: languages. Interface text is written in Turkish as `t("…")`; add its English to `app/en.ts`.
- `docs/en/writer-task.md`, `docs/tr/yazici-gorevi.md`: the writing agent's task. If columns change, update both along with `app/model.ts` and `app/finance.ts`.

## Rules

- Never read, print or commit `.env.local`, the key file, the password or real spending data.
- Use only made-up data in tests and screenshots.
- Do not remove the session check. If the sheet cannot be read, show an error, never sample data.
- Keep the English and Turkish docs in step.
