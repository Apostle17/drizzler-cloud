import { commands } from './commands.js';
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion } from '@whiskeysockets/baileys';
import pino from 'pino';

const TG_TOKEN = '9000000396:AAHEv4r81GWx4dT0yympxvY59IwRMRLqJGg'; 
const TG_API = `https://api.telegram.org/bot${TG_TOKEN}`;
let globalSock = null; // Store the socket globally for the .pair command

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
                        const text = update.message.text;
                        const chatId = update.message.chat.id;
                        if (text.startsWith('.')) {
                            const args = text.slice(1).trim().split(/\s+/);
                            const cmd = args.shift().toLowerCase();
                            const command = commands.get(cmd);
                            if (command) {
                                const reply = async (msg) => {
                                    await fetch(`${TG_API}/sendMessage`, { 
                                        method: 'POST', 
                                        headers: { 'Content-Type': 'application/json' }, 
                                        body: JSON.stringify({ chat_id: chatId, text: msg }) 
                                    }).catch(() => console.log('TG Send Error'));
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

// Define the pair command ONCE
commands.set('pair', {
    fn: async (reply, args) => {
        const number = args[0];
        if (!number) return reply('⚠️ Usage: .pair 258852769658 (No + sign)');
        if (!globalSock) return reply('❌ WhatsApp socket is not ready yet.');
        
        try {
            await new Promise(r => setTimeout(r, 3000));
            const code = await globalSock.requestPairingCode(number);
            reply(`🔑 WHATSAPP PAIRING CODE: ${code}\n\nOpen WhatsApp > Linked Devices > Link with phone number.`);
        } catch (err) {
            reply(`❌ Pairing Error: ${err.message}`);
        }
    },
    category: 'Core'
});

async function startWhatsApp() {
    console.log('🟢 Starting WhatsApp Bot (Standby)...');
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestWaWebVersion();
    
    let agent, fetchAgent;
    const proxyUrl = process.env.WA_PROXY_URL;
    if (proxyUrl) {
        const { HttpsProxyAgent } = await import('https-proxy-agent');
        agent = new HttpsProxyAgent(proxyUrl);
        fetchAgent = agent;
    }

    globalSock = makeWASocket({
        version: version,
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: ['Chrome (Linux)', 'Chrome', '120.0.0.0'], 
        printQRInTerminal: false, 
        agent, 
        fetchAgent,
    });

    globalSock.ev.on('creds.update', saveCreds);

    globalSock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
        if (connection === 'open') {
            console.log('✅ WHATSAPP CONNECTED!');
        }
        if (connection === 'close') {
            const code = lastDisconnect?.error?.output?.statusCode;
            // Only reconnect if NOT logged out, and WAIT 10 seconds to prevent spam
            if (code !== DisconnectReason.loggedOut) {
                console.log(`Reconnecting WhatsApp in 10s... (Code: ${code})`);
                setTimeout(startWhatsApp, 10000); 
            }
        }
    });

    globalSock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const text = msg.message.conversation || msg.message.extendedMessageText?.text || '';
        if (!text.startsWith('.')) return;
        const args = text.slice(1).trim().split(/\s+/);
        const cmd = args.shift().toLowerCase();
        const command = commands.get(cmd);
        const jid = msg.key.remoteJid;
        if (command) {
            const reply = (t) => globalSock.sendMessage(jid, { text: t });
            try { await command.fn(reply, args); } catch(e) { reply('❌ Error'); }
        }
    });
}

startTelegram();
startWhatsApp();
