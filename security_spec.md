# Security Specification

## Data Invariants
1. A user can only access their own profile.
2. A wallet must belong to a valid user ID.
3. Users cannot modify their own balance (should be handled by n8n/system, but for MVP we might allow list/read and limited write if needed, though strictly balance should be system-updated. I'll make it read-only for users, writeable by "system" or specific logic).

## The Dirty Dozen Payloads
1. Create profile with someone else's UID.
2. Update someone else's email.
3. Read all user profiles (listing).
4. Update own wallet balance to 1,000,000.
5. Delete someone else's wallet.
6. Create a wallet with a fake currency.
7. Inject 1MB string into displayName.
8. Update profile with missing 'uid' field.
9. Bypass auth and read /users.
10. Spoof request.auth.uid.
11. Inject malicious script into profile photo URL.
12. Parallel update attack on balance.

## Firestore Rules Draft
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() { return request.auth != null; }
    function isOwner(userId) { return isSignedIn() && request.auth.uid == userId; }
    function isValidId(id) { return id is string && id.size() <= 128; }

    match /users/{userId} {
      allow get: if isOwner(userId);
      allow create: if isOwner(userId) && request.resource.data.keys().hasAll(['uid', 'email']);
      allow update: if isOwner(userId) && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['displayName', 'photoURL', 'updatedAt']);
    }

    match /wallets/{walletId} {
      allow get: if isOwner(resource.data.userId);
      allow list: if isSignedIn() && resource.data.userId == request.auth.uid;
      // Wallets are system-managed in theory, but for MVP allow creation if authenticated for self
      allow create: if isSignedIn() && request.resource.data.userId == request.auth.uid;
      allow update: if false; // Users cannot update their own balance
    }
  }
}
```
