import { readFileSync } from 'node:fs';
import { env } from '../config/env.config.js';

// cspell:words bgcolor cellspacing
const support = 'support@runeandreason.com';
const sans = 'Arial,Helvetica,sans-serif';
const serif = 'Georgia,Times,serif';
const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
const width = 552;

function inlineImage(filename: string) {
  return {
    filename,
    content_id: filename.split('.')[0],
    content: readFileSync(new URL(filename, import.meta.url)).toString('base64'),
  };
}

const rune = inlineImage('brand-rune.png');
const atlas = inlineImage('observatory.jpg');
const seal = inlineImage('guild-lantern.png');

type Letter = {
  subject: string;
  preview: string;
  label: string;
  heading: string;
  paragraphs: string[];
  action: string;
  url: string;
  note: string;
  art?: 'atlas' | 'seal';
  invoice?: { rows: [string, string][]; filename: string };
  /** Optional mail that the player can stop with one click. */
  unsubscribe?: string;
};

function escape(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function receipt(rows: [string, string][]) {
  return `<table aria-label="Payment details" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#131718" style="border:1px solid #3d403b;border-radius:6px;table-layout:fixed;border-spacing:0">
    ${rows
      .map(([label, value], i) => {
        const row = `font:14px/20px ${sans};padding:12px 14px;${i ? 'border-top:1px solid #313634;' : ''}`;
        return `<tr><th scope="row" align="left" style="${row}color:#bdc2bd">${escape(label)}</th>
        <td align="right" style="${row}color:#f4e3bf;font-weight:bold;overflow-wrap:anywhere;word-break:break-word">${escape(value)}</td></tr>`;
      })
      .join('')}
  </table>`;
}

// Keep layout and button styling inline for mail clients that discard the head.
function render(letter: Letter) {
  const { art, invoice, label, heading, paragraphs, action, url, note } = letter;
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<title>${escape(letter.subject)}</title>
<style>@media screen and (max-width:480px){.rr-frame{padding:10px 6px!important}.rr-title{font-size:26px!important;line-height:32px!important}.rr-button{width:100%!important}}</style>
</head>
<body style="margin:0;padding:0;background:#101315">
<div aria-hidden="true" style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:#101315;mso-hide:all">${escape(letter.preview)}</div>
<table ${table} width="100%" bgcolor="#101315" style="width:100%;table-layout:fixed">
<tr><td class="rr-frame" align="center" style="padding:28px 10px">
<!--[if mso]><table role="presentation" width="${width}" align="center"><tr><td><![endif]-->
<table ${table} width="100%" align="center" bgcolor="#1a1f21" style="width:100%;max-width:${width}px;table-layout:fixed;border:1px solid #3d403b;border-radius:10px">
<tr><td align="left" bgcolor="#15191a" style="border-radius:10px 10px 0 0;padding:18px 6%;border-bottom:1px solid #443e34">
  <table ${table} width="100%"><tr>
    <td width="42"><img src="cid:${rune.content_id}" width="32" height="32" alt="" style="display:block;border:0"></td>
    <td style="font:16px/22px ${serif};letter-spacing:2px;color:#edce95">RUNE &amp; REASON</td>
    <td aria-hidden="true" width="44" align="right" style="font:10px/18px ${serif};color:#caab76;white-space:nowrap">&#10022;&nbsp;<span style="font-size:17px;vertical-align:middle">&#10022;</span>&nbsp;&#10022;</td>
  </tr></table>
</td></tr>
${art === 'atlas' ? `<tr><td style="border-bottom:1px solid #715a3a"><img src="cid:${atlas.content_id}" width="${width - 2}" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ''}
<tr><td align="left" style="padding:28px 6% 26px;overflow-wrap:anywhere;word-break:break-word">
  <table ${table} width="100%"><tr><td align="left">
    <p style="margin:0 0 8px;font:bold 11px/17px ${sans};letter-spacing:1.9px;color:#e3be80;text-transform:uppercase">${escape(label)}</p>
    <h1 class="rr-title" style="margin:0;font:normal 31px/38px ${serif};color:#fff4df;text-wrap:balance">${escape(heading)}</h1>
  </td>${art === 'seal' ? `<td width="66" align="right"><img src="cid:${seal.content_id}" alt="" width="58" height="58" style="display:block;border:0"></td>` : ''}</tr></table>
  ${invoice ? `<div style="padding-top:20px">${receipt(invoice.rows)}</div>` : ''}
  ${paragraphs.map((p) => `<p style="margin:16px 0 0;font:16px/25px ${sans};color:#d8dbd5">${escape(p)}</p>`).join('')}
  <table ${table} class="rr-button"><tr><td style="padding-top:22px">
    <table ${table} width="100%"><tr><td align="center" bgcolor="#ebca90" style="border-radius:5px;mso-padding-alt:14px 22px">
      <a href="${escape(url)}" style="display:block;padding:14px 22px;border-radius:5px;background:#ebca90;font:bold 15px/20px ${sans};color:#201b13;text-decoration:none">${escape(action)}</a>
    </td></tr></table>
  </td></tr></table>
  <p style="margin:18px 0 0;font:14px/21px ${sans};color:#b9c1bd">${escape(note)}</p>
</td></tr>
<tr><td align="left" style="padding:17px 6%;border-top:1px solid #373c3b;font:13px/20px ${sans};color:#b9c1bd;overflow-wrap:anywhere">
  Need help? <a href="mailto:${support}" style="color:#e4c792;text-decoration:underline">${support}</a>
  ${letter.unsubscribe ? `<br>You asked for watch reminders. <a href="${escape(letter.unsubscribe)}" style="color:#e4c792;text-decoration:underline">Stop these emails</a>` : ''}
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}

export function playerEmail(letter: Letter) {
  const sender = env.RECOVERY_FROM?.trim();
  const { heading, label, paragraphs, invoice, url, action, art, note } = letter;
  return {
    from: sender && !sender.includes('<') ? `Rune & Reason <${sender}>` : sender,
    reply_to: support,
    subject: letter.subject,
    text: [
      label,
      heading,
      ...(invoice ? [invoice.rows.map((row) => row.join('  ')).join('\n')] : []),
      ...paragraphs,
      action + '\n' + url,
      note,
      'Rune & Reason\n' + support,
      ...(letter.unsubscribe ? ['Stop these emails: ' + letter.unsubscribe] : []),
    ].join('\n\n'),
    ...(letter.unsubscribe
      ? {
          headers: {
            'List-Unsubscribe': '<' + letter.unsubscribe + '>',
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
        }
      : {}),
    html: render(letter),
    attachments: [
      rune,
      ...(art === 'atlas' ? [atlas] : art === 'seal' ? [seal] : []),
      ...(invoice ? [{ filename: invoice.filename, path: url }] : []),
    ],
  };
}
