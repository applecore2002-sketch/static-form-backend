# static-form-backend

Zero-signup form backend for static and AI-generated sites. One command creates a hosted endpoint; paste one `<form>` into your HTML and receive submissions by email, Slack, Discord, or n8n.

Works with plain HTML, Next.js, Astro, Hugo, Carrd, Lovable, Bolt, and v0.

Web UI (no install required): **https://locafact.com/2**

- **Zero dependencies** — single `.mjs` file, Node.js >= 18.
- **No signup required** to start on the free tier (100 submissions/month).
- **Email alerts with `Reply-To`** set to the submitter's email.
- **Native Slack, Discord, and n8n webhooks** — auto-formatted out of the box.
- **Built-in `_gotcha` honeypot** spam shield + live inbox + one-click CSV export.

---

## Quickstart

```bash
git clone https://github.com/applecore2002-sketch/static-form-backend.git
cd static-form-backend

node index.mjs --name "Waitlist" --email you@example.com
```

With a Slack, Discord, or n8n webhook:

```bash
node index.mjs --name "Contact Form" --email you@example.com --webhook https://hooks.slack.com/services/...
```

---

## Plain HTML snippet

```html
<form action="https://locafact.com/2/submit/YOUR_ENDPOINT_ID" method="POST">
  <label>Name <input type="text" name="name" required /></label>
  <label>Email <input type="email" name="email" required /></label>
  <label>Message <textarea name="message" rows="5" required></textarea></label>

  <!-- Honeypot: hidden from humans, filled by bots -->
  <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"
         style="position:absolute;left:-9999px;opacity:0" aria-hidden="true" />

  <button type="submit">Send</button>
</form>
```

---

## Next.js / React JSON snippet

```jsx
'use client';
import { useState } from 'react';

export default function ContactForm() {
  const [status, setStatus] = useState('idle');

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    const res = await fetch('https://locafact.com/2/submit/YOUR_ENDPOINT_ID', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    setStatus(res.ok ? 'sent' : 'error');
    if (res.ok) form.reset();
  }

  return (
    <form onSubmit={onSubmit}>
      <input name="name" placeholder="Name" required />
      <input type="email" name="email" placeholder="Email" required />
      <textarea name="message" rows={4} required />
      <input type="text" name="_gotcha" style={{ display: 'none' }} tabIndex={-1} autoComplete="off" />
      <button disabled={status === 'sending'}>Send</button>
      {status === 'sent' && <p>Thanks — we got your message.</p>}
    </form>
  );
}
```

---

## Pricing

Transparent pricing at **https://locafact.com/2**:

| Plan | Price |
| --- | --- |
| Free | $0 — zero signup (100 submissions/mo) |
| Founding Pass | $29 one-time (no recurring lock-in) |
| Pro | $19 / month |
| Agency | $49 / month |

---

## License

MIT — see [LICENSE](./LICENSE).
