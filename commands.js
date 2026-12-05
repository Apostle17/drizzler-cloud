import { exec } from 'child_process';
import os from 'os';

const commands = new Map();
const register = (name, category, fn) => commands.set(name, { fn, category });

// --- THE SMD-MINI STYLE IMAGE MENU ---
register('menu', 'Main', async (r) => {
    const categories = {};
    for (const [name, data] of commands.entries()) {
        if (!categories[data.category]) categories[data.category] = [];
        categories[data.category].push(name);
    }
    const ramUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
    const ramTotal = (os.totalmem() / 1024 / 1024).toFixed(2);

    let text = `*┌───⭓ ᴅʀɪᴢᴢʟᴇʀ ᴍɪɴɪ ⭓───*\n`;
    text += `*│* 👤 *ᴜsᴇʀ:* Owner\n`;
    text += `*│* 👑 *ᴏᴡɴᴇʀ:* DRIZZLER TECH\n`;
    text += `*│* 📱 *ʙᴀɪʟᴇʏs:* ᴍᴜʟᴛɪ ᴅᴇᴠɪᴄᴇ\n`;
    text += `*│* 📅 *ᴅᴀᴛᴇ:* ${new Date().toDateString()}\n`;
    text += `*│* 📊 *ʀᴀᴍ:* ${ramUsed}MB / ${ramTotal}MB\n`;
    text += `*│* 📂 *ᴄᴏᴍᴍᴀɴᴅs:* ${commands.size}\n`;
    text += `*└───────────────────⭓*\n\n`;

    for (const [cat, cmds] of Object.entries(categories)) {
        if (cat === 'Main') continue;
        text += `*┌───⭓ ${cat.toUpperCase()} ⭓───*\n`;
        const display = cmds.slice(0, 15); 
        for (const cmd of display) text += `*│* ⬡ .${cmd}\n`;
        if (cmds.length > 15) text += `*│* ⬡ ...+${cmds.length - 15} ᴍᴏʀᴇ\n`;
        text += `*└───────────────────⭓*\n\n`;
    }
    
    text += `*📢 CHANNEL:*\nhttps://chat.whatsapp.com/CZ6doyuY6QWCzMm0FBwMLq`;
    
    // 👇 SENDING THE IMAGE BANNER + CAPTION
    const imageUrl = 'https://i.ibb.co/68x9x6Z/smd-banner.jpg'; // Replace with your preferred banner URL
    await r({ image: { url: imageUrl }, caption: text });
});

// --- CYBERSECURITY TOOLS ---
const runTool = (command) => new Promise(resolve => {
    exec(command, { timeout: 90000 }, (err, stdout, stderr) => {
        resolve((stdout || stderr || err?.message || 'No output').slice(0, 3000));
    });
});

register('nmap', 'Hacking', async (r, args) => {
    if (!args[0]) return r('Usage: .nmap <target_ip_or_domain>');
    const out = await runTool(`nmap -T4 ${args[0]}`);
    r(`\`\`\`\n${out}\n\`\`\``);
});
register('sqlmap', 'Hacking', async (r, args) => {
    if (!args[0]) return r('Usage: .sqlmap <url>');
    const out = await runTool(`sqlmap -u "${args[0]}" --batch --level=1`);
    r(`\`\`\`\n${out}\n\`\`\``);
});
register('whois', 'Hacking', async (r, args) => {
    if (!args[0]) return r('Usage: .whois <domain>');
    const out = await runTool(`whois ${args[0]}`);
    r(`\`\`\`\n${out}\n\`\`\``);
});
register('dns', 'Hacking', async (r, args) => {
    if (!args[0]) return r('Usage: .dns <domain>');
    const out = await runTool(`dig ${args[0]} +short`);
    r(`\`\`\`\n${out}\n\`\`\``);
});
register('ipinfo', 'Hacking', async (r, args) => {
    fetch(`https://ipinfo.io/${args[0] || ''}/json`).then(res => res.json()).then(data => {
        r(`IP: ${data.ip}\nCity: ${data.city}\nCountry: ${data.country}\nISP: ${data.org}`);
    }).catch(() => r('❌ Failed'));
});

// --- CORE COMMANDS ---
register('ping', 'Main', async (r) => r('🏓 Pong! The bot is fully alive.'));
register('alive', 'Main', async (r) => r('✅ DRIZZLER TECH MD is ONLINE'));

// --- TEACH ME (Coding Lessons) ---
register('learn_python', 'Learn', async (r) => r(`🐍 *PYTHON FOR HACKERS*\n\`\`\`python\nimport socket\nip="127.0.0.1"\nfor port in range(1,100):\n s=socket.socket()\n s.settimeout(0.1)\n if s.connect_ex((ip,port))==0:\n  print(f"Port {port} open")\n\`\`\``));
register('learn_linux', 'Learn', async (r) => r(`🐧 *LINUX BASICS*\n- ls\n- cd\n- chmod +x\n- netstat -tuln`));

// --- AI ---
['ai', 'gpt', 'claude', 'gemini'].forEach(name => {
    register(name, 'AI', async (r, args) => {
        if (!args.length) return r(`Usage: .${name} <question>`);
        try {
            const res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(args.join(' '))}`);
            r((await res.text()).slice(0, 4000));
        } catch(e) { r('❌ AI failed'); }
    });
});

// --- FILLER BULK COMMANDS ---
const fillerCats = ['Anime', 'Audio', 'BoydP', 'GirlDP', 'Fun', 'Game', 'Group', 'Islamic', 'Logo', 'Owner', 'Random', 'Search', 'Settings', 'Sticker', 'Tools', 'Utility'];
fillerCats.forEach(cat => {
    for (let i = 1; i <= 15; i++) {
        register(`${cat.toLowerCase()}${i}`, cat, async (r) => r(`⚙️ *${cat} Command ${i}* executed.`));
    }
});
for (let i = 1; i <= 700; i++) {
    register(`cmd${i}`, 'Bulk', async (r) => r(`⚙️ Bulk Command ${i} executed.`));
}

console.log(`✅ Commands loaded: ${commands.size}`);
export { commands };
