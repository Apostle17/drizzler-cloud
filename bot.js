import { commands } from './commands.js';
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion, downloadContentFromMessage } from '@whiskeysockets/baileys';
import pino from 'pino';
import express from 'express';
import fs from 'fs';

const TG_TOKEN = '9000000396:AAEZlKe9OME6T6B28jfRBAcrZk9UyEkTGVo'; 
const TG_API = `https://api.telegram.org/bot${TG_TOKEN}`;

// --- TELEGRAM BOT ---
async function startTelegram() {
    console.log('📱 Starting Telegram Bot...');
    let lastUpdateId = 0;
    while (true) {
        try {
            const res = await fetch(`${TG_API}/getUpdates?offset=${lastUpdateId + 1}&timeout=30`);
            const data = await res.json();
            if (data.ok && data.result.length > 0) {
                for (const update of data.result) {
                    lastUpdateId = update.update_id;
                    if (update.message && update.message.text) {
                        const text = update.message.text.trim();
                        const chatId = update.message.chat.id;
                        if (text.startsWith('.')) {
                            const args = text.slice(1).trim().split(/\s+/);
                            const cmd = args.shift().toLowerCase();
                            const command = commands.get(cmd);
                            if (command) {
                                const reply = async (msg) => {
                                    await fetch(`${TG_API}/sendMessage`, { 
                                        method: 'POST', headers: { 'Content-Type': 'application/json' }, 
                                        body: JSON.stringify({ chat_id: chatId, text: msg }) 
                                    }).catch(()=>{});
                                };
                                try { await command.fn(reply, args); } catch(e) { await reply('❌ Error: ' + e.message); }
                            }
                        }
                    }
                }
            }
        } catch (e) { await new Promise(r => setTimeout(r, 2000)); }
        await new Promise(r => setTimeout(r, 500));
    }
}

// --- WHATSAPP BOT (AUTO-REACT, VIEW-ONCE, DEBUGGER) ---
async function startWhatsApp() {
    console.log('🟢 Starting WhatsApp Bot...');
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestWaWebVersion();

    const sock = makeWASocket({
        version: version,
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: ['Mac OS', 'Chrome', '14.4.1'], 
        printQRInTerminal: false
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
        if (connection === 'open') console.log('✅ WHATSAPP CONNECTED!');
        if (connection === 'close') {
            const code = lastDisconnect?.error?.output?.statusCode;
            console.log(`❌ WA Connection Closed. Code: ${code}`);
            if (code !== DisconnectReason.loggedOut) setTimeout(startWhatsApp, 5000); 
        }
    });

    sock.ev.on('messages.upsert', async (m) => {
        console.log(`🔍 WA EVENT: Type=${m.type}, Count=${m.messages.length}`); // DEBUG LOG
        
        if (m.type !== 'notify' && m.type !== 'append') return;
        
        for (const msg of m.messages) {
            if (!msg.message) continue;

            // 1. AUTO-VIEW STATUS
            if (msg.key.remoteJid === 'status@broadcast') {
                await sock.readMessages([msg.key]).catch(()=>{});
                continue;
            }

            // 2. ANTI-VIEW-ONCE (Saves View Once media)
            if (msg.message.viewOnceMessage || msg.message.viewOnceMessageV2) {
                try {
                    const viewOnce = msg.message.viewOnceMessage || msg.message.viewOnceMessageV2;
                    const type = Object.keys(viewOnce.message)[0];
                    const stream = await downloadContentFromMessage(viewOnce.message[type], type.replace('Message', ''));
                    let buffer = Buffer.from([]);
                    for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]); }
                    
                    // Forward it back to you
                    const botNumber = sock.user.id.split(':')[0] + '@s.whatsapp.net';
                    await sock.sendMessage(botNumber, { image: buffer, caption: '👁️ Anti-ViewOnce Captured!' });
                } catch (e) { console.log('ViewOnce Error:', e.message); }
            }

            // 3. AUTO-REACT (Reacts with fire to every message)
            try {
                await sock.sendMessage(msg.key.remoteJid, { 
                    react: { text: '🔥', key: msg.key } 
                });
            } catch(e) {}

            // 4. COMMAND HANDLING
            if (msg.key.fromMe) continue; // Ignore own messages
            const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim();
            console.log(`📩 WA Text: "${text}"`);

            if (text.startsWith('.')) {
                const args = text.slice(1).trim().split(/\s+/);
                const cmd = args.shift().toLowerCase();
                const command = commands.get(cmd);

                if (command) {
                    console.log(`⚙️ WA Executing: ${cmd}`); 
                    const reply = (t) => sock.sendMessage(msg.key.remoteJid, typeof t === 'object' ? t : { text: t });
                    try { await command.fn(reply, args); } catch(e) { reply('❌ Error'); }
                }
            }
        }
    });
}

// --- WEB SERVER ---
const app = express();
app.get('/', (req, res) => { res.send('✅ DRIZZLER IS ALIVE'); });
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => { console.log(`🌐 Web Server on port ${PORT}`); });

startTelegram();
startWhatsApp();
