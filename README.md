<div align="center">

# AgentHarcamaTakip

**Your subscriptions, card spending and installments on one screen.**<br>
Your AI agent reads them from your Gmail and writes them to your own Google Sheet. The panel shows them.

**English** · [Türkçe](README.tr.md)

[Setup](#setup) · [How it works](#how-it-works) · [Your data](#where-is-your-data) · [License](#license)

<img src="docs/cover.png" alt="The panel on two phones: overview and installments, with sample data" width="100%">

</div>

## Setup

Paste this into **Claude Code** or **Codex**:

```text
Clone https://github.com/aorhan/AgentHarcamaTakip
and set it up by following docs/en/setup.md.
```

It runs like an installer: the agent offers options at each step, you choose, it does the work.

| Step | What you choose |
|---|---|
| 1. Location | Netlify, Vercel, this computer or your own server |
| 2. Sample panel | Look around first, then continue |
| 3. Google connection | The agent prepares it, or you do |
| 4. Sheet | You create an empty sheet and share it |
| 5. Panel | It opens with your password |
| 6. Who fills the sheet | Duet, Dot or a normal chat |

If you stop halfway, say "continue setup".

<details>
<summary><b>Just try it with sample data</b></summary>

No Google account needed. Requires Node.js 22.18 or newer.

```bash
git clone https://github.com/aorhan/AgentHarcamaTakip
cd AgentHarcamaTakip
npm ci
npm run dev
```

Then open http://127.0.0.1:3000.

</details>

## How it works

```mermaid
flowchart LR
  A["Your Gmail"] -->|reads| B["Claude Duet<br>or ChatGPT Dot"]
  B -->|writes every day| C["Your Google Sheet"]
  C -->|shows| D["Your panel"]
```

| If you install with | The sheet is filled by | Guide |
|---|---|---|
| Claude Code | Claude Duet | [Connect Duet](docs/en/duet.md) |
| Codex | ChatGPT Dot | [Connect Dot](docs/en/dot.md) |

Claude Code and Codex cannot start these agents for you. Setup gives you a ready text; you paste it into Duet or Dot once.

## What it shows

<img src="docs/screens.png" alt="Overview, Subscriptions, Spending and Installments screens with sample data" width="100%">

- **Overview:** monthly subscription total, next installment, latest card spending, upcoming renewals.
- **Subscriptions:** active and cancelled ones, with payment history. "Mark as cancelled" removes one from the total; it does not cancel the service itself.
- **Spending:** card statements, categories, the last 6 months.
- **Installments:** the next 12 months, plus fixed costs you add by hand.

Amounts can be in TRY, USD or EUR. Bank logos cover Turkish banks; other cards show an initial.

## Where is your data?

- The sheet is in your Google account and the panel is on your computer, your server or your Netlify/Vercel account. This project has no server of its own.
- The agent that reads your email is Claude or ChatGPT; their privacy terms apply.
- The panel does not connect to your bank or make payments. Card numbers are not written to the sheet.
- The agent can make mistakes. Compare the amounts with your statement.
- The panel opens with a password. Change it on the `PANEL_PASSWORD` line of `.env.local` (at least 12 characters).

## Language

The panel opens in English or Turkish, following your browser. To fix it, add `PANEL_LANG=en` or `PANEL_LANG=tr` to `.env.local`. "Today" follows Istanbul time; set `PANEL_TIMEZONE` to change it, for example `America/New_York`.

## License

The source is available, commercial use is not allowed: [PolyForm Noncommercial 1.0.0](LICENSE.md). You can use it for yourself, change it and share it under the same terms. You cannot sell it or use it in a paid service or for company work. This is a short summary; the license text is what applies.

Fonts and logos have their own terms in [licenses](licenses). Service logos come from [Simple Icons](https://simpleicons.org/) (CC0) and LobeHub (MIT). Trademarks belong to their owners; this project is not affiliated with any of them.
