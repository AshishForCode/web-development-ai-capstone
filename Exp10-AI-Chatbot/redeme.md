# Experiment 10: AI Chatbot

## 1. Aim

To build a responsive AI-powered campus helpdesk chatbot that answers common questions about admissions, courses, fees, hostels, facilities, placements, exams, and contact information. The chatbot supports conversational sessions and provides a useful FAQ demo mode when no AI API key is configured.

## 2. Tools

| Tool | Purpose |
| --- | --- |
| Node.js 18.17+ | Run the application and its tests |
| Express.js | Serve the website and chatbot API |
| HTML, CSS, and JavaScript | Build the responsive chat interface |
| OpenAI Chat Completions API (optional) | Generate AI responses when an API key is configured |
| Node.js built-in test runner | Test FAQ matching and response word limits |
| Microsoft Edge | Open the app and capture its screenshot |

## 3. Architecture / Workflow

1. The browser loads the chat page and requests `GET /api/chat/config` to display the assistant name, provider badge, and demo-mode notice.
2. The visitor submits a message or selects one of the four suggestion chips. The browser sends `POST /api/chat` with the message and, when available, the session ID.
3. The Express route validates the request. It creates a session ID if needed and keeps the latest 12 chat messages in server memory.
4. With an OpenAI API key configured, the server sends the system prompt and recent conversation history to OpenAI. Otherwise, it matches the message to a campus FAQ topic and returns a safe demo answer.
5. The server responds with the reply, session ID, active provider, and demo flag. The page renders the assistant bubble and scrolls to the latest message.
6. The visitor can start a new chat. The browser calls `DELETE /api/chat/:sessionId`, and the server clears that session history.

```text
Visitor → Chat UI → Express API → OpenAI (optional)
                              ↘ FAQ demo responder
Visitor ← Chat UI ← JSON reply + session ID
```

## 4. Procedure

| Step | Action | Result |
| --- | --- | --- |
| 1 | Install Node.js 18.17 or newer and run `npm install` in `Exp10-AI-Chatbot`. | Project dependencies are installed. |
| 2 | Copy `.env.example` to `.env`; configure `COLLEGE_NAME`, `ASSISTANT_NAME`, and `CONTACT_EMAIL`. | The assistant uses the selected organization details. The current defaults are Medha AI, RGUKT RK Valley, and a placeholder email that should be replaced before publishing. |
| 3 | Optionally add `OPENAI_API_KEY`; leave it blank to use FAQ demo mode. | The configured AI provider or keyless demo responder is selected. |
| 4 | Run `npm start` and open `http://localhost:3000`. | The chatbot interface and API are available. |
| 5 | Ask a question, use a suggestion chip, and ask a follow-up. | The chatbot answers from the FAQ or AI provider and maintains the current session history. |
| 6 | Select **New chat**. | The current session history is deleted and the welcome message is restored. |
| 7 | Run `npm test`. | FAQ topics, follow-up matching, safe handling of exact details, and the reply word limit are checked. |

The API also exposes `GET /api/health`, `GET /api/chat/config`, `POST /api/chat`, and `DELETE /api/chat/:sessionId`. Chat requests require a non-empty message of at most 2000 characters.

## 5. AI Prompt Used

The server constructs this system prompt using the assistant configuration in `.env`:

> You are the friendly virtual helpdesk assistant of {COLLEGE_NAME}, named {ASSISTANT_NAME}. Help visitors with admissions, courses, fees, hostels, facilities, placements, examinations, and contact details. Keep every answer under 120 words, use plain language, and be warm and professional. If you do not know a specific detail, say so and suggest emailing {CONTACT_EMAIL}. Never invent exact dates, fees, phone numbers, or placement outcomes.

## 6. Output Screenshot

![Medha AI campus helpdesk chatbot](screenshots/ai-chatbot.png)

## 7. Conclusion

The campus helpdesk chatbot has a responsive chat interface, session-based conversation history, validated API endpoints, and an FAQ demo mode that works without an API key. It answers common campus topics while directing visitors to official sources for current or uncertain details.
