import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import 'dotenv/config'

// Run on the developer's own computer after creating a Google Desktop OAuth client.
// The refresh token stays in the local, gitignored .env file; never print it.
const clientId = process.env.GMAIL_CLIENT_ID
const clientSecret = process.env.GMAIL_CLIENT_SECRET
if (!clientId || !clientSecret) {
  console.error('Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in the backend .env file first.')
  process.exit(1)
}

const state = crypto.randomBytes(32).toString('hex')
const verifier = crypto.randomBytes(48).toString('base64url')
const challenge = crypto.createHash('sha256').update(verifier).digest('base64url')
const server = http.createServer()
const deadline = setTimeout(() => { console.error('Authorization timed out. Run the command again.'); server.close() }, 5 * 60 * 1000)
server.listen(0, '127.0.0.1', () => {
  const redirectUri = `http://127.0.0.1:${server.address().port}/oauth/callback`
  const parameters = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/gmail.send',
    access_type: 'offline',
    prompt: 'consent',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  })
  console.log('Open this Google authorization link in your browser and allow sending email:')
  console.log(`https://accounts.google.com/o/oauth2/v2/auth?${parameters}`)
  server.on('request', async (request, response) => {
    const callback = new URL(request.url, redirectUri)
    if (callback.pathname !== '/oauth/callback') { response.writeHead(404).end(); return }
    if (callback.searchParams.get('state') !== state || !callback.searchParams.get('code')) {
      response.writeHead(400).end('Authorization was cancelled or could not be verified. Return to the terminal.')
      clearTimeout(deadline); server.close(); return
    }
    try {
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code: callback.searchParams.get('code'), code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: redirectUri }),
        signal: AbortSignal.timeout(15000),
      })
      const tokens = await tokenResponse.json()
      if (!tokenResponse.ok || !tokens.refresh_token) throw new Error('Google did not return a refresh token. Check the OAuth client and consent screen.')
      const envPath = path.resolve('.env')
      let content = await fs.readFile(envPath, 'utf8')
      const entry = `GMAIL_REFRESH_TOKEN=${JSON.stringify(tokens.refresh_token)}`
      content = /^GMAIL_REFRESH_TOKEN=.*$/m.test(content) ? content.replace(/^GMAIL_REFRESH_TOKEN=.*$/m, () => entry) : `${content.replace(/\s*$/, '')}\n${entry}\n`
      await fs.writeFile(envPath, content, { encoding: 'utf8', mode: 0o600 })
      response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Gmail authorization completed. You may close this tab.')
      console.log('Gmail authorization completed. The refresh token was saved in backend .env; do not share it in chat.')
    } catch (error) {
      response.writeHead(500).end('Authorization could not be completed. Return to the terminal.')
      console.error(error.message)
    } finally { clearTimeout(deadline); server.close() }
  })
})
