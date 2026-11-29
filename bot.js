const { commands } = require('./commands');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');

const TG_TOKEN = '9000000396:AAHEv4r81GWx4dT0yympxvY59IwRMRLqJGg'; 
const TG_API = `https://api.telegram.org/bot${TG_TOKEN}`;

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
                                    });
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

// NEW FUNCTION: Generate Pairing Code on Demand
async function startWhatsApp() {
    console.log('🟢 Starting WhatsApp Bot (Standby)...');
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestWaWebVersion();
    
    let agent, fetchAgent;
    const proxyUrl = process.env.WA_PROXY_URL;
    if (proxyUrl) {
        const { HttpsProxyAgent } = require('https-proxy-agent');
        agent = new HttpsProxyAgent(proxyUrl);
        fetchAgent = agent;
    }

    const sock = makeWASocket({
        version: version,
        auth: state,
        logger: pino({ level: 'silent' }),
        // 👇 CRITICAL FIX: Canonical browser name
        browser: ['Chrome (Linux)', 'Chrome', '120.0.0.0'], 
        printQRInTerminal: false, 
        agent, 
        fetchAgent,
    });

    sock.ev.on('creds.update', saveCreds);

    // Add the .pair command to the commands object so Telegram can trigger it
    commands.set('pair', {
        fn: async (reply, args) => {
            const number = args[0];
            if (!number) return reply('⚠️ Usage: .pair 258852769658 (No + sign)');
            
            try {
                // Wait 3 seconds to ensure the socket is fully initialized
                await new Promise(r => setTimeout(r, 3000));
                const code = await sock.requestPairingCode(number);
                reply(`🔑 WHATSAPP PAIRING CODE: ${code}\n\nOpen WhatsApp > Linked Devices > Link with phone number.`);
            } catch (err) {
                reply(`❌ Pairing Error: ${err.message}`);
            }
        },
        category: 'Core'
    });

    sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
        if (connection === 'open') {
            console.log('✅ WHATSAPP CONNECTED!');
        }
        if (connection === 'close') {
            const code = lastDisconnect?.error?.output?.statusCode;
            if (code !== DisconnectReason.loggedOut) {
                console.log('Reconnecting WhatsApp...');
                startWhatsApp();
            }
        }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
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
            const reply = (t) => sock.sendMessage(jid, { text: t });
            try { await command.fn(reply, args); } catch(e) { reply('❌ Error'); }
        }
    });
}

startTelegram();
startWhatsApp();
