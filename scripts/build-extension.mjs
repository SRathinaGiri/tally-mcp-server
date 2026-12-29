// Builds the one-click Claude Desktop extension of this fork: node scripts/build-extension.mjs
// Starts from the original manifest.json, so new upstream versions need no edits here.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fork = 'https://github.com/SRathinaGiri/tally-mcp-server';
const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (m.version !== pkg.version) throw new Error(`manifest ${m.version} and package ${pkg.version} differ`);

m.name = 'tally-mcp-server-private-tokens';
m.display_name = 'Tally Prime (Private Tokens fork)';
m.description = 'Tally Prime for Claude, with names and personal details replaced by private tokens. A fork of tally-mcp-server by Dhananjay Gokhale.';
m.long_description = `This is a fork of [tally-mcp-server](https://github.com/dhananjay1405/tally-mcp-server) by **Dhananjay Gokhale**, who created and maintains the original. The only difference is private tokens: names and personal details are replaced by tokens such as DEBTOR_4821 before they reach the AI, and reports with real names are saved on your own computer.\n\nIf you also have the original Tally Prime extension, switch it off while using this one: it shares real names.`;
// both names are shown; the original author's e-mail is left out so that questions about the fork do not go there
m.author = { name: `${m.author.name}, Rathinagiri (Privacy Tokens Fork)`, url: m.author.url };
m.repository = { type: 'git', url: `${fork}.git` };
m.homepage = `${fork}#readme`;
m.documentation = `${fork}/blob/main/docs/PRIVACY.md`;
m.support = `${fork}#about-this-fork`;
m.license = 'MIT';

const set = (type, title, description, def) => ({ type, title, description, required: false, ...(def === undefined ? {} : { default: def }) });
m.user_config = {
    privacy_mode: set('boolean', 'Privacy mode', 'On: names and personal details are replaced by tokens before the AI sees them. Off: everything is shared as it is.', true),
    readable_narrations: set('boolean', 'Let the AI read narrations', 'Off: narrations are hidden. On: the AI reads them, with known names and identifiers replaced. Names that are not ledgers in Tally will be visible.', false),
    show_states: set('boolean', 'Show state names', 'On: state names are shared, for example for GST inter-state analysis.', false),
    extra_groups: set('string', 'More groups to hide', 'Optional. Tally groups whose ledgers should also become tokens, separated by commas. Example: Salary Payable, Staff Advances', ''),
    allow_write: set('boolean', 'Allow changes in Tally', 'Off: read-only. On: the AI can create, change and delete ledgers and vouchers in Tally.', false),
    report_dir: set('directory', 'Reports folder', 'Optional. Where reports with real names are saved. Blank: Documents\\Tally MCP Reports'),
    tally_host: set('string', 'Tally host', 'Name or IP address of the computer running Tally', 'localhost'),
    tally_port: set('number', 'Tally port', 'Port of the Tally XML server', 9000)
};
m.server = {
    type: 'node',
    entry_point: 'dist/extension.mjs',
    mcp_config: {
        command: 'node',
        args: ['${__dirname}/dist/extension.mjs'],
        env: Object.fromEntries(Object.keys(m.user_config).map((k) => [`EXT_${k.toUpperCase()}`, `\${user_config.${k}}`]))
    }
};
// write tools exist only when the user allows them, so they are not advertised
const writeTools = /^(ledger-create-update|delete-master|voucher-)/;
m.tools = m.tools.filter((t) => !writeTools.test(t.name)).concat(
    { name: 'privacy-status', description: 'shows the current privacy settings' },
    { name: 'export-report', description: 'saves a report with real names on your computer' },
    { name: 'export-query', description: 'saves query results with real names as a CSV file on your computer' });
m.tools_generated = true;

const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'tally-mcpb-'));
fs.writeFileSync(path.join(stage, 'manifest.json'), JSON.stringify(m, null, 2));
for (const f of ['package.json', 'package-lock.json', 'LICENSE', 'README.md', 'docs/PRIVACY.md', 'docs/CHANGELOG.md'])
    fs.cpSync(path.join(root, f), path.join(stage, f));
// the web server is not part of a desktop extension
fs.cpSync(path.join(root, 'dist'), path.join(stage, 'dist'), { recursive: true, filter: (f) => !/\.map$|server\.mjs$/.test(f) });
const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });
run('npm ci --omit=dev --ignore-scripts --no-audit --no-fund', stage);
const out = path.join(root, `tally-mcp-server-private-tokens-v${m.version}.mcpb`);
run(`npx --yes @anthropic-ai/mcpb@2.1.2 pack . "${out}"`, stage);
fs.rmSync(stage, { recursive: true, force: true });
const sha = crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex');
console.log(`\n${out}\nSHA-256 ${sha}`);
