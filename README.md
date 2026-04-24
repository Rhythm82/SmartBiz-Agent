# Bharat Biz-Agent

![Status](https://img.shields.io/badge/status-active-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

## 📋 Overview

**Bharat Biz-Agent** is a WhatsApp-based automated business agent for small retail shops. Customers can place orders via WhatsApp **text or voice**. The backend transcribes/normalizes the message, uses an LLM to extract **structured JSON**, validates it against the shop’s **Inventory database**, creates an **Order** in MongoDB, and then supports **Pay Now / Pay Later** billing.

It also includes an **Owner Dashboard** (web app) to track orders, inventory, customers, and send payment reminders.

### Why Bharat Biz-Agent?

- **No app needed** — customers already use WhatsApp.
- **Voice-first** — customers can speak instead of typing.
- **Unstructured → Structured** — converts chat into real database records (mini CRM/ERP).
- **Pay Now / Pay Later** — supports flexible payment and reminders.
- **Hackathon-ready** — clear end-to-end automation + dashboard + voice commands.

---

## ✨ Features

### 👥 Customer Side (WhatsApp)

- **Text & Voice Orders**
  - Voice notes → Speech-to-Text → (optional) Translate → processed as plain text.
- **AI Order Understanding**
  - LLM extracts `{ items, quantity, unit, intent }` as strict JSON.
- **Inventory-Aware Validation**
  - Only items present in Inventory are accepted (no hallucinated items).
  - Unit normalization (kg/g, l/ml, pcs) and quantity conversion.
- **Order Confirmation**
  - Itemized breakdown + total.
- **Payments**
  - **Pay Now**: creates payment link (Razorpay) and sends it.
  - **Pay Later**: marks due, generates invoice PDF, sends invoice on WhatsApp.

### 🏪 Owner Side (Dashboard)

- **Live Summary**
  - Today’s orders, today’s revenue/sales, customer stats, low stock.
- **Orders & Payments**
  - Track paid vs pay-later orders, due dates, invoices.
- **Inventory**
  - Low-stock alerts and item list.
- **Voice Commands (Owner)**
  - Voice → text → LLM command JSON → execute action:
    - “Send reminder to Rahul” → finds customer → checks paylater → sends reminder + invoice + payment link.

---

## 🧠 How it Bridges Unstructured Chat → Structured Databases (CRM/ERP)

This is the main “agent” value:

1. **Unstructured Input**  
   Customer sends a WhatsApp message (text or voice).

2. **Normalization Layer**
   - If voice: Speech-to-Text (Google Speech-to-Text).
   - Optional language normalization: Hindi/Hinglish → English (Translate service).

3. **LLM Structured Extraction**  
   Groq-hosted Llama model returns **strict JSON**:
   - `intent`: PLACE_ORDER / UNAVAILABLE_ITEMS / UNKNOWN
   - `items`: array of `{ name, quantity, unit }`
   - `unavailable`: items not found in inventory list

4. **Database Validation + Business Rules**  
   Backend validates against **Inventory collection**:
   - Matches names (smart matching / singular-plural)
   - Converts units (g↔kg, ml↔l)
   - Checks stock, updates stock
   - Creates **Order** document

5. **ERP-like Outputs**
   - Generates invoice PDF (GridFS)
   - Creates payment links
   - Updates order payment status / due date
   - Dashboard reads the same structured collections (Orders/Customers/Inventory)

---

## 🛠 Tech Stack

| Layer          | Technology                              |
| -------------- | --------------------------------------- |
| **Frontend**   | React 18, Tailwind CSS, Vite            |
| **Backend**    | Node.js, Express.js                     |
| **Database**   | MongoDB + Mongoose                      |
| **AI (LLM)**   | Groq API (Llama 3.1 8B Instant)         |
| **Voice**      | Google Speech-to-Text                   |
| **Messaging**  | Meta WhatsApp Cloud API                 |
| **Payments**   | Razorpay Payment Links                  |
| **Invoices**   | PDF generation + MongoDB GridFS         |
| **Deployment** | Docker / Render (or any container host) |

---

## Architecture

```
┌──────────────────────┐
│ Customer (WhatsApp)  │
└───────────┬──────────┘
            │ text / voice
            ▼
┌──────────────────────────────┐
│ Meta WhatsApp Cloud API      │
│ Webhook → POST /webhook      │
└───────────┬──────────────────┘
            ▼
┌──────────────────────────────┐
│ Backend (Express)            │
│ 1) Voice? → Speech-to-Text   │
│ 2) Translate/Normalize (opt) │
│ 3) LLM → JSON extraction     │
│ 4) Validate vs Inventory DB  │
│ 5) Create Order + Invoice    │
│ 6) Pay Now / Pay Later flows │
└───────┬───────────────┬──────┘
        │               │
        ▼               ▼
┌───────────────┐ ┌───────────────────┐
│ MongoDB       │ │ WhatsApp Replies  │
│ Owners        │ │ confirmation      │
│ Customers     │ │ invoice pdf       │
│ Inventory     │ │ payment link      │
│ Orders        │ └───────────────────┘
│ GridFS invoice│
└───────┬───────┘
        ▼
┌──────────────────────────────┐
│ Owner Dashboard (React)      │
│ - Orders / Paid vs PayLater  │
│ - Inventory low stock        │
│ - Customers analytics        |
│ - Voice commands (reminders) │
└──────────────────────────────┘
```

---

## Folder Structure

```
Bharat Biz-Agent/
├── backend/
│   ├── ai/                  # AI & LLM integration
│   │   ├── agent.js
│   │   ├── llmClient.js
│   │   ├── prompts.js
│   │   └── voiceAgent.js
│   ├── config/              # Database config
│   │   └── db.js
│   ├── controllers/         # Request handlers
│   │   ├── auth.controller.js
│   │   ├── conversation.controller.js
│   │   ├── order.controller.js
│   │   ├── payment.controller.js
│   │   ├── voice.controller.js
│   │   └── webhook.controller.js
│   ├── middlewares/         # Express middlewares
│   │   ├── auth.middlewares.js
│   │   └── validate.middleware.js
│   ├── models/              # MongoDB schemas
│   │   ├── Owner.js
│   │   ├── Customer.js
│   │   ├── Order.js
│   │   ├── Inventory.js
│   │   └── Conversation.js
│   ├── routes/              # API route definitions
│   │   ├── auth.routes.js
│   │   ├── order.routes.js
│   │   ├── webhook.routes.js
│   │   └── voice.routes.js
│   ├── services/            # Business logic
│   │   ├── auth.service.js
│   │   ├── order.service.js
│   │   ├── payment.service.js
│   │   ├── voice.service.js
│   │   └── whatsapp.service.js
│   ├── seed/                # Database seeders
│   ├── utils/               # Utility functions
│   ├── server.js            # Entry point
│   ├── package.json
│   └── .env                 # Environment variables
│
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable React components
│   │   │   ├── dashboard/   # Dashboard-specific components
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   ├── Navbar.jsx
│   │   │   │   ├── StatsGrid.jsx
│   │   │   │   └── VoiceAssistantOverlay.jsx
│   │   │   ├── auth/        # Auth modal & forms
│   │   │   └── CTASection.jsx
│   │   ├── pages/           # Page components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Orders.jsx
│   │   │   ├── Customers.jsx
│   │   │   └── InventoryPage.jsx
│   │   ├── services/        # API service calls
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # Utility libraries
│   │   ├── context/         # Context API
│   │   ├── styles/          # CSS & Tailwind configs
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── index.html
│
└── README.md (this file)
```

---

## Local Setup

### Prerequisites

- **Node.js** v24.13.0+ and npm v8+
- **MongoDB** (local or MongoDB Atlas cloud)
- **Git**
- **ngrok** (for local WhatsApp webhook testing)
- Meta WhatsApp Business Account & API credentials
- Google Cloud service account JSON (for Speech-to-Text + Translate)
- Razorpay account (Payment Links)

### Backend Installation

```bash
cd backend

# Install dependencies
npm install

# Create .env file (see Environment Variables section below)
cp .env.example .env

# Update .env with your credentials
nano .env

# Start the server
npm start

# For development with auto-reload
npm run dev
```

### Frontend Installation

```bash
cd frontend

# Install dependencies
npm install

# Create environment variables if needed
# (see .env.example in frontend, if present)

# Start development server
npm run dev

# Build for production
npm run build
```

### Environment Variables

#### Backend (.env)

| Key                              | Description                         |
| -------------------------------- | ----------------------------------- |
| `PORT`                           | Backend port (example: 8000)        |
| `MONGO_URI`                      | MongoDB connection string           |
| `JWT_SECRET`                     | JWT secret for auth                 |
| `VERIFY_TOKEN`                   | Meta webhook verify token           |
| `ACCESS_TOKEN`                   | Meta WhatsApp Cloud API token       |
| `PHONE_NUMBER_ID`                | Meta WhatsApp phone number ID       |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to Google service account JSON |
| `GROQ_API_KEY`                   | Groq API Key                        |
| `RAZORPAY_KEY_ID`                | Razorpay key                        |
| `RAZORPAY_KEY_SECRET`            | Razorpay secret                     |

#### Frontend (.env, optional)

| Key            | Description          | Example                                                           |
| -------------- | -------------------- | ----------------------------------------------------------------- |
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000` or `https://your-render-url.onrender.com` |

### Run Commands

```bash
# Backend
npm start              # Production
npm run dev            # Development with nodemon

# Frontend
npm run dev            # Development server (Vite)
npm run build          # Production build
npm run preview        # Preview production build
```

---

## 📱 WhatsApp Webhook Setup (Meta)

### Step 1: Create Verify Token

Generate a secure random token (32+ characters):

```bash
openssl rand -hex 16
# Output: YOUR_VERIFY_TOKEN (use this in .env)
```

### Step 2: Set Webhook URL

In your Meta App Dashboard → WhatsApp → Configuration:

- **Callback URL**: `https://YOUR_DOMAIN/webhook`
  - Local dev: Use ngrok → `https://YOUR_NGROK_URL/webhook`
  - Production: Your deployed backend URL
- **Verify Token**: Paste your `YOUR_VERIFY_TOKEN`

### Step 3: Verify Webhook

Meta will send a GET request to your callback URL:

```
GET /webhook?hub.mode=subscribe&hub.challenge=CHALLENGE&hub.verify_token=VERIFY_TOKEN
```

Your backend must respond with the `hub.challenge` value. (This is handled by `webhook.controller.js`.)

### Step 4: Subscribe to Events

In Meta Dashboard, subscribe to:

- `messages` (incoming customer messages)
- `message_status` (delivery/read receipts)

### Local Testing with ngrok

```bash
# Install ngrok
npm install -g ngrok

# Start ngrok
ngrok http 5000

# Copy the HTTPS URL (e.g., https://abc123def.ngrok.io)
# Use in Meta Dashboard: https://abc123def.ngrok.io/webhook
```

---

## 🐳 Docker Deployment

### What is Docker?

- **Containerization**: Packages your app + dependencies into a single, portable unit.
- **Consistency**: Runs the same way locally, in CI/CD, and in production.
- **Isolation**: Prevents conflicts with system libraries.
- **Easy Scaling**: Deploy multiple container instances effortlessly.

### Build & Run Locally

```bash
# Build the Docker image
docker build -t bharat-biz-agent:latest .

# Run the container
docker run -d \
  -p 5000:5000 \
  --env-file .env \
  --name bharat-biz-agent \
  bharat-biz-agent:latest

# View logs
docker logs -f bharat-biz-agent

# Stop container
docker stop bharat-biz-agent
```

### Deploy on Render

1. **Push code to GitHub** (with `.env.example` but NOT `.env`)
2. **Create Render Account** at render.com
3. **New Web Service**:
   - Connect your GitHub repo
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Add Environment Variables from your `.env` file
4. **Deploy**: Render will auto-build and deploy.
5. **Copy Render URL** and use in Meta Dashboard webhook configuration.

---

## 🔌 Key API Endpoints

### Webhook (WhatsApp)

- `GET /webhook` – Verify webhook token
- `POST /webhook` – Receive incoming messages from WhatsApp

### Authentication

- `POST /api/auth/login` – Owner login
- `POST /api/auth/register` – Owner registration
- `POST /api/auth/logout` – Logout

### Orders

- `GET /api/orders` – List all orders (authenticated owner)
- `POST /api/orders` – Create order (internal, via AI processing)
- `GET /api/orders/:id` – Get order details
- `PATCH /api/orders/:id` – Update order status

### Payments

- `POST /api/payments/create-link` – Generate payment link (Razorpay)
- `POST /api/payments/callback` – Payment webhook (Razorpay callback)
- `GET /api/payments/pending` – List pending payments

### Voice

- `POST /api/voice/transcribe` – Transcribe audio to text
- `POST /api/voice/send-reminder` – Send voice/text reminder via WhatsApp

### Inventory

- `GET /api/inventory` – List all items
- `POST /api/inventory` – Add new item
- `PATCH /api/inventory/:id` – Update item (stock, price)

### Customers

- `GET /api/customers` – List customers
- `GET /api/customers/:id` – Customer details & conversation history

---

## 💾 Database Models

### Owner

Stores shop owner credentials and metadata.

```
{
  name: String,
  email: String (unique),
  phone: String,
  businessName: String,
  passwordHash: String,
  createdAt: Date
}
```

### Customer

Stores customer WhatsApp number and profile.

```
{
  whatsappNumber: String (unique),
  name: String,
  lastOrder: Date,
  totalSpent: Number,
  payLaterBalance: Number,
  createdAt: Date
}
```

### Order

Tracks order details, items, and status.

```
{
  customerId: ObjectId (ref: Customer),
  items: [ { name, quantity, price } ],
  totalAmount: Number,
  status: String (pending, confirmed, delivered, cancelled),
  paymentStatus: String (unpaid, paid, pay_later, overdue),
  paymentLink: String,
  billUrl: String,
  createdAt: Date
}
```

### Inventory

Tracks shop inventory and stock levels.

```
{
  name: String,
  sku: String,
  quantity: Number,
  price: Number,
  category: String,
  imageUrl: String,
  createdAt: Date
}
```

### Conversation

Logs customer messages for analytics and debugging.

```
{
  customerId: ObjectId (ref: Customer),
  messageType: String (text, voice),
  rawInput: String,
  parsedOrder: Object, // JSON from LLM
  response: String,
  timestamp: Date
}
```

---

## 🔧 Troubleshooting

### Issue: Webhook Not Verifying

**Cause**: Verify token mismatch or callback URL unreachable.

- **Solution**:
  - Ensure `WHATSAPP_VERIFY_TOKEN` in `.env` matches Meta Dashboard.
  - Check that your callback URL is public (use ngrok for local testing).
  - Verify GET `/webhook` endpoint returns `hub.challenge`.

### Issue: 401/403 Unauthorized on WhatsApp API Calls

**Cause**: Invalid or expired access token.

- **Solution**:
  - Regenerate token in Meta App Dashboard.
  - Update `WHATSAPP_ACCESS_TOKEN` in `.env`.
  - Ensure token has `whatsapp_business_messaging` permission.

### Issue: Token Expiry After 24 Hours (Local Development)

**Cause**: Meta development tokens expire; production tokens are long-lived.

- **Solution**:
  - For production, request a permanent token via Meta Dashboard.
  - For local dev, regenerate token daily or use ngrok's `--bind-tls` for stability.

### Issue: Wrong `phone_number_id` – Messages Not Sending

**Cause**: Using WhatsApp Account ID instead of Phone Number ID.

- **Solution**:
  - Find correct Phone Number ID: Meta Dashboard → WhatsApp → Phone Numbers.
  - Update `WHATSAPP_PHONE_NUMBER_ID` in `.env`.

### Issue: AI Model Returns Invalid JSON

**Cause**: Malformed prompt or model overload.

- **Solution**:
  - Check prompt in `ai/prompts.js` for clarity.
  - Add fallback parsing in `ai/agent.js`.
  - Log raw model output for debugging in `conversation.controller.js`.

---

## 🔐 Security Notes

### ⚠️ Private Credentials Must NOT Be Committed

- **Never commit `.env` file** to Git.
- Always use `.env.example` (with placeholders) for reference.
- Add `.env` to `.gitignore`:
  ```
  # .gitignore
  .env
  .env.local
  *.key
  ```

### Best Practices

1. **Store secrets in environment variables** only.
2. **Use `.env.example`** to document required keys (without values).
3. **Rotate API tokens regularly** (especially Meta access tokens).
4. **Validate webhook signatures** from Meta (verify X-Hub-Signature header).
5. **Sanitize user inputs** before passing to LLM to prevent prompt injection.
6. **Use HTTPS only** in production.
7. **Enable CORS carefully** – whitelist only trusted domains.

---

## Demo

### Customer Journey (WhatsApp)

[Screenshot: Customer sends "10 l milk, 2 pcs bread, 10 psc eggs, 1 kg tomato, 3kg coffee (in hinglish lenguage)" voice message](demoScreenShort/image-1.png)

[Screenshot: Bot replies with sub total: "₹2852. Pay Now / Pay Later. Customer select pay now](demoScreenShort/image-2.png)

[Screenshot: Redirect to payment page, enter nobile number and select payment method](demoScreenShort/image-3.png)

[Screenshot: Payment done](demoScreenShort/image-4.png)

[Screenshot: Invoice send to the customer](demoScreenShort/image-5.png)

### Owner Dashboard

[Screenshot: Dashboard homepage with 24-hour order chart](demoScreenShort\dashboard.png)

[Screenshot: Orders page with status tracking ](demoScreenShort/order.png)

[Screenshot: Customer page](demoScreenShort/customer.png)

[Screenshot: Voice command overlay for sending reminders](demoScreenShort/voice.png)

[Screenshot: Reminder messages send to the customer](demoScreenShort/reminder.jpeg)

## License

This project is licensed under the **MIT License** – see LICENSE file for details.

## Credits

- **Meta WhatsApp Cloud API** for messaging infrastructure.
- **Llama / Hugging Face** for NLP models.
- Meta WhatsApp Cloud API
- Groq (Llama 3.1)
- **MongoDB** for database.
- Google Speech-to-Text
- **Render** for hosting.
- Meta WhatsApp Cloud API

---
