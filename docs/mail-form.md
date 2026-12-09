# Consultation form email

The two existing request forms post to `/api/request`, which relays to
`bj@kimgroup.ir` using the mailbox `bj@kimgroup.ir` on `mail.kimgroup.ir:465`
with implicit TLS and normal certificate validation. Username and recipient
are fixed server-side. The password is read only from the server's
`SMTP_PASSWORD` environment variable. Do not put it in code, Git, this file,
URLs, logs, or chat. Set it privately on the server, including its process
manager, and restart the server when changing it. Node.js 20+ is required by
the mail dependency.

To test locally on Windows PowerShell (in the checkout):

```powershell
npm ci
npm run lint
npm run build
node --test tests/mail-form.test.js
$secure = Read-Host 'SMTP password (input hidden)' -AsSecureString
$credential = [System.Management.Automation.PSCredential]::new('bj@kimgroup.ir', $secure)
$env:SMTP_PASSWORD = $credential.GetNetworkCredential().Password
Remove-Variable secure, credential
node server.js
```

Open `http://127.0.0.1:3001`. Close the window when done, or remove the
session variable with `Remove-Item Env:SMTP_PASSWORD`. The hidden-input prompt
runs on the user's own computer. SMTP access and credentials must be set up by
the owner; we never collect them in conversation. Without a configured password,
the endpoint responds with 503 and the interface reports that sending was not
confirmed. If npm uses PowerShell script execution restrictions, use npm.cmd.

Deployment is separate and must be authorized: deploy source and rebuilt dist,
install locked dependencies, set the secret in the process manager privately,
then restart the process. Check that the existing nginx/Cloudflare proxy allows
POST `/api/request`, that the host can reach `mail.kimgroup.ir:465`, that its
certificate validates, and that the process manager's environment is updated.
An SMTP-accepted response does not guarantee inbox delivery. Test delivery to
`bj@kimgroup.ir` with the owner's consent and confirm the message in the inbox;
check the spam folder if needed. A transport timeout can be ambiguous, so check
before resubmitting to avoid duplicates. Do not log submitted form content.

The server uses a JSON body limit, same-origin browser checks, strict server-side
validation and an in-memory limit of five requests per IP per ten minutes. The
limit is local to each Node process and is reset on restart. Express trusts one
proxy hop; verify nginx supplies a trustworthy client IP before relying on the
rate limit, especially with Cloudflare. These controls do not guarantee spam
prevention. There is no durable submission queue: failures may require retries.
The app does not persist form data, but email transits/stays with mail providers;
retention/privacy policies still apply. The form preserves WhatsApp/SMS/copy.
Vite's dev server does not proxy this endpoint; test against the Express server.
