# P Maker MVP Test Plan

## 1. Authentication Flow
- [ ] **Google Sign-In**: Verify users can authenticate with Google.
- [ ] **Profile Initialization**: Verify a Firestore document is created in `/users` on first sign-in.
- [ ] **Session Persistence**: Verify the user remains logged in on refresh.

## 2. Floating AI Assistant (P Maker Gallery)
- [ ] **Universal Search Logc**: Verify that entering a URL (`https://...`) navigates instead of calling AI.
- [ ] **Master Router (P Maker)**: Verify routing for generic CRM/Discovery tasks.
- [ ] **FAM Hub Agent**: Verify intents like "Generate merchant bio" route to FAM Hub with correct entities.
- [ ] **Azania Health Agent**: Verify medical booking intents are isolated to this agent.
- [ ] **POS & Inventory Agent**: Verify merchant tasks like "Update stock" route correctly.
- [ ] **Intent Classification**: Verify the AI extract entities like `service`, `location`, and `urgency`.
- [ ] **Markdown Rendering**: Verify the assistant can display formatted text/links.

## 3. Workflow Orchestration (n8n)
- [ ] **Webhook Trigger**: Verify a POST request is sent to n8n when an intent is detected.
- [ ] **Payload Integrity**: Verify `user_id`, `intent`, and `entities` are correctly populated.
- [ ] **Async Responses**: Verify the chat displays the feedback message returned by n8n.

## 4. Digital Wallet
- [ ] **Multi-Currency Display**: Verify switching between ZAR, USD, and EUR updates the balance view.
- [ ] **Firestore Sync**: Verify the wallet balance updates in real-time when the Firestore document changes.
- [ ] **GPay Placeholder**: Verify the deposit button triggers the gateway placeholder warning.

## 5. Security Rules (Firestore)
- [ ] **Cross-User Access**: Verify User A cannot read User B's profile.
- [ ] **Balance Modification**: Verify clients cannot manually `update` the `balance` field in Firestore.
- [ ] **ID Validation**: Verify documents with invalid IDs are rejected.
