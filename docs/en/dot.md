# Connecting ChatGPT Dot

[Türkçe](../tr/dot.md)

Dot is ChatGPT's agent that works in the background. Plans and countries can change; see the [OpenAI help page](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot). Codex cannot create a dot for you, so the last step is a paste.

1. Create a dot in the ChatGPT desktop app or a desktop browser. Mobile web is not supported.
2. Connect your Google account during setup or under **Plugins**. Read-only access is enough for Gmail; Drive/Sheets needs write access. This job does not need access to your local computer, so you can turn that off.
3. Copy the output of this command and paste it to your dot:

       npm run writer -- dot

4. Dot lists what it found. Check it and approve.
5. Look for the daily task under **Scheduled** in the sidebar.
6. After the first write, run `npm run check`.

If you do not have a dot, paste the same text into a normal ChatGPT chat with Gmail and Drive connected. The daily schedule will not run there.
