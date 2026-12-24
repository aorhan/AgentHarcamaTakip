---
name: kur
description: Installs the AgentHarcamaTakip panel from start to finish. Use when the user says "set up", "install", "continue setup", "kur", "kurulum yap", "kuruluma devam et" or "tablomu bağla".
---

Read `docs/tr/kurulum.md` if the user writes in Turkish, otherwise `docs/en/setup.md`, from the repository root. Go through its six steps in order like an installer. Ask each question with your multiple-choice tool (`AskUserQuestion`, `request_user_input`), one at a time; without it, use a numbered list. Do the work yourself, the user only chooses.
