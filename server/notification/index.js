import { db, decrypt } from '../database.js';

import nodemailer from 'nodemailer';

async function sendTelegram(config, title, message) {
  const text = `<b>${title}</b>\n${message}`;
  await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: config.chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true })
  });
}

async function sendDiscord(config, title, message) {
  await fetch(config.webhook_url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      embeds: [{
        title,
        description: message,
        color: title.includes('Error') ? 0xFF0000 : 0x00FF00,
        timestamp: new Date().toISOString()
      }]
    })
  });
}

async function sendWebhook(config, title, message, data) {
  await fetch(config.url, {
    method: config.method || 'POST',
    headers: { 'Content-Type': 'application/json', ...(config.headers ? JSON.parse(config.headers) : {}) },
    body: JSON.stringify({ title, message, ...data, timestamp: new Date().toISOString() })
  });
}

async function sendSMTP(config, title, message) {
  const transport = nodemailer.createTransport({
    host: config.host,
    port: parseInt(config.port || '587'),
    secure: config.port === '465',
    auth: { user: config.user, pass: config.pass }
  });
  await transport.sendMail({
    from: config.from || config.user,
    to: config.to,
    subject: `[DDNS Panel] ${title}`,
    html: `<h3>${title}</h3><p>${message}</p>`
  });
}

async function sendNtfy(config, title, message) {
  await fetch(`${config.server || 'https://ntfy.sh'}/${config.topic}`, {
    method: 'POST',
    headers: { 'Title': title, 'Priority': config.priority || 'default', ...(config.token ? { 'Authorization': `Bearer ${config.token}` } : {}) },
    body: message
  });
}

async function sendSlack(config, title, message) {
  await fetch(config.webhook_url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      blocks: [
        { type: 'header', text: { type: 'plain_text', text: title } },
        { type: 'section', text: { type: 'mrkdwn', text: message } }
      ]
    })
  });
}

async function sendGotify(config, title, message) {
  await fetch(`${config.server}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Gotify-Key': config.token },
    body: JSON.stringify({ title, message, priority: parseInt(config.priority || '5') })
  });
}

async function sendPushover(config, title, message) {
  await fetch('https://api.pushover.net/1/messages.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: config.app_token, user: config.user_key, title, message })
  });
}

async function sendMatrix(config, title, message) {
  const url = `${config.homeserver}/_matrix/client/r0/rooms/${encodeURIComponent(config.room_id)}/send/m.room.message`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${config.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ msgtype: 'm.text', body: `${title}\n${message}`, format: 'org.matrix.custom.html', formatted_body: `<b>${title}</b><br>${message}` })
  });
}

const SENDERS = {
  telegram: sendTelegram,
  discord: sendDiscord,
  webhook: sendWebhook,
  smtp: sendSMTP,
  ntfy: sendNtfy,
  slack: sendSlack,
  gotify: sendGotify,
  pushover: sendPushover,
  matrix: sendMatrix
};

function formatNotification(eventType, data) {
  switch (eventType) {
    case 'ip_change':
      return {
        title: 'IP Changed',
        message: `Domain: ${data.domain}\nProvider: ${data.provider}\nOld IP: ${data.old_ip || 'none'}\nNew IP: ${data.new_ip}`
      };
    case 'error':
      return {
        title: 'Update Error',
        message: `Domain: ${data.domain}\nProvider: ${data.provider}\nError: ${data.error}`
      };
    case 'restore':
      return {
        title: 'Service Restored',
        message: `Domain: ${data.domain}\nProvider: ${data.provider}\nIP: ${data.ip}`
      };
    case 'update':
      return {
        title: `DDNS Panel ${data.version} available`,
        message: `You have ${data.current}. To update, in the folder of the panel:\n${data.command}\n\nWhat's new: ${data.url}`
      };
    default:
      return { title: eventType, message: JSON.stringify(data) };
  }
}

export async function sendNotifications(eventType, data) {
  // A new version is told to every active channel
  const flags = { ip_change: 'on_ip_change', error: 'on_error', restore: 'on_restore' };
  const channels = await db('notifications').where({ enabled: true, ...(flags[eventType] && { [flags[eventType]]: true }) });
  let sent = 0;
  const { title, message } = formatNotification(eventType, data);

  for (const ch of channels) {
    try {
      const config = JSON.parse(decrypt(ch.config_enc));
      const sender = SENDERS[ch.type];
      if (sender) {
        await sender(config, title, message, data);
        sent++;
      }
    } catch (err) {
      console.error(`[Notification] Failed to send via ${ch.type}/${ch.name}: ${err.message}`);
    }
  }

  return sent;
}

export function listNotificationTypes() {
  return [
    { type: 'telegram', label: 'Telegram', fields: [
      { key: 'bot_token', label: 'Bot Token', type: 'password', required: true },
      { key: 'chat_id', label: 'Chat ID', type: 'text', required: true }
    ]},
    { type: 'discord', label: 'Discord', fields: [
      { key: 'webhook_url', label: 'Webhook URL', type: 'password', required: true }
    ]},
    { type: 'slack', label: 'Slack', fields: [
      { key: 'webhook_url', label: 'Webhook URL', type: 'password', required: true }
    ]},
    { type: 'smtp', label: 'Email (SMTP)', fields: [
      { key: 'host', label: 'SMTP Host', type: 'text', required: true },
      { key: 'port', label: 'Port', type: 'text', default: '587' },
      { key: 'user', label: 'Username', type: 'text', required: true },
      { key: 'pass', label: 'Password', type: 'password', required: true },
      { key: 'from', label: 'From Address', type: 'text' },
      { key: 'to', label: 'To Address', type: 'text', required: true }
    ]},
    { type: 'ntfy', label: 'ntfy', fields: [
      { key: 'server', label: 'Server URL', type: 'text', default: 'https://ntfy.sh' },
      { key: 'topic', label: 'Topic', type: 'text', required: true },
      { key: 'token', label: 'Access Token', type: 'password' },
      { key: 'priority', label: 'Priority', type: 'select', options: ['min', 'low', 'default', 'high', 'urgent'], default: 'default' }
    ]},
    { type: 'webhook', label: 'Generic Webhook', fields: [
      { key: 'url', label: 'URL', type: 'text', required: true },
      { key: 'method', label: 'Method', type: 'select', options: ['POST', 'PUT', 'GET'], default: 'POST' },
      { key: 'headers', label: 'Custom Headers (JSON)', type: 'textarea' }
    ]},
    { type: 'gotify', label: 'Gotify', fields: [
      { key: 'server', label: 'Server URL', type: 'text', required: true },
      { key: 'token', label: 'App Token', type: 'password', required: true },
      { key: 'priority', label: 'Priority (0-10)', type: 'text', default: '5' }
    ]},
    { type: 'pushover', label: 'Pushover', fields: [
      { key: 'app_token', label: 'Application Token', type: 'password', required: true },
      { key: 'user_key', label: 'User Key', type: 'password', required: true }
    ]},
    { type: 'matrix', label: 'Matrix', fields: [
      { key: 'homeserver', label: 'Homeserver URL', type: 'text', required: true },
      { key: 'access_token', label: 'Access Token', type: 'password', required: true },
      { key: 'room_id', label: 'Room ID', type: 'text', required: true }
    ]}
  ];
}

export { SENDERS };
