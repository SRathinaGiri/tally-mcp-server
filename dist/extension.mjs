// Entry point of the one-click Claude Desktop extension (.mcpb) of this fork. Claude Desktop passes
// the extension settings as text: switches as "true" / "false", and settings left blank as "" or as
// the unreplaced placeholder. This file turns them into the environment variables the server reads.
// Anything unclear falls back to the safe choice: privacy on, narrations hidden, read-only.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const setting = (name) => {
    const value = (process.env[name] ?? '').trim();
    delete process.env[name];
    return /^\$\{.*\}$/.test(value) ? '' : value;
};
const isOn = (value) => value.toLowerCase() === 'true';
const isOff = (value) => value.toLowerCase() === 'false';
const setOrClear = (name, value) => {
    if (value)
        process.env[name] = value;
    else
        delete process.env[name];
};
process.env.PRIVACY_MODE = isOff(setting('EXT_PRIVACY_MODE')) ? '0' : '1';
process.env.PRIVACY_NARRATION = isOn(setting('EXT_READABLE_NARRATIONS')) ? 'redact' : 'token';
process.env.PRIVACY_STATE = isOn(setting('EXT_SHOW_STATES')) ? 'keep' : 'token';
process.env.BLOCK_WRITE = isOn(setting('EXT_ALLOW_WRITE')) ? '0' : '1';
setOrClear('PRIVACY_EXTRA_GROUPS', setting('EXT_EXTRA_GROUPS'));
setOrClear('REPORT_DIR', setting('EXT_REPORT_DIR'));
setOrClear('TALLY_HOST', setting('EXT_TALLY_HOST'));
setOrClear('TALLY_PORT', setting('EXT_TALLY_PORT'));
// the settings screen is the only place that decides: ignore leftovers from other setups,
// including a .env file in whatever folder the client happens to start in
delete process.env.PRIVACY_CONFIG;
delete process.env.PRIVACY_PATTERNS;
process.env.PRIVACY_SETTINGS_PLACE = 'the settings of this extension in Claude Desktop';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
await import('./index.mjs');
//# sourceMappingURL=extension.mjs.map