# Publishing the panel

[Türkçe](../tr/yayin.md)

Do this after `npm run setup` has finished and `.env.local` exists. The panel will be on the internet, but it does not open without the password.

**Rules for the agent**
- Publish only where the user chose. The account and the site name are theirs.
- Signing in opens a browser. Wait for the user to approve.
- The environment variable commands can print values. Hide their output as shown below.
- Plans and prices change. If the user asks about cost, check the current page.

## Netlify

    npx netlify-cli login
    npx netlify-cli sites:create --name <site-name>
    npx netlify-cli env:import .env.local > /dev/null
    npx netlify-cli deploy --prod

In Windows PowerShell write `> $null` instead of `> /dev/null`. If there is more than one team, the second command asks which one. The last command builds the project on this computer and prints `https://<site-name>.netlify.app`. Netlify also puts `.env.local` in the server package; the package stays in the user's account and cannot be downloaded from the site.

## Vercel

    npx vercel login
    npx vercel link
    npx vercel env set --file .env.local --environment production > /dev/null
    npx vercel --prod

## Your own server (Docker)

    docker build -t harcama-takip .
    docker run -d --restart unless-stopped --env-file .env.local -p 127.0.0.1:3000:3000 harcama-takip

Put a reverse proxy that provides HTTPS in front of it, such as Caddy or nginx.

## After publishing

1. Open the address in a private window. The password screen should appear. If you see sample data, the environment variables were not loaded; load them and publish again.
2. The user signs in with `PANEL_PASSWORD` from `.env.local`.
3. Add the page to the phone's home screen.

To update, run `git pull` and repeat the last publish command. If the password changes, update the environment variable too and publish again.
