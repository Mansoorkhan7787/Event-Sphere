# Gmail password reset setup on Render

Render free web services cannot connect to SMTP ports 465 or 587. This project
can use the Gmail API over HTTPS instead. The Gmail account authorizes the
backend to **send email as that account**; the application does not request
permission to read the mailbox.

## 1. Prepare a Google Cloud project

1. Sign in to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project and enable the Gmail API.
3. Configure Google Auth platform. If Google offers **Personal** mode, it can
   authorize only the Google account that created the application. It is a
   one-time choice and cannot later be changed to External or Internal. Choose
   it only if that account will be the sole sending account.
4. Otherwise choose External and add the sending Gmail address as a test user.
   Google says refresh tokens for External apps in Testing normally expire
   after seven days for Gmail permissions. Production publishing or verification
   may be required for longer-term use.
5. Create an OAuth client with application type **Desktop app**. Keep the client
   secret private.

Google's instructions: [Gmail API Node.js quickstart](https://developers.google.com/workspace/gmail/api/quickstart/nodejs)
and [OAuth app audience](https://support.google.com/cloud/answer/15549945?hl=en).

## 2. Authorize the sending Gmail account locally

In `eventsphere-backend/.env`, set the values from the Google OAuth client:

```text
MAIL_TRANSPORT=gmail-api
GMAIL_CLIENT_ID=<your desktop client ID>
GMAIL_CLIENT_SECRET=<your desktop client secret>
EMAIL_FROM=<your Gmail address>
```

Do not put secrets in chat, source control, screenshots, or `.env.example`.
From the backend directory run:

```powershell
npm run gmail:authorize
```

Open the printed Google link in a browser on the same computer. Sign in as the
sending Gmail account and review the `gmail.send` permission. The helper receives
the callback on `127.0.0.1`, then saves `GMAIL_REFRESH_TOKEN` to the local
gitignored `.env` file without printing the token.

## 3. Configure the deployed backend

In the Render backend service's **Environment** page, add or update these keys:

```text
MAIL_TRANSPORT=gmail-api
GMAIL_CLIENT_ID=<same client ID>
GMAIL_CLIENT_SECRET=<same client secret>
GMAIL_REFRESH_TOKEN=<token from the local backend .env file>
EMAIL_FROM=<same authorized Gmail address>
```

Keep all existing unrelated environment variables. Ensure `FRONTEND_URL` is the
actual deployed frontend URL. Save and deploy the service so the values take
effect. Do not paste credentials into chat.

Render's documentation: [Environment variables](https://render.com/docs/configure-environment-variables)
and [outbound connection limits](https://render.com/docs/outbound-connections).

## 4. Test with an inbox you control

Use a registered account whose email you can access. Request a password reset,
open its link, choose a new password, and sign in with the new password. The
link should not work a second time. This changes the account password and ends
its existing sessions, so use an account intended for this test.
