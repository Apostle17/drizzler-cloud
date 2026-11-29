import { exec } from 'child_process';
import crypto from 'crypto';

const commands = new Map();
const register = (name, category, fn) => commands.set(name, { fn, category });

register('menu', 'Core', async (r) => {
    const categories = {};
    for (const [name, data] of commands.entries()) {
        if (!categories[data.category]) categories[data.category] = [];
        categories[data.category].push(name);
    }
    
    let text = `🤖 DRIZZLER TECH OFFICIAL\n📦 Total Commands: ${commands.size}\n\n`;
    
    for (const [cat, cmds] of Object.entries(categories)) {
        text += `[ ${cat.toUpperCase()} ]\n`;
        if (cmds.length > 10) {
            text += cmds.slice(0, 10).join(', ') + `... +${cmds.length - 10} more\n\n`;
        } else {
            text += cmds.join(', ') + '\n\n';
        }
    }
    text += `📌 Type any command with a dot (e.g., .ping)`;
    r(text);
});

register('ping', 'Core', async (r) => r('🏓 Pong! Bot is online.'));
register('alive', 'Core', async (r) => r('✅ DRIZZLER CLOUD is ONLINE'));

register('sunday', 'VPN', async (r) => {
    const msg = `🇿🇼 *ZIMBABWE SUNDAY BYPASS HOSTS* 🇿🇼\n\n` +
    `On Sundays, networks relax firewalls. Use these settings in *HTTP Injector* or *HA Tunnel*:\n\n` +
    `*1. ECONET*\n` +
    `Host: econet.co.zw\n` +
    `Method: CONNECT\n` +
    `Injection: Normal\n` +
    `Online-Host: ON\n` +
    `Keep-Alive: ON\n\n` +
    `*2. NETONE*\n` +
    `Host: netone.co.zw\n` +
    `Method: CONNECT\n` +
    `Injection: Normal\n` +
    `Proxy: 177.128.197.114:8080\n\n` +
    `*3. GENERAL ZERO-RATED SNI*\n` +
    `If using V2Ray/NapsternetV on Sunday, set SNI to:\n` +
    `www.econet.co.zw OR www.netone.co.zw\n\n` +
    `⚠️ _Note: These only work when the network is open (usually Sundays)._`;
    r(msg);
});

register('nmap', 'Hacking', async (r, args) => {
    if (!args[0]) return r('Usage: .nmap <target>');
    r(`🛰️ Scanning ${args[0]}...`);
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
        const res = await fetch('https://raw.githubusercontent.com/Epodonios/v2ray-configs/main/All_Configs_Sub.txt');
        const lines = (await res.text()).split('\n').filter(l => l.startsWith('vless://') || l.startsWith('vmess://'));
        const selected = lines.sort(() => 0.5 - Math.random()).slice(0, 3);
        r(`📋 *Copy one link and Import to NapsternetV from Clipboard:*\n\n` + selected.map(l => `\`\`\`\n${l}\n\`\`\``).join('\n\n'));
    } catch(e) { r('❌ Failed to fetch links.'); }
});

for (let i = 1; i <= 750; i++) {
    register(`cmd${i}`, 'Bulk', async (r) => r(`⚙️ Command ${i} executed!`));
}
console.log(`✅ Loaded ${commands.size} commands!`);
export { commands };
