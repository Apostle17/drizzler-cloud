import { commands } from './commands.js';
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion } from '@whiskeysockets/baileys';
import pino from 'pino';
import express from 'express';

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
                                    const body = { chat_id: chatId };
                                    if (typeof msg === 'object' && msg.image) {
                                        body.photo = msg.image.url; body.caption = msg.caption;
                                        await fetch(`${TG_API}/sendPhoto`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(()=>{});
                                    } else {
                                        body.text = msg;
                                        await fetch(`${TG_API}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(()=>{});
                                    }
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

// --- WHATSAPP BOT WITH PRO TOOLS ---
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
            if (code !== DisconnectReason.loggedOut) {
                console.log(`Reconnecting WA in 5s...`);
                setTimeout(startWhatsApp, 5000); 
            }
        }
    });

    // 👇 THE DEBUGGER AND PRO TOOLS 👇
    sock.ev.on('messages.upsert', async (m) => {
        // Print EVERYTHING to Koyeb logs so we can see if WhatsApp is receiving messages
        console.log(`🔍 WA EVENT: Type=${m.type}, Count=${m.messages.length}`);
        
        if (m.type !== 'notify' && m.type !== 'append') return;
        
        for (const msg of m.messages) {
            if (!msg.message) continue;

            // 1. AUTO-VIEW STATUS
            if (msg.key.remoteJid === 'status@broadcast') {
                console.log('👁️ Auto-Viewing Status...');
                await sock.readMessages([msg.key]);
                continue;
            }

            // 2. AUTO-REACT (Reacts with a fire emoji to every text)
            if (msg.message.conversation || msg.message.extendedTextMessage) {
                await sock.sendMessage(msg.key.remoteJid, { 
                    react: { text: '🔥', key: msg.key } 
                }).catch(()=>{});
            }

            // 3. COMMAND HANDLING
            if (msg.key.fromMe) continue;
            const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim();
            console.log(`📩 WA Text Received: "${text}"`);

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

// --- WEB DASHBOARD (Keeps Koyeb Awake) ---
const app = express();
app.get('/', (req, res) => { res.send('✅ DRIZZLER IS ALIVE'); });
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => { console.log(`🌐 Web Server on port ${PORT}`); });

startTelegram();
startWhatsApp();
