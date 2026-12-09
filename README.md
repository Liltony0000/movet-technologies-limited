<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/a2e3eca8-7579-4e46-bff3-4df9bbc2deb7

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Database and Vercel deployment

Local development stores accounts and application data in `data/movet.db`. Vercel
deployments use PostgreSQL so account records survive serverless restarts. Add your
Neon or Vercel Postgres connection string as the `POSTGRES_URL` deployment environment
variable (or use `DATABASE_URL`). The app intentionally refuses to start on Vercel
without a persistent database URL.

Also configure `ADMIN_SESSION_SECRET` as a stable random value of at least 32
characters, and set `ADMIN_PASSCODE` for the administrator. Keep these values in
deployment secrets; do not commit them. Existing local SQLite data is not automatically
copied into the hosted database.

In the admin dashboard, the **Customer Accounts** tab lists account details and last
sign-in. An administrator can issue a random temporary password there; it is displayed
once and existing customer sessions are revoked.
