#!/usr/bin/env node
// static-form-backend — zero-dependency CLI for LocaFact Forms (https://locafact.com/2)
// Creates a zero-signup hosted form endpoint and prints a copy-pasteable HTML form.
// Requires Node.js >= 18 (global fetch, node:util parseArgs).

import { parseArgs } from 'node:util';

const API_URL = 'https://locafact.com/2/api/endpoints';
const BASE = 'https://locafact.com/2';

const USAGE = `static-form-backend

Usage:
  node index.mjs --name "Contact Form" --email you@example.com [--webhook https://...] [--redirect https://...]

Options:
  --name      <string>  Endpoint name (required)
  --email     <string>  Notification email (required)
  --webhook   <string>  Optional Slack, Discord, or n8n webhook URL
  --redirect  <string>  Optional post-submit redirect URL
  --json                Print raw JSON response
  -h, --help            Show this help

Web UI (no install required): ${BASE}
`;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail(message) {
  process.stderr.write(`Error: ${message}\n`);
  process.exit(1);
}

function buildHtml(submitUrl) {
  return [
    `<form action="${submitUrl}" method="POST">`,
    `  <label>Name <input type="text" name="name" required /></label>`,
    `  <label>Email <input type="email" name="email" required /></label>`,
    `  <label>Message <textarea name="message" rows="5" required></textarea></label>`,
    `  <!-- Honeypot: hidden from humans, filled by bots -->`,
    `  <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"`,
    `         style="position:absolute;left:-9999px;opacity:0" aria-hidden="true" />`,
    `  <button type="submit">Send</button>`,
    `</form>`,
  ].join('\n');
}

async function main() {
  let values;
  try {
    ({ values } = parseArgs({
      options: {
        name: { type: 'string' },
        email: { type: 'string' },
        webhook: { type: 'string' },
        redirect: { type: 'string' },
        json: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
      strict: true,
    }));
  } catch (err) {
    fail(`${err.message}\n\n${USAGE}`);
  }

  if (values.help) {
    process.stdout.write(USAGE);
    return;
  }

  const name = (values.name || '').trim();
  const email = (values.email || '').trim();
  const webhook = (values.webhook || '').trim();
  const redirect = (values.redirect || '').trim();

  if (!name) fail(`--name is required.\n\n${USAGE}`);
  if (!email || !EMAIL_RE.test(email)) fail(`--email must be a valid email address.\n\n${USAGE}`);
  if (webhook && !/^https?:\/\//i.test(webhook)) fail('--webhook must be an http(s) URL.');
  if (redirect && !/^https?:\/\//i.test(redirect)) fail('--redirect must be an http(s) URL.');

  const payload = {
    name,
    email,
    webhook_url: webhook,
    redirect_url: redirect,
  };

  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (err) {
    fail(`Could not reach ${API_URL}: ${err.message}`);
  }

  const raw = await res.text();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    fail(`Unexpected response (HTTP ${res.status}): ${raw.slice(0, 400)}`);
  }

  if (!res.ok || data.ok !== true || !data.endpoint_id) {
    const detail = data.error || data.message || JSON.stringify(data).slice(0, 300);
    fail(`Endpoint creation failed (HTTP ${res.status}): ${detail}`);
  }

  if (values.json) {
    process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
    return;
  }

  const csvUrl = `${BASE}/api/export.csv?token=${encodeURIComponent(data.manage_token)}`;
  const out = [
    '',
    `[ok] Form endpoint created: ${data.endpoint_id} (${data.plan}, ${data.monthly_limit}/mo)`,
    '',
    'Submit URL:',
    `  ${data.submit_url}`,
    '',
    'Copy-paste HTML snippet:',
    '  --------------------------------------------------',
    buildHtml(data.submit_url).split('\n').map((l) => `  ${l}`).join('\n'),
    '  --------------------------------------------------',
    '',
    'Inbox & CSV export:',
    `  Inbox : ${data.inbox_url}`,
    `  CSV   : ${csvUrl}`,
    '',
    'Manage token (save this):',
    `  ${data.manage_token}`,
    '',
    `Web UI & upgrades: ${BASE}`,
    '',
  ];

  process.stdout.write(out.join('\n'));
}

main().catch((err) => fail(err?.message || String(err)));
