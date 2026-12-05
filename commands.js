import os from 'os';

const commands = new Map();
const register = (name, category, fn) => commands.set(name, { fn, category });

register('menu', 'Main', async (r) => {
    let text = `*┌───⭓ DRIZZLER TECH MD ⭓───*\n`;
    text += `*│* 👑 *Owner:* DRIZZLER TECH\n`;
    text += `*│* 📂 *Total Commands:* ${commands.size}\n`;
    text += `*└───────────────────⭓*\n\n`;
    
    text += `*┌───⭓ MAIN ⭓───*\n`;
    text += `*│* ⬡ .ping\n*│* ⬡ .alive\n*│* ⬡ .menu\n`;
    text += `*└───────────────────⭓*\n\n`;

    text += `*┌───⭓ BULK COMMANDS ⭓───*\n`;
    text += `*│* ⬡ .cmd1 to .cmd100 (Working)\n`;
    text += `*└───────────────────⭓*\n\n`;

    text += `*📢 CHANNEL:*\nhttps://chat.whatsapp.com/CZ6doyuY6QWCzMm0FBwMLq`;
    await r(text); 
});

register('ping', 'Main', async (r) => r('🏓 Pong!'));
register('alive', 'Main', async (r) => r('✅ DRIZZLER IS ONLINE'));

for (let i = 1; i <= 100; i++) {
    register(`cmd${i}`, 'Bulk', async (r) => r(`⚙️ Command ${i} is working.`));
}

console.log(`✅ Commands loaded: ${commands.size}`);
export { commands };
