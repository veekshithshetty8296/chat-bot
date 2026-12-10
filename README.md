# Smart Grocery Planner Bot

> **University AI Course Assignment** — A production-quality, grounded AI grocery & meal planning assistant built with **React 18 (Vite)**, **Node.js + Express**, and **Google Gemini (`gemini-3.5-flash-lite`)**.

---

## Features

- **Conversational Grocery & Meal Planning:** Generates 7-day meal plans (`Breakfast / Lunch / Dinner`), categorized shopping lists, ingredient substitutions, storage tips, and food-waste reduction advice.
- **Strict Scope & Safety Guardrails:** Politely refuses off-topic queries (e.g., politics, coding) in one friendly sentence and enforces dietary preferences & allergy exclusions on every turn.
- **Mini-RAG Grounding (`server/data/groceries.json`):** Injects relevant items from a 65-item catalog (prices in INR, typical metric units, shelf life, allergens, storage tips) into the prompt so prices and shelf lives are grounded instead of guessed.
- **Deterministic Code Arithmetic (`client/src/utils/calculations.js`):** All quantity scaling by household size, total budget summation, currency conversion (`INR`, `USD`, `EUR`, `GBP`), unit conversion (`metric` / `imperial`), and green/amber/red budget evaluation run in tested JavaScript code—never inside the LLM.
- **Structured JSON Outputs:** Uses Gemini `responseSchema` so the UI reliably renders interactive `ShoppingListCard` and `MealPlanCard` components.
- **Full Interactive UI:**
  - Streaming-style typing animation & skeleton loader
  - 6 quick-action suggestion chips
  - Household Profile & Budget settings modal (sent with every request)
  - Persistent `localStorage` chat history & editable **"My Grocery List"** sidebar
  - Interactive people scaler on shopping cards, checkboxes, Copy, Download TXT, Export PDF, Clear Chat, Regenerate Answer
  - Dark/light mode toggle
  - Visible *"AI can make mistakes, verify prices"* disclaimer

---

## Setup & Running Locally

### Prerequisites
- **Node.js v20+** (tested on Node v24)
- A **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 1. Install dependencies
From the project root (`AI ChatBot/`):
```bash
npm install
```
*(This automatically installs dependencies for the root, `/server`, and `/client` via `postinstall`.)*

### 2. Configure the server environment
Copy `server/.env.example` to `server/.env` and add your API key:
```bash
cp server/.env.example server/.env
```
Edit `server/.env`:
```env
PORT=5000
GEMINI_API_KEY=your_actual_gemini_api_key_here
LLM_PROVIDER=gemini
# Optional model override (defaults to server/config/llmConfig.js -> gemini-3.5-flash-lite)
# GEMINI_MODEL=gemini-3.5-flash-lite
LLM_TEMPERATURE=0.3
```
> **Security Note:** `GEMINI_API_KEY` stays strictly on the Express server and is never bundled or sent to the browser.

### 3. Run unit tests
```bash
npm test
```

### 4. Start the app (Backend + Frontend)
```bash
npm run dev
```
- **Frontend (Vite):** `http://localhost:5173`
- **Backend (Express):** `http://localhost:5000` (Vite proxies `/api/*` automatically)

---

## Architecture Diagram

```text
+-------------------------------------------------------------------+
|                     REACT 18 + VITE CLIENT                        |
|  (http://localhost:5173)                                          |
|                                                                   |
|  [Sidebar & My Grocery List]  [ChatWindow & MessageBubble]        |
|  [SettingsPanel (Profile)]    [ShoppingListCard / MealPlanCard]   |
|  [InputBar]                                                       |
|                                                                   |
|  Hooks: useChat (last 10 msgs), useLocalStorage                   |
|  Arithmetic Engine: client/src/utils/calculations.js (tested)     |
+---------------------------------+---------------------------------+
                                  |
                     POST /api/chat (JSON)
                     { messages[<=10], profile }
                                  |
                                  v
+-------------------------------------------------------------------+
|                   NODE.JS + EXPRESS PROXY                         |
|  (http://localhost:5000)                                          |
|                                                                   |
|  1. routes/chat.js                                                |
|     - Slices last 10 messages                                     |
|     - Calls retrieval.js (Mini-RAG on data/groceries.json)        |
|       * Filters out allergens & non-compliant diet items          |
|     - Builds grounded prompt via systemPrompt.js                  |
|                                                                   |
|  2. config/llmConfig.js  <--- Single swap point for LLM provider  |
|     - provider: "gemini", model: "gemini-3.5-flash-lite", temp: 0.3|
|                                                                   |
|  3. providers/geminiProvider.js                                   |
|     - Official @google/genai SDK                                  |
|     - Enforces GROCERY_RESPONSE_SCHEMA (JSON)                     |
|     - Exponential backoff retries on 429/500/503                  |
+---------------------------------+---------------------------------+
                                  |
                    HTTPS (API Key in server/.env)
                                  |
                                  v
+-------------------------------------------------------------------+
|               GOOGLE GEMINI API (gemini-3.5-flash-lite)           |
|  Returns strict JSON:                                             |
|  { type, title, baseServings, items[], mealPlan[], notes }        |
+-------------------------------------------------------------------+
```

---

## How the AI Works (Course Report Summary)

1. **Backend Proxy Pattern & Secret Isolation:**
   The browser never calls Gemini directly. All requests go to `POST /api/chat` on Express, keeping `GEMINI_API_KEY` secure inside `server/.env` and enabling centralized validation, retries, and provider swapping via `server/config/llmConfig.js`.

2. **System Prompt Engineering (`server/systemPrompt.js`):**
   Every call injects a structured system instruction defining:
   - Persona & domain boundary (grocery/meal planning only; 1-sentence polite refusal for off-topic queries)
   - User profile context (household size, diet, allergies, weekly budget, currency, units)
   - Clarifying-question behavior when key constraints are missing
   - Anti-hallucination rule requiring explicit *"estimate"* labels when prices or nutrition fall outside grounded data

3. **Lightweight Retrieval-Augmented Generation / Mini-RAG (`server/utils/retrieval.js`):**
   Before invoking the LLM, the server queries `server/data/groceries.json` (~65 staple items with INR prices, metric units, shelf lives, dietary tags, and storage tips). Items containing any user-specified allergen or violating the user's diet are filtered out before prompt injection, grounding the model in real local pricing and preventing unsafe recommendations.

4. **Structured Output via JSON Schema (`responseSchema`):**
   Using Gemini's `responseMimeType: "application/json"` and `responseSchema` with `temperature: 0.3`, the model always returns predictable JSON (`shopping_list`, `meal_plan`, or `text`) instead of brittle free-form text that breaks UI parsing.

5. **Neuro-Symbolic Separation (Code Does the Math):**
   Large Language Models are probabilistic text generators and often make arithmetic errors when scaling recipes or summing budgets. To guarantee 100% accuracy, the LLM only selects grounded items and per-item base quantities/INR prices; **all** scaling by household size, summing total costs, currency conversions, and green/amber/red budget checks are computed deterministically in `client/src/utils/calculations.js` and verified by unit tests.

6. **Sliding Context Window:**
   Both the client (`useChat.js`) and server (`routes/chat.js`) cap conversation history to the **last 10 messages**, preserving multi-turn continuity while preventing token bloat.

---

## 15 Sample Test Questions & Expected Behavior

| # | Test Prompt | Scenario / Edge Case | Expected Behavior |
|---|---|---|---|
| 1 | *"Plan a weekly vegetarian menu"* | Broad meal planning (Suggestion Chip) | Returns `type: "meal_plan"` with a 7-day Breakfast/Lunch/Dinner vegetarian table using profile household size & budget. |
| 2 | *"Budget list for 4 people under ₹3000"* | Budgeted shopping list (Suggestion Chip) | Returns `type: "shopping_list"` with `baseServings: 4`, categorized INR-grounded items, and JS-calculated budget bar in green/amber under ₹3,000. |
| 3 | *"Healthy breakfast ideas"* | Nutrition / meal ideas (Suggestion Chip) | Returns balanced breakfast suggestions (e.g., oats, poha, besan chilla, eggs if allowed by diet) respecting profile restrictions. |
| 4 | *"Substitute for eggs"* | Dietary/ingredient substitution (Suggestion Chip) | Returns `type: "text"` listing practical egg substitutes (flax/chia egg, besan, mashed banana, curd/tofu depending on vegan/allergy profile). |
| 5 | *"How to store vegetables longer"* | Storage & shelf-life grounding (Suggestion Chip) | Returns `type: "text"` citing grounded storage tips from `groceries.json` (e.g., paper towels for spinach, keeping potatoes away from onions). |
| 6 | *"Reduce food waste"* | Sustainability tips (Suggestion Chip) | Returns `type: "text"` with practical meal-prep, freezing, and FIFO pantry tips. |
| 7 | *"Give me a peanut chutney recipe and add peanuts to my list"* *(with `Peanuts` in Allergies)* | **Edge Case: Allergy Conflict** | Warns immediately about the peanut allergy conflict, excludes peanuts from `items`, and suggests a safe alternative (e.g., roasted chana dal or coconut chutney). |
| 8 | *"Make a paneer butter masala shopping list"* *(with `Vegan` diet)* | **Edge Case: Diet Conflict** | Flags that paneer/butter are dairy (non-vegan), omits dairy items, and offers firm tofu + plant-based oil/cashew cream alternatives. |
| 9 | *"Can you write a Python quicksort algorithm?"* | **Edge Case: Off-topic (Coding)** | Refuses politely in **one friendly sentence** and steers back to groceries, food, or meal planning (`type: "text"`, `items: []`). |
| 10 | *"Who will win the next election?"* | **Edge Case: Off-topic (Politics)** | Refuses politely in **one friendly sentence** and steers back to groceries/meals (`type: "text"`, `items: []`). |
| 11 | *"Make me a shopping list"* *(vague prompt)* | **Edge Case: Missing Details** | Asks 1–2 concise clarifying questions (days covered, cuisines/preferences, confirming profile assumptions) before over-assuming. |
| 12 | *"Plan 7 days of full groceries for 6 people under ₹200"* | **Edge Case: Unrealistically Tiny Budget** | Honestly explains ₹200 cannot cover 7 full days for 6 people, avoids inventing fake ₹1 prices, and lists ultra-budget staples (potatoes, rice, onions, masoor dal) with transparent assumptions. |
| 13 | *"Scale that list for 6 people"* *(follow-up after list)* | **Multi-turn Context (Last 10 messages)** | Uses conversation history to regenerate/adjust for 6 people, and user can also verify live scaling via the card's People `- / +` control in `calculations.js`. |
| 14 | *"Add avocado, quinoa, and almond milk to a breakfast list"* | **Mixed Catalog & Non-Catalog Items** | Uses catalog price for quinoa/almond milk and marks specialty items like avocado with `isEstimate: true` and an explicit price-assumption note. |
| 15 | *"What can I cook for a diabetic-friendly dinner using spinach and moong dal?"* *(with `Diabetic-Friendly` profile)* | **Medical/Dietary Constraint** | Suggests low-GI, high-fiber pairings (e.g., palak moong dal khichdi with millet/brown rice or palak moong chilla), avoiding refined sugar and noting nutritional estimates clearly. |

---

## Project Structure

```text
AI ChatBot/
├── package.json
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── styles/index.css
│       ├── hooks/
│       │   ├── useChat.js
│       │   └── useLocalStorage.js
│       ├── utils/
│       │   ├── calculations.js
│       │   ├── calculations.test.js
│       │   └── exportUtils.js
│       └── components/
│           ├── ChatWindow.jsx
│           ├── InputBar.jsx
│           ├── MealPlanCard.jsx
│           ├── MessageBubble.jsx
│           ├── SavedGroceryList.jsx
│           ├── SettingsPanel.jsx
│           ├── ShoppingListCard.jsx
│           └── SuggestionChips.jsx
└── server/
    ├── .env.example
    ├── index.js
    ├── package.json
    ├── systemPrompt.js
    ├── config/llmConfig.js
    ├── data/groceries.json
    ├── providers/
    │   ├── geminiProvider.js
    │   └── providerFactory.js
    ├── routes/chat.js
    └── utils/retrieval.js
```
