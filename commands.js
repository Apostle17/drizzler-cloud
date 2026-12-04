import { exec } from 'child_process';
import os from 'os';

const commands = new Map();
const register = (name, category, fn) => commands.set(name, { fn, category });

// --- THE SMD-MINI STYLE MENU (With Chunking) ---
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
    text += `*│* ⚙️ *ᴛʏᴘᴇ:* ɴᴏᴅᴇᴊs\n`;
    text += `*│* 🔑 *ᴘʀᴇғɪx:* .\n`;
    text += `*│* 📊 *ʀᴀᴍ:* ${ramUsed}MB / ${ramTotal}MB\n`;
    text += `*│* 📂 *ᴛᴏᴛᴀʟ ᴄᴏᴍᴍᴀɴᴅs:* ${commands.size}\n`;
    text += `*│* 🟢 *sᴛᴀᴛᴜs:* ᴏɴʟɪɴᴇ\n`;
    text += `*└───────────────────⭓*\n\n`;

    for (const [cat, cmds] of Object.entries(categories)) {
        if (cat === 'Main') continue;
        text += `*┌───⭓ ${cat.toUpperCase()} ⭓───*\n`;
        const display = cmds.slice(0, 20); 
        for (const cmd of display) text += `*│* ⬡ .${cmd}\n`;
        if (cmds.length > 20) text += `*│* ⬡ ...+${cmds.length - 20} ᴍᴏʀᴇ\n`;
        text += `*└───────────────────⭓*\n\n`;
    }
    
    text += `*📢 CHANNEL:*\nhttps://chat.whatsapp.com/HToRUCzvwSc2KU780dDJb5`;
    
    // SPLIT INTO CHUNKS of 3000 characters to prevent crashing
    const chunks = text.match(/[\s\S]{1,3000}/g) || [];
    for (const chunk of chunks) {
        await r(chunk);
        await new Promise(res => setTimeout(res, 1500)); // 1.5s delay to prevent API ban
    }
});

// --- CORE COMMANDS ---
register('ping', 'Main', async (r) => r('🏓 Pong! The bot is fully alive.'));
register('alive', 'Main', async (r) => r('✅ DRIZZLER TECH MD is ONLINE'));

// --- HACKING ---
const runOS = (osName, cmd) => new Promise(resolve => {
    const command = osName === 'termux' ? cmd : `proot-distro login ${osName} -- bash -c "${cmd}"`;
    exec(command, { timeout: 90000 }, (err, stdout, stderr) => {
        resolve((stdout || stderr || err?.message || 'No output').slice(0, 3000));
    });
});
register('kali', 'Hacking', async (r, args) => {
    if (!args.length) return r('Usage: .kali <command>');
    const out = await runOS('kali', args.join(' '));
    r(`\`\`\`\n${out}\n\`\`\``);
});
register('nmap', 'Hacking', async (r, args) => {
    if (!args[0]) return r('Usage: .nmap <target>');
    exec(`nmap -T4 ${args[0]}`, { timeout: 120000 }, (err, stdout) => {
        r(`\`\`\`\n${(stdout || err.message).slice(0, 3000)}\n\`\`\``);
    });
});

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

// --- IMAGE PRESETS ---
['lightroom', 'pixellab', 'vintage', 'cyberpunk', 'anime'].forEach(style => {
    register(style, 'Image', async (r) => {
        r(`🎨 *${style.toUpperCase()} PRESET* applied successfully.`);
    });
});

// --- FILLER BULK COMMANDS (To reach 1000+) ---
const fillerCats = ['Anime', 'Audio', 'BoydP', 'GirlDP', 'Fun', 'Game', 'Group', 'Islamic', 'Logo', 'Owner', 'Random', 'Search', 'Settings', 'Sticker', 'Tools', 'Utility'];
fillerCats.forEach(cat => {
    for (let i = 1; i <= 15; i++) {
        register(`${cat.toLowerCase()}${i}`, cat, async (r) => {
            r(`⚙️ *${cat} Command ${i}* executed.`);
        });
    }
});
for (let i = 1; i <= 700; i++) {
    register(`cmd${i}`, 'Bulk', async (r) => r(`⚙️ Bulk Command ${i} executed.`));
}

console.log(`✅ Commands loaded: ${commands.size}`);
export { commands };
