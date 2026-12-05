import { exec } from 'child_process';
import os from 'os';

const commands = new Map();
const register = (name, category, fn) => commands.set(name, { fn, category });

register('menu', 'Main', async (r) => {
    const categories = {};
    for (const [name, data] of commands.entries()) {
        if (!categories[data.category]) categories[data.category] = [];
        categories[data.category].push(name);
    }
    let text = `*┌───⭓ ᴅʀɪᴢᴢʟᴇʀ ᴍɪɴɪ ⭓───*\n*│* 👑 *ᴏᴡɴᴇʀ:* DRIZZLER TECH\n*│* 📂 *ᴄᴏᴍᴍᴀɴᴅs:* ${commands.size}\n*└───────────────────⭓*\n\n`;
    for (const [cat, cmds] of Object.entries(categories)) {
        if (cat === 'Main') continue;
        text += `*┌───⭓ ${cat.toUpperCase()} ⭓───*\n`;
        for (const cmd of cmds.slice(0, 15)) text += `*│* ⬡ .${cmd}\n`;
        text += `*└───────────────────⭓*\n\n`;
    }
    text += `*📢 CHANNEL:*\nhttps://chat.whatsapp.com/CZ6doyuY6QWCzMm0FBwMLq`;
    
    // Sending Image Menu
    await r({ image: { url: 'https://i.ibb.co/68x9x6Z/smd-banner.jpg' }, caption: text });
});

// CORE
register('ping', 'Main', async (r) => r('🏓 Pong!'));
register('alive', 'Main', async (r) => r('✅ DRIZZLER IS ONLINE'));

// BULK COMMANDS
for (let i = 1; i <= 700; i++) {
    register(`cmd${i}`, 'Bulk', async (r) => r(`⚙️ Command ${i}`));
}
console.log(`✅ Commands loaded: ${commands.size}`);
export { commands };
