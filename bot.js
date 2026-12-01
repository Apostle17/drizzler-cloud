import { commands } from './commands.js';
import pkg from 'queenjusmy-baileys-v1';
const { makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion } = pkg;
import pino from 'pino';
import express from 'express';

const TG_TOKEN = '9000000396:AAHEv4r81GWx4dT0yympxvY59IwRMRLqJGg'; 
const TG_API = `https://api.telegram.org/bot${TG_TOKEN}`;
let globalSock = null;
let isSocketReady = false; 

// ==========================================
// 1. TELEGRAM BOT
// ==========================================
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

// ==========================================
// 2. WHATSAPP BOT
// ==========================================
async function startWhatsApp() {
    console.log('🟢 Starting WhatsApp Bot...');
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestWaWebVersion();

    globalSock = makeWASocket({
        version: version,
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: ['Ubuntu', 'Chrome', '20.00.1'], 
        printQRInTerminal: false
    });

    globalSock.ev.on('creds.update', saveCreds);

    globalSock.ev.on('connection.update', async ({ connection, qr, lastDisconnect }) => {
        if (connection === 'connecting' || qr) {
            isSocketReady = true;
            console.log('✅ WhatsApp socket is ready for pairing.');
        }
        if (connection === 'open') {
            console.log('✅ WHATSAPP CONNECTED!');
        }
        if (connection === 'close') {
            isSocketReady = false; 
            const code = lastDisconnect?.error?.output?.statusCode;
            if (code !== DisconnectReason.loggedOut) {
                console.log(`Reconnecting in 15s... (Code: ${code})`);
                setTimeout(startWhatsApp, 15000); 
            }
        }
    });

    globalSock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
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

// ==========================================
// 3. WEB DASHBOARD
// ==========================================
const app = express();
app.use(express.json());

app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>DRIZZLER PAIR</title>
        <style>
            body { background-color: #0b1120; color: #fff; font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
            .card { background: #1e293b; padding: 30px 20px; border-radius: 16px; text-align: center; width: 90%; max-width: 350px; border: 1px solid #334155; }
            h1 { font-size: 22px; margin-bottom: 5px; }
            p { color: #94a3b8; font-size: 13px; margin-bottom: 25px; }
            input { width: 100%; padding: 16px; margin-bottom: 15px; border-radius: 12px; border: 1px solid #334155; background: #0f172a; color: #fff; font-size: 16px; box-sizing: border-box; text-align: center; letter-spacing: 2px; }
            button { width: 100%; padding: 16px; border-radius: 12px; border: none; background: #3b82f6; color: #fff; font-weight: bold; font-size: 16px; cursor: pointer; }
            button:active { background: #2563eb; }
            #result { margin-top: 25px; font-size: 26px; font-weight: bold; color: #10b981; letter-spacing: 3px; min-height: 35px; }
        </style>
    </head>
    <body>
        <div class="card">
            <h1>DRIZZLER TECH MD</h1>
            <p>SECURE PAIRING TERMINAL</p>
            <input type="text" id="number" placeholder="258852769658">
            <button onclick="generateCode()">GENERATE PAIR CODE</button>
            <div id="result"></div>
        </div>
        <script>
            async function generateCode() {
                const number = document.getElementById('number').value;
                const resultDiv = document.getElementById('result');
                if (!number) return alert('Enter number first');
                
                resultDiv.innerText = '...';
                resultDiv.style.color = '#3b82f6';

                try {
                    const res = await fetch('/pair', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ number })
                    });
                    const data = await res.json();
                    
                    if (data.code) {
                        resultDiv.innerText = data.code;
                        resultDiv.style.color = '#10b981';
                    } else {
                        resultDiv.innerText = data.error;
                        resultDiv.style.color = '#ef4444';
                        resultDiv.style.fontSize = '16px';
                    }
                } catch (e) {
                    resultDiv.innerText = 'Server Error';
                }
            }
        </script>
    </body>
    </html>
    `);
});

app.post('/pair', async (req, res) => {
    const number = req.body.number;
    if (!number) return res.json({ error: 'Number required' });
    if (!globalSock || !isSocketReady) return res.json({ error: 'Wait 10s for connection' });

    try {
        const code = await globalSock.requestPairingCode(number.trim(), "DRIZZLER");
        const formattedCode = code?.match(/.{1,4}/g)?.join('-') || code;
        res.json({ code: formattedCode });
    } catch (err) {
        res.json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🌐 Web Dashboard running on port ${PORT}`);
});

startTelegram();
startWhatsApp();
