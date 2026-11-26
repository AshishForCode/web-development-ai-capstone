# Experiment 11: AI Content Generator

## 1. Aim

To create a responsive AI content-generation application for blog posts, emails, Instagram captions, X threads, and LinkedIn posts. The app supports topic, tone, length, and key-point inputs, validates requests on the server, and remains usable with consistent format-aware demo templates when no AI API key is configured.

## 2. Tools

| Tool | Purpose |
| --- | --- |
| Node.js 18.17+ and npm | Run the application, manage dependencies, and execute tests |
| Express.js | Serve the user interface and expose the content-generation API |
| OpenAI Chat Completions API (optional) | Generate AI drafts when `OPENAI_API_KEY` is configured |
| HTML, CSS, and browser JavaScript | Build the responsive content studio and its controls |
| Node.js built-in test runner | Check API validation, required output formats, demo mode, and token budgets |
| Microsoft Edge / browser | Open and capture the running application |

## 3. Architecture / Workflow

The browser loads the static app from `public/`. Users choose one of five formats, enter a 3–1000-character topic, select a tone and length, and optionally add key points. The browser sends the inputs to `POST /api/generate`. The Express route validates the format, topic, tone, length, and key-points data and returns HTTP 400 with a per-field `details` object for invalid requests.

The generator builds a format- and tone-specific prompt with an explicit target word range. Length selects a matching `max_tokens` budget for OpenAI. If `OPENAI_API_KEY` is not set, deterministic local templates provide the same type-specific structure without making an external request. The browser displays the result and character count, supports copy and `.md` / `.txt` downloads, and keeps up to eight drafts in session history.

```text
Writer → Content Studio → Express API → Request validation
                                      ├─ OpenAI (optional)
                                      └─ Format-aware demo templates
Writer ← Result + character count ← JSON response
```

The format guides enforce: a Markdown SEO title, introduction, sections, and CTA for blogs; a subject line, greeting, short body, and sign-off for email; a hook, engaging body, and individual hashtags for Instagram; a numbered 4–8 post thread with a hook and CTA for X; and a hook, insight bullets, takeaway, and hashtags for LinkedIn.

## 4. Procedure

| Step | Procedure | Result |
| --- | --- | --- |
| 1 | Install Node.js 18.17 or newer and run `npm install` in `Exp11-Content-Generator`. | Express and dotenv dependencies are available. |
| 2 | Optionally copy `.env.example` to `.env` and set `OPENAI_API_KEY` and `OPENAI_MODEL`. | The OpenAI key stays on the server; leaving it unset enables local demo mode. |
| 3 | Run `npm start` and open `http://localhost:3000` (or the configured `PORT`). | The content studio and API are available. |
| 4 | Choose a type card, enter a topic, and select a tone and length. Add key points if needed. | The browser prepares a structured content request. |
| 5 | Select **Generate content**. | The validated API returns an AI-generated draft or a format-aware demo draft. |
| 6 | Review the character count; copy, download as `.md` or `.txt`, or restore a draft from history. | The generated draft can be reused or refined. |
| 7 | Run `npm test`. | Validation, format constraints, demo behavior, tone prompts, and length budgets are checked. |

## 5. AI prompt used

> Build an AI content generator web app for blogs, emails, Instagram, X threads, and LinkedIn. Accept type, a 3–1000 character topic, tone (professional, casual, friendly, witty, persuasive), length (short, medium, long), and optional key points. Validate each field against explicit whitelists and return HTTP 400 with per-field details on invalid input. When OPENAI_API_KEY exists, generate content via the server-side OpenAI Chat Completions API; otherwise use deterministic demo templates that follow each type's format guide. Map length to both max_tokens and an explicit word-count instruction. Keep tone changes specific to diction and sentence rhythm. Build a responsive UI with format cards, topic example chips, tone and length selectors, key-points field, loading state, result panel with character count, copy and .md/.txt download actions, and session history. Add focused Node.js tests and document the experiment aim, tools, workflow, procedure table, prompt, screenshot, and conclusion in redeme.md.

## 6. Output screenshot of app

![AI Content Generator running in local demo mode](screenshots/ai-content-generator.png)

The screenshot shows the content studio with its five format cards, generation controls, and local demo mode.

## 7. Conclusion

The experiment delivers an end-to-end content workflow with five platform-specific formats, distinct tone guidance, length-aware AI requests, and server-side validation. Local demo templates keep every content type usable without credentials. Drafts can be copied, downloaded, and restored from session history.
