# Connecting Claude Duet

[Türkçe](../tr/duet.md)

Duet is Claude's agent that works in the background. It is available on Pro, Max, Ultra and Team plans, and not yet for accounts billed in the EEA, the UK or Switzerland ([announcement](https://claude.com/resources/articles/claude-duet)). Claude Code cannot start Duet for you, so the last step is a paste.

1. Turn on the **Gmail** and **Google Sheets** connectors in your claude.ai account. The Google Drive connector alone cannot write cells.
2. Copy the output of:

       npm run writer -- duet

3. Open [claude.ai/duet](https://claude.ai/duet) or the Duet app and paste the text.
4. Duet lists what it found. Check it and approve.
5. Look for the daily task under **Tasks > Scheduled** in Duet.
6. After the first write, run `npm run check`.

If you do not have Duet, paste the same text into a normal Claude chat with Gmail and Sheets connected. The daily schedule will not run there.
