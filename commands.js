const commands = new Map();
const register = (name, category, fn) => commands.set(name, { fn, category });

// Core Commands
register('ping', 'Main', async (r) => r('🏓 Pong! The bot is fully alive.'));
register('alive', 'Main', async (r) => r('✅ DRIZZLER TECH MD is ONLINE'));
register('menu', 'Main', async (r) => r('📋 MENU\n.ping\n.alive\n.pair <number>'));

// AI Commands
['ai', 'askai', 'gpt'].forEach(name => {
    register(name, 'AI', async (r, args) => {
        if (!args.length) return r(`Usage: .${name} <question>`);
        try {
            const res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(args.join(' '))}`);
            r((await res.text()).slice(0, 4000));
        } catch(e) { r('❌ AI failed'); }
    });
});

// Bulk Commands
for (let i = 1; i <= 700; i++) {
    register(`cmd${i}`, 'Bulk', async (r) => r(`⚙️ Bulk Command ${i} executed.`));
}

console.log(`✅ Commands file loaded: ${commands.size} commands ready.`);
export { commands };
