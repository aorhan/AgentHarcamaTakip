# Setup wizard

[Türkçe](../tr/kurulum.md)

The agent doing the setup (Claude Code or Codex) follows this file. Setup works like an installer you click through with "Next, Next": the agent does the work, the user only chooses.

## Rules for the agent

**Questions**
- Ask every **Ask** block below with your multiple-choice tool: `AskUserQuestion` in Claude Code, `request_user_input` in Codex. If the tool is not available, show the same options as a numbered list and let the user reply with a number. Never bury the options in a paragraph.
- Ask one question at a time and wait for the answer. Put the recommended option first and mark it "(recommended)".
- Skip questions the user has already answered.
- Start each step with one line: `Step 3/6 · Google connection`. End it with one line saying what happened. Leave out command output and technical detail.

**Work**
- Run the commands yourself. When the user has to do something by hand, give the link and ask for one thing at a time.
- If a step fails, give the reason in one sentence and ask: **Try again**, **Try another way** (if there is one), **Stop here**.
- Never read, print or commit the contents of the key file, `.env.local` or the password.
- In the user's accounts, create only what the option they picked says.
- Speak English with the user. If they write in Turkish, switch to the [Turkish guide](../tr/kurulum.md).
- Do not restart a half-finished setup. If `node_modules` exists, the install in step 2 is done. If `.env.local` exists, steps 3 and 4 are done (check that the file exists, do not read it).

## Step 1/6 · Where should it run?

Ask before running any command.

**Ask:** Where should the panel run?
- **Netlify (recommended)**: Opens from your phone anywhere, no server needed.
- **Vercel**: The same, if you have a Vercel account.
- **This computer**: Stays off the internet and opens only on this computer.
- **My own server**: Installed with Docker.

The answer is used in step 5. It can be changed later.

## Step 2/6 · Sample panel

Node.js 22.18 or newer is required. If it is missing, ask before installing it.

    npm ci
    npm run dev

Run the server in the background and give the user http://127.0.0.1:3000.

**Ask:** The sample panel is open. Shall we connect your own data?
- **Continue (recommended)**: We connect your Google Sheet.
- **Stop here**: The sample panel stays. Say "continue setup" later.

If they continue, stop the server you started. If port 3000 is taken, use `npm run dev -- -p 3001`.

## Step 3/6 · Google connection

The panel reads the sheet through a Google service account. It is free and needs no billing.

**Ask:** Who should prepare the Google connection?
- **You do it (recommended)**: I install Google's command line tool and create a project, Sheets access, a service account and a key. You only sign in to Google.
- **I'll do it**: Four short steps in the browser, one at a time. Nothing is installed on your computer.
- **I have a key**: Give me the path of your service account JSON file.

### You do it

1. Install `gcloud` if it is missing. On macOS with Homebrew: `brew install --cask gcloud-cli`. On Windows: `winget install Google.CloudSDK`. Otherwise follow the [official install page](https://docs.cloud.google.com/sdk/docs/install).
2. Run `gcloud auth login`. A browser opens and the user signs in with a personal Google account.
3. The project ID must be unique, so end it with random letters and digits:

       gcloud projects create spending-<random>
       gcloud services enable sheets.googleapis.com --project <project>
       gcloud iam service-accounts create panel --project <project>
       gcloud iam service-accounts keys create "$HOME/servis-hesabi.json" --iam-account panel@<project>.iam.gserviceaccount.com

The service account is brand new, so if the last command says "not found", wait 10 seconds and repeat it.

If creating the project is refused because of the terms of service, the user has to open https://console.cloud.google.com once and accept them. Then try again.

### I'll do it

Give each item in its own message. After each one ask: **Done, next** / **I'm stuck**.

1. Create a project at https://console.cloud.google.com/projectcreate.
2. Press **Enable** at https://console.cloud.google.com/apis/library/sheets.googleapis.com.
3. Create a service account at https://console.cloud.google.com/iam-admin/serviceaccounts. It needs no role.
4. In the account's **Keys** tab choose **Add key > Create new key > JSON**. A file downloads; ask for its path.

Either way, company accounts may block key creation. Use a personal Google account in that case.

## Step 4/6 · Sheet

Get the service account's email:

    npm run setup -- --lang en --key "<JSON path>"

Give the user that email in a form they can copy and ask them to: open a **new, empty** sheet at https://sheets.new, add the email as **Editor** under **Share**, and paste the sheet's link here. Then:

    npm run setup -- --lang en --key "<JSON path>" --sheet "<link>"

This creates the tabs, writes `.env.local` and generates the panel password. Existing rows are left alone.

Ask the next question only if the key was created during this setup. If the user brought their own key, leave the file alone.

**Ask:** The sheet is connected. The key file on your computer is no longer needed. Delete it?
- **Delete (recommended)**: The panel keeps its own copy in `.env.local`.
- **Keep**: The file stays where it is. Do not share it.

## Step 5/6 · Open the panel

If they chose **This computer**, run `npm run build`, then `npm start` in the background, and give them http://127.0.0.1:3000.

If they chose **Netlify** or **Vercel**, ask first, then follow that section of [publish.md](publish.md).

**Ask:** What should the site be called?
- **spending-<random> (recommended)**: A name that is hard to guess.
- **I'll type one**: Any name you like, if it is free.

If they chose **My own server**, follow the Docker section of [publish.md](publish.md).

Once the panel is open, tell the user the password is on the `PANEL_PASSWORD` line of `.env.local`.

**Ask:** Could you sign in to the panel?
- **Yes, next**: The sheet is still empty. We fill it in the last step.
- **No**: Ask what they see and fix it.

## Step 6/6 · The agent that fills the sheet

If you are Claude Code the recommended option is Duet; if you are Codex it is Dot. Put it first.

**Ask:** Who should read your spending from Gmail and write it to the sheet?
- **Claude Duet**: Runs by itself every day. Follow [duet.md](duet.md).
- **ChatGPT Dot**: Runs by itself every day. Follow [dot.md](dot.md).
- **A normal chat**: If you have neither. Paste the same text into a Claude or ChatGPT chat; it runs when you ask.
- **Later**: The panel stays empty. Say "continue setup" when you are ready.

Produce the task text with `npm run writer -- duet` or `npm run writer -- dot` and give it in a form they can copy. When the user says the first write is finished, run `npm run check`; every tab should show ✓.

## Finish

Give a short summary: the panel's address, the sheet's link, which file holds the password, and who fills the sheet.
