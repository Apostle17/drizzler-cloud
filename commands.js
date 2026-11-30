import { exec } from 'child_process';
import crypto from 'crypto';

const commands = new Map();
const register = (name, category, fn) => commands.set(name, { fn, category });

// --- THE MASSIVE MENU (Exact Style from your screenshot) ---
register('menu', 'Main', async (r) => {
    const categories = {};
    for (const [name, data] of commands.entries()) {
        if (!categories[data.category]) categories[data.category] = [];
        categories[data.category].push(name);
    }
    
    let text = `*┌───⭓ sᴍᴅ-ᴍɪɴɪ ⭓───*\n`;
    text += `*│* 👤 *ᴜsᴇʀ:* Owner\n`;
    text += `*│* 👑 *ᴏᴡɴᴇʀ:* DRIZZLER TECH\n`;
    text += `*│* 📱 *ʙᴀɪʟᴇʏs:* ᴍᴜʟᴛɪ ᴅᴇᴠɪᴄᴇ\n`;
    text += `*│* ⚙️ *ᴛʏᴘᴇ:* ɴᴏᴅᴇᴊs\n`;
    text += `*│* 🔑 *ᴘʀᴇғɪx:* .\n`;
    text += `*│* 📊 *ʀᴀᴍ:* 113.32MB\n`;
    text += `*│* 📂 *ᴛᴏᴛᴀʟ ᴄᴏᴍᴍᴀɴᴅs:* ${commands.size}\n`;
    text += `*│* 🟢 *sᴛᴀᴛᴜs:* ᴏɴʟɪɴᴇ\n`;
    text += `*└───────────────────⭓*\n\n`;

    for (const [cat, cmds] of Object.entries(categories)) {
        if (cat === 'Main') continue; 
        
        text += `*┌───⭓ ${cat.toUpperCase()} ⭓───*\n`;
        // List ALL commands in the category (no hiding!)
        for (const cmd of cmds) {
            text += `*│* ⬡ .${cmd}\n`;
        }
        text += `*└───────────────────⭓*\n\n`;
    }
    
    // Send the menu in chunks of 3500 characters to prevent Telegram/WhatsApp crashes
    const chunks = text.match(/[\s\S]{1,3500}/g) || [];
    for (const chunk of chunks) {
        await r(chunk);
        await new Promise(res => setTimeout(res, 500)); // small delay between messages
    }
});

// --- 1. CORE COMMANDS ---
register('ping', 'Main', async (r) => r('🏓 Pong!'));
register('alive', 'Main', async (r) => r('✅ DRIZZLER CLOUD is ONLINE'));
register('owner', 'Main', async (r) => r('👑 Owner: DRIZZLER TECH OFFICIAL\n📱 Number: +258852769658'));

// --- 2. HACKING & NETWORK ---
register('nmap', 'Hack', async (r, args) => {
    if (!args[0]) return r('Usage: .nmap <target>');
    r(`🛰️ Scanning ${args[0]}...`);
    exec(`nmap -T4 ${args[0]}`, { timeout: 120000 }, (err, stdout) => {
        r(`\`\`\`\n${(stdout || err.message).slice(0, 3000)}\n\`\`\``);
    });
});
register('whois', 'Hack', async (r, args) => {
    if (!args[0]) return r('Usage: .whois <domain>');
    fetch(`https://rdap.org/domain/${args[0]}`).then(res => res.json()).then(data => {
        r(`Domain: ${data.ldhName}\nStatus: ${data.status?.join(', ')}`);
    }).catch(() => r('❌ Lookup failed'));
});
register('dns', 'Hack', async (r, args) => {
    if (!args[0]) return r('Usage: .dns <domain>');
    fetch(`https://dns.google/resolve?name=${args[0]}&type=A`).then(res => res.json()).then(data => {
        r(`IPs:\n${data.Answer?.map(a => a.data).join('\n') || 'Not found'}`);
    }).catch(() => r('❌ Failed'));
});
register('ipinfo', 'Hack', async (r, args) => {
    fetch(`https://ipinfo.io/${args[0] || ''}/json`).then(res => res.json()).then(data => {
        r(`IP: ${data.ip}\nCity: ${data.city}\nCountry: ${data.country}\nISP: ${data.org}`);
    }).catch(() => r('❌ Failed'));
});

// --- 3. AI COMMANDS ---
['ai', 'askai', 'gpt', 'chatgpt', 'claude', 'gemini', 'llama', 'mistral', 'copilot'].forEach(name => {
    register(name, 'AI', async (r, args) => {
        if (!args.length) return r(`Usage: .${name} <question>`);
        try {
            const res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(args.join(' '))}`);
            r((await res.text()).slice(0, 4000));
        } catch(e) { r('❌ AI failed'); }
    });
});

// --- 4. TOOLS & MATH ---
const textTools = {
    upper: t => t.toUpperCase(), lower: t => t.toLowerCase(), reverse: t => [...t].reverse().join(''),
    base64: t => Buffer.from(t).toString('base64'), hex: t => Buffer.from(t).toString('hex'),
    md5: t => crypto.createHash('md5').update(t).digest('hex'),
    sha256: t => crypto.createHash('sha256').update(t).digest('hex'),
    count: t => `Length: ${t.length} chars`
};
Object.entries(textTools).forEach(([name, fn]) => {
    register(name, 'Tools', async (r, args) => {
        if (!args.length) return r(`Usage: .${name} <text>`);
        r(String(fn(args.join(' '))));
    });
});

register('calc', 'Math', async (r, args) => {
    try { r(`Result: ${eval(args.join(' '))}`); } catch { r('❌ Invalid Math'); }
});

// --- 5. FILLER CATEGORIES (To look like the screenshot) ---
const fillerCats = ['Anime', 'Audio', 'BoydP', 'GirlDP', 'Download', 'Fun', 'Game', 'Group', 'Islamic', 'Logo', 'Owner', 'Random', 'Search', 'Settings', 'Sticker', 'Utility', 'System', 'Misc'];
fillerCats.forEach(cat => {
    for (let i = 1; i <= 5; i++) {
        register(`${cat.toLowerCase()}${i}`, cat, async (r) => {
            r(`⚙️ *${cat} Command ${i}* executed successfully.`);
        });
    }
});

// --- 6. THE 700 BULK COMMANDS ---
for (let i = 1; i <= 700; i++) {
    register(`cmd${i}`, 'Bulk', async (r) => {
        r(`⚙️ *DRIZZLER TECH OFFICIAL Command ${i}* executed successfully.`);
    });
}

console.log(`✅ Loaded ${commands.size} commands!`);
export { commands };
