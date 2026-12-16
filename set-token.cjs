'use strict';
/**
 * 官方 issue #326 方案：用浏览器已登录会话的 passToken 写入 .mi.json，绕过小米异地登录风控。
 *
 * 用法：
 *   1) 在电脑 Chrome/Edge 打开 https://account.xiaomi.com 并登录你的小米账号
 *   2) F12 → Application(应用程序) → Cookies → account.xiaomi.com → 找到 passToken → 点值 → Ctrl+C
 *   3) 回到本目录运行：node set-token.cjs
 *
 * 脚本从剪贴板读取 token（不经过对话、不留命令行历史），写入
 * ~/.migptgui/default/.mi.json 的 mina 与 miiot 两处，随后自动验证会话是否可用。
 * 可选：node set-token.cjs --show-guide  仅打印取 token 的图文步骤。
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const BASE_DIR = path.join(os.homedir(), '.migptgui', 'default');
const CONFIG_PATH = path.join(BASE_DIR, 'migptgui.json');
const SESSION_PATH = path.join(BASE_DIR, '.mi.json');
const LIB_PATH = path.join(__dirname, 'migpt-cli', 'node_modules', 'mi-service-lite');

const GUIDE = `
===== 如何获取 passToken（约 1 分钟）=====
1. 用 Chrome 或 Edge 打开：https://account.xiaomi.com
2. 登录你的小米账号（确保是 MiGPT 配置里那个账号）。
   若浏览器提示安全验证，就在浏览器里完成——这次是真人操作，比程序点链接可靠。
3. 登录成功后按 F12 打开开发者工具，顶部切到「Application / 应用程序」。
4. 左侧展开 Cookies → 点 account.xiaomi.com。
5. 在右侧列表里找到 Name 为 passToken 的那一行，点它的 Value 单元格，Ctrl+C 复制。
6. 回到本目录运行：node set-token.cjs
   （脚本会自动从剪贴板读取，token 不会显示在屏幕上）
========================================
`;

function mask(s) {
  return String(s).replace(/https?:\/\/[^\s"'<>）)]+/g, (u) =>
    /account\.xiaomi\.com/.test(u) && /authStart|context=|[?&]sid=/.test(u)
      ? '[验证链接已隐藏]'
      : u,
  );
}
for (const level of ['log', 'error', 'warn']) {
  const orig = console[level].bind(console);
  console[level] = (...a) => orig(...a.map((x) => (typeof x === 'string' ? mask(x) : x)));
}

function readClipboard() {
  try {
    return execFileSync('powershell', ['-NoProfile', '-Command', 'Get-Clipboard -Raw'], {
      encoding: 'utf8',
      timeout: 10000,
    }).trim();
  } catch (e) {
    console.error('[×] 读取剪贴板失败：' + e.message);
    return '';
  }
}

function loadSpeaker() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error('[×] 找不到配置：' + CONFIG_PATH);
    return null;
  }
  try {
    const d = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    const sp = d && d.config && d.config.speaker;
    if (!sp || !sp.userId || !sp.password) throw new Error('缺少 speaker.userId/password');
    return { userId: sp.userId, password: sp.password, did: sp.did };
  } catch (e) {
    console.error('[×] 读取账号配置失败：' + e.message);
    return null;
  }
}

function main() {
  if (process.argv[2] === '--show-guide') {
    console.log(GUIDE);
    return;
  }

  console.log('===== passToken 直登：写入 .mi.json 并验证 =====');
  const speaker = loadSpeaker();
  if (!speaker) process.exit(1);

  const token = readClipboard();
  if (!token) {
    console.error('[×] 剪贴板为空。请先按下面的步骤复制 passToken：');
    console.log(GUIDE);
    process.exit(1);
  }
  if (/^https?:\/\//i.test(token)) {
    console.error('[×] 剪贴板里是验证链接，不是 passToken。你之前复制的是 authStart 链接。');
    console.log(GUIDE);
    process.exit(2);
  }
  if (/\s/.test(token) || token.length < 16) {
    console.error('[×] 剪贴板内容不像 passToken（含空白或太短）。');
    console.log(GUIDE);
    process.exit(2);
  }

  if (!fs.existsSync(BASE_DIR)) {
    console.error('[×] 目标目录不存在：' + BASE_DIR);
    process.exit(1);
  }

  // 读取已有缓存（保留 device / serviceToken 等），没有则新建
  let store = {};
  if (fs.existsSync(SESSION_PATH)) {
    try {
      store = JSON.parse(fs.readFileSync(SESSION_PATH, 'utf8')) || {};
    } catch {
      store = {};
    }
  }
  // 固定 deviceId（社区实测：随机 deviceId 会让验证设备与登录设备不一致，导致风控反复触发）
  const FIXED_DEVICE_ID = 'android_f4c8b2e6-3a71-4d90-9c25-8b17e4a6d0f3';
  for (const svc of ['mina', 'miiot']) {
    const prev = store[svc] || {};
    store[svc] = {
      ...prev,
      deviceId: prev.deviceId || FIXED_DEVICE_ID,
      userId: speaker.userId,
      password: speaker.password,
      did: speaker.did || prev.did,
      pass: { ...(prev.pass || {}), passToken: token },
    };
  }
  _speaker = speaker; // 供 verify() 复用
  fs.writeFileSync(SESSION_PATH, JSON.stringify(store), 'utf8');
  console.log('[√] 已写入 ' + SESSION_PATH);
  console.log('    mina / miiot 均写入 passToken，deviceId 已固定（token 不显示）');

  process.chdir(BASE_DIR);
  verify().then(
    (ok) => {
      console.log('\n[结论] ' + (ok ? '会话有效！现在可在 Web 界面启动机器人。' : '会话仍无效，见上方错误。'));
      process.exit(ok ? 0 : 3);
    },
    (e) => {
      console.error('[×] 验证异常：' + (e && e.message ? e.message : e));
      process.exit(3);
    },
  );
}

async function verify() {
  let lib;
  try {
    lib = require(LIB_PATH);
  } catch (e) {
    console.error('[×] 加载 mi-service-lite 失败：' + e.message);
    return false;
  }
  console.log('\n[验证] 用缓存会话登录（relogin=true，跳过密码流程）...');
  const base = {
    userId: speakerArg().userId,
    password: speakerArg().password,
    did: speakerArg().did,
    relogin: true,
    enableTrace: false,
    timeout: 20000,
  };
  const na = await lib.getMiNA(base);
  console.log('  mina: ' + (na ? '成功' : '失败'));
  const iot = await lib.getMiIOT(base);
  console.log('  miiot: ' + (iot ? '成功' : '失败'));
  return !!(na && iot);
}

// verify 里复用 loadSpeaker 的结果（避免重复读盘）
let _speaker;
function speakerArg() {
  if (!_speaker) _speaker = loadSpeaker();
  return _speaker;
}

main();
