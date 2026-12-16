# WhatsApp sign-in (Firebase Cloud Functions)

Two functions in `functions/index.js`:
- `waStart` sends a 6-digit code to a South African number on WhatsApp (max 3 codes per number per hour).
- `waVerify` checks the code (10 minutes, 5 tries) and returns a Firebase sign-in token. One account per number.

The site's button is off until these are deployed: set `WA = true` in `js/auth.js` (or test with `?wa=1`).

## One-time setup
1. Firebase console → upgrade the project to the Blaze plan (Cloud Functions needs it; light use stays in the free allowance).
2. Meta: a WhatsApp Business account with a phone number, and an approved **Authentication** template
   named `preamble_login` (English, "Copy code" button). Note the **phone number ID** and make a **permanent access token** (system user).
3. Google Cloud console → IAM → give the functions' service account the role **Service Account Token Creator** (needed to make sign-in tokens).
4. From Terminal, in this `firebase` folder:
       npm install -g firebase-tools
       firebase login
       cd functions && npm install && cd ..
       firebase functions:secrets:set WA_TOKEN
       firebase functions:secrets:set WA_PHONE_ID
       firebase deploy --only functions
