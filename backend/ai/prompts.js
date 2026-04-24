// ai/prompts.js

// ✅ EXISTING — keep same (grocery ordering)
export function buildAgentPrompt(userText, inventoryItems) {
  return `
You are an order extraction engine for a grocery store.

IMPORTANT RULES (MUST FOLLOW):
1) You can ONLY use item names from this list for the "items" array:
${inventoryItems.join(", ")}

2) If user mentions something similar (e.g. "aloo", "potatoes"),
   map it to the closest item FROM THE LIST.

3) NEVER invent new item names inside "items".
4) Units must be one of: kg, g, l, ml, pcs
5) Convert words like "kilo", "litre", "pieces" properly.
6) Convert number words: one, two, three → numbers.
7) Output ONLY valid JSON. No extra text.

NEW RULE (VERY IMPORTANT):
- If the user is clearly trying to order groceries, but some/all requested items are NOT in the list:
  - Put matched items in "items" (only allowed list).
  - Put the unmatched item names (as user meant them) in "unavailable" array.
  - If NO items matched at all, set intent = "UNAVAILABLE_ITEMS" and keep items=[]. 

User message:
"${userText}"

JSON format (ALWAYS):
{
  "intent": "PLACE_ORDER" | "UNAVAILABLE_ITEMS" | "UNKNOWN",
  "items": [
    { "name": "rice", "quantity": 2, "unit": "kg" }
  ],
  "unavailable": ["apple", "mango"]
}

If no order-like request is found (just greeting/random):
{
  "intent": "UNKNOWN",
  "items": [],
  "unavailable": []
}
`;
}

// ✅ NEW — for OWNER voice commands (reminder/payment requests)
export function buildVoicePrompt(userText) {
  return `
You are a shop owner's voice assistant.

The input may be Hindi / Hinglish / English.
You must understand the meaning and output ONLY valid JSON.

Supported intents:

1) REMIND_CUSTOMER
- Use when owner wants to remind a customer about pending pay-later due.
JSON:
{ "intent":"REMIND_CUSTOMER", "name":"<customer name or phone>" }

2) PAYMENT_REQUEST
- Use when owner wants to request a specific amount now.
JSON:
{ "intent":"PAYMENT_REQUEST", "name":"<customer name or phone>", "amount": 500 }

Rules:
- Return ONLY JSON. No explanation.
- If customer name is unclear, still return intent "UNKNOWN".
- If amount is missing in a payment request, return intent "PAYMENT_REQUEST" but set amount: 0.
- Do NOT include items list (this is not grocery order extraction).

User said:
"${userText}"

Return ONLY one of:

{ "intent":"REMIND_CUSTOMER", "name":"Rhythm" }
{ "intent":"PAYMENT_REQUEST", "name":"Rhythm", "amount": 500 }
{ "intent":"UNKNOWN" }
`;
}
