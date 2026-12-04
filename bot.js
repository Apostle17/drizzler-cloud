import { commands } from './commands.js';
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion } from '@whiskeysockets/baileys';
import pino from 'pino';
import express from 'express';

// 👇 YOUR NEW TOKEN
const TG_TOKEN = '9000000396:AAEZlKe9OME6T6B28jfRBAcrZk9UyEkTGVo'; 
const TG_API = `https://api.telegram.org/bot${TG_TOKEN}`;

// --- .PAIR COMMAND ---
commands.set('pair', {
    fn: async (reply, args) => {
        const number = args[0];
        if (!number) return reply('⚠️ Usage: .pair 258878500097');
        reply(`⏳ Generating code for +${number}...`);
        try {
            const { state, saveCreds } = await useMultiFileAuthState(`auth_info_${number}`);
            const { version } = await fetchLatestWaWebVersion();
            const newSock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), browser: ['Mac OS', 'Chrome', '14.4.1'], printQRInTerminal: false });
            newSock.ev.on('creds.update', saveCreds);
            await new Promise(r => setTimeout(r, 3000));
            const code = await newSock.requestPairingCode(number.trim(), "DRIZZLER");
            reply(`🔑 CODE: ${code?.match(/.{1,4}/g)?.join('-') || code}`);
            newSock.ev.on('connection.update', ({ connection }) => {
                if (connection === 'open') reply(`✅ +${number} CONNECTED!`);
            });
        } catch (err) { reply(`❌ Error: ${err.message}`); }
    }, category: 'Main'
});

// --- TELEGRAM BOT ---
async function startTelegram() {
    console.log('📱 Starting Telegram Bot...');
    let lastUpdateId = 0;
    while (true) {
        try {
            const res = await fetch(`${TG_API}/getUpdates?offset=${lastUpdateId + 1}&timeout=30`);
            const data = await res.json();
            
            // Log if Telegram returns an error (like a revoked token)
            if (!data.ok) {
                console.log('❌ Telegram API Error:', data.description);
            }

            if (data.ok && data.result.length > 0) {
                for (const update of data.result) {
                    lastUpdateId = update.update_id;
                    if (update.message && update.message.text) {
                        const text = update.message.text.trim();
                        console.log(`📩 Telegram received: "${text}"`); // DEBUG LOG
                        
                        if (text.startsWith('.')) {
                            const args = text.slice(1).trim().split(/\s+/);
                            const cmd = args.shift().toLowerCase();
                            const command = commands.get(cmd);
                            
                            if (command) {
                                console.log(`⚙️ Executing command: ${cmd}`);
                                const chatId = update.message.chat.id;
                                const reply = async (msg) => {
                                    const body = { chat_id: chatId, text: typeof msg === 'object' ? msg.caption : msg };
                                    if (typeof msg === 'object' && msg.image) { body.photo = msg.image.url; }
                                    await fetch(`${TG_API}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
                                };
                                try { await command.fn(reply, args); } catch(e) { await reply('❌ Error: ' + e.message); }
                            }
                        }
                    }
                }
            }
        } catch (e) { console.log('Network Error:', e.message); await new Promise(r => setTimeout(r, 2000)); }
        await new Promise(r => setTimeout(r, 500));
    }
}

// --- MAIN WHATSAPP BOT ---
async function startMainWhatsApp() {
    console.log('🟢 Starting Main WhatsApp Bot...');
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestWaWebVersion();

    const mainSock = makeWASocket({
        version, auth: state, logger: pino({ level: 'silent' }), browser: ['Mac OS', 'Chrome', '14.4.1'], printQRInTerminal: false
    });

    mainSock.ev.on('creds.update', saveCreds);
    mainSock.ev.on('connection.update', ({ connection }) => {
        if (connection === 'open') console.log('✅ MAIN WHATSAPP CONNECTED!');
    });

    mainSock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim();
        
        if (text.startsWith('.')) {
            console.log(`📩 WhatsApp received: "${text}"`); // DEBUG LOG
            const args = text.slice(1).trim().split(/\s+/);
            const cmd = args.shift().toLowerCase();
            const command = commands.get(cmd);
            
            if (command) {
                console.log(`⚙️ Executing command: ${cmd}`);
                const reply = (t) => mainSock.sendMessage(msg.key.remoteJid, typeof t === 'object' ? t : { text: t });
                try { await command.fn(reply, args); } catch(e) { reply('❌ Error'); }
            }
        }
    });
}

// --- WEB DASHBOARD (Keeps Koyeb Awake) ---
const app = express();
app.get('/', (req, res) => { res.send('✅ DRIZZLER TECH MD IS ALIVE AND RUNNING.'); });
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => { console.log(`🌐 Web Server running on port ${PORT}`); });

startTelegram();
startMainWhatsApp();
