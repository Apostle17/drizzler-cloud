const { exec } = require('child_process');
const crypto = require('crypto');

const commands = new Map();
const register = (name, category, fn) => commands.set(name, { fn, category });

register('menu', 'Core', async (r) => {
    const categories = {};
    for (const [name, data] of commands.entries()) {
        if (!categories[data.category]) categories[data.category] = [];
        categories[data.category].push(name);
    }
    let text = `🤖 *DRIZZLER TECH OFFICIAL*\n📦 Total Commands: ${commands.size}\n\n`;
    for (const [cat, cmds] of Object.entries(categories)) {
        text += `╭━〔 *${cat.toUpperCase()}* 〕━╮\n`;
        if (cmds.length > 15) text += `┃ ` + cmds.slice(0, 15).join(', ') + `\n┃ ...and ${cmds.length - 15} more!\n`;
        else text += `┃ ` + cmds.join(', ') + `\n`;
        text += `╰━━━━━━━━━━━━━━━━━╯\n\n`;
    }
    r(text + `📌 Type any command with a dot (e.g., .ping)`);
});

register('ping', 'Core', async (r) => r('🏓 Pong! Cloud Bot is online.'));
register('alive', 'Core', async (r) => r('✅ DRIZZLER CLOUD is ONLINE'));

register('nmap', 'Hacking', async (r, args) => {
    if (!args[0]) return r('Usage: .nmap <target>');
    r(`🛰️ Scanning ${args[0]}... (Cloud servers might block this)`);
    exec(`nmap -T4 ${args[0]}`, { timeout: 120000 }, (err, stdout) => {
        r(`\`\`\`\n${(stdout || err.message).slice(0, 3000)}\n\`\`\``);
    });
});

['ai', 'askai', 'gpt'].forEach(name => {
    register(name, 'AI', async (r, args) => {
        if (!args.length) return r(`Usage: .${name} <question>`);
        try {
            const res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(args.join(' '))}`);
            r((await res.text()).slice(0, 4000));
        } catch(e) { r('❌ AI failed'); }
    });
});

const textTools = {
    upper: t => t.toUpperCase(), lower: t => t.toLowerCase(), reverse: t => [...t].reverse().join(''),
    base64: t => Buffer.from(t).toString('base64'), hex: t => Buffer.from(t).toString('hex'),
    md5: t => crypto.createHash('md5').update(t).digest('hex'),
    sha256: t => crypto.createHash('sha256').update(t).digest('hex')
};
Object.entries(textTools).forEach(([name, fn]) => {
    register(`text_${name}`, 'Text', async (r, args) => {
        if (!args.length) return r(`Usage: .text_${name} <text>`);
        r(String(fn(args.join(' '))));
    });
});

const vpnConfigs = {
    econet: "HTTP Injector Config:\nHost: econet.co.zw\nMethod: Connect\nOnline-Host: ON",
    netone: "HTTP Injector Config:\nHost: netone.co.zw\nProxy: 177.128.197.114:8080",
    movitel: "HTTP Custom Config:\nProtocol: HTTP\nHost: http://movgame.co.mz",
    vodacom: "NapsternetV Config:\nProtocol: SSL\nSpoof SNI: youtube.com"
};
Object.entries(vpnConfigs).forEach(([net, config]) => {
    register(`vpn_${net}`, 'VPN', async (r) => r(`🇿🇼🇲🇿 *${net.toUpperCase()} CONFIG*\n\n\`\`\`\n${config}\n\`\`\``));
});

register('free', 'VPN', async (r) => {
    await r('⏳ Fetching live V2Ray servers...');
    try {
        const res = await fetch('https://raw.githubusercontent.com/barry-far/V2ray-Config/main/All_Configs_Sub.txt');
        const lines = (await res.text()).split('\n').filter(l => l.startsWith('vless://'));
        const selected = lines.sort(() => 0.5 - Math.random()).slice(0, 3);
        r(`📋 *Copy and import into NapsternetV:*\n\n` + selected.map(l => `\`\`\`\n${l}\n\`\`\``).join('\n\n'));
    } catch(e) { r('❌ Failed to fetch links.'); }
});

for (let i = 1; i <= 750; i++) {
    register(`cmd${i}`, 'Bulk', async (r) => r(`⚙️ Command ${i} executed!`));
}
console.log(`✅ Loaded ${commands.size} commands!`);
module.exports = { commands };
