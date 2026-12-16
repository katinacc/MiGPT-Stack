'use strict';
/**
 * 方案二 Demo：.mi.json 会话缓存的生成 / 复用验证
 *
 * 背景：mi-service-lite 每次登录用 passToken + serviceToken 走 serviceLogin，
 * 若缓存有效则 pass.code=0，直接跳过触发风控的密码登录。
 * .mi.json 保存在「进程当前工作目录」，服务端用的是 ~/.migptgui/default/。
 *
 * 用法：
 *   node demo-session.cjs              # 尝试登录生成 .mi.json，成功后验证复用
 *   node demo-session.cjs --verify     # 仅验证现有 .mi.json 能否复用
 *   node demo-session.cjs --import X   # 从 X 导入 .mi.json 到目标目录后验证
 *
 * 安全：脚本不会打印密码、Token 或完整验证链接。
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const BASE_DIR = path.join(os.homedir(), '.migptgui', 'default');
const CONFIG_PATH = path.join(BASE_DIR, 'migptgui.json');
const SESSION_PATH = path.join(BASE_DIR, '.mi.json');
const LIB_PATH = path.join(__dirname, 'migpt-cli', 'node_modules', 'mi-service-lite');

// 脱敏 console：终端隐藏链接，但把最新链接捕获下来写入文件供用户操作
const capturedLinks = [];
function mask(s) {
  return String(s).replace(/https?:\/\/[^\s"'<>）)]+/g, (u) => {
    if (/account\.xiaomi\.com/.test(u)) {
      capturedLinks.push(u);
      return '[小米验证链接已隐藏]';
    }
    return u;
  });
}
function saveLatestLink() {
  if (!capturedLinks.length) return;
  // 去掉库打印时可能粘连的 JSON 尾巴，截到 _locale=zh_CN 结束
  const raw = capturedLinks[capturedLinks.length - 1];
  const m = raw.match(/https:\/\/account\.xiaomi\.com\/fe\/service\/identity\/authStart\?[^"'<>\s]+?&_locale=zh_CN/);
  const link = m ? m[0] : raw;
  const out =
    '小米账号安全验证链接（Demo 本次运行生成，请尽快在同网络浏览器打开完成验证）\n' +
    '='.repeat(60) + '\n\n' + link + '\n\n' + '='.repeat(60) + '\n' +
    '说明：\n' +
    '1. 该链接含登录凭据且有时效性，验证完成后建议删除本文件。\n' +
    '2. 验证须与运行 MiGPT 的电脑使用同一网络（含代理/VPN 设置一致）。\n' +
    '3. 验证成功后约需等待 1 小时账号信息同步；之后重新运行本 Demo 生成 .mi.json。\n';
  try {
    fs.writeFileSync(path.join(__dirname, '小米验证链接.txt'), out, 'utf8');
    console.log('[i] 已把本次最新验证链接写入 小米验证链接.txt（终端不展示）');
  } catch (e) {
    console.error('[!] 写入链接文件失败：' + e.message);
  }
}
for (const level of ['log', 'error', 'warn']) {
  const orig = console[level].bind(console);
  console[level] = (...args) =>
    orig(...args.map((a) => (typeof a === 'string' ? mask(a) : a)));
}

function maskUserId(id) {
  const s = String(id || '');
  return s.length > 6 ? s.slice(0, 3) + '****' + s.slice(-3) : '****';
}

function loadSpeaker() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error('[×] 找不到已保存配置：' + CONFIG_PATH);
    return null;
  }
  let d;
  try {
    d = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch (e) {
    console.error('[×] 配置解析失败：' + e.message);
    return null;
  }
  const sp = d && d.config && d.config.speaker;
  if (!sp || !sp.userId || !sp.password) {
    console.error('[×] 配置里缺少 speaker.userId / password');
    return null;
  }
  console.log('[i] 账号 userId: ' + maskUserId(sp.userId) + '，did: ' + (sp.did || '(空)'));
  return { userId: sp.userId, password: sp.password, did: sp.did };
}

function summarizeSession(title) {
  console.log('\n--- ' + title + ' ---');
  if (!fs.existsSync(SESSION_PATH)) {
    console.log('  .mi.json: 不存在');
    return null;
  }
  let store;
  try {
    store = JSON.parse(fs.readFileSync(SESSION_PATH, 'utf8'));
  } catch (e) {
    console.log('  .mi.json: 解析失败（' + e.message + '）');
    return null;
  }
  const keys = Object.keys(store);
  if (!keys.length) {
    console.log('  .mi.json: 空对象');
    return store;
  }
  for (const k of keys) {
    const a = store[k] || {};
    const pass = a.pass || {};
    console.log(
      `  [${k}] serviceToken:${a.serviceToken ? '有' : '无'} ` +
        `ssecurity:${pass.ssecurity ? '有' : '无'} ` +
        `passToken:${pass.passToken ? '有' : '无'} ` +
        `did:${a.did || '无'}`,
    );
  }
  return store;
}

async function generateSession(speaker) {
  console.log('\n[生成] 调用 mi-service-lite 登录，成功即落盘 .mi.json');
  let lib;
  try {
    lib = require(LIB_PATH);
  } catch (e) {
    console.error('[×] 加载 mi-service-lite 失败：' + e.message);
    return false;
  }
  const base = {
    userId: speaker.userId,
    password: speaker.password,
    did: speaker.did,
    enableTrace: false,
    timeout: 20000,
  };

  console.log('  1/2 登录 mina 服务 ...');
  let na;
  try {
    na = await lib.getMiNA(base);
  } catch (e) {
    console.error('  mina 异常：' + e.message);
  }
  console.log('  mina 结果：' + (na ? '成功' : '失败'));
  if (!na) {
    saveLatestLink();
    console.log('  [提示] 失败通常是异地登录风控；最新验证链接已写入文件，请在同网络浏览器完成验证。');
    return false;
  }

  console.log('  2/2 登录 miiot 服务 ...');
  let iot;
  try {
    iot = await lib.getMiIOT(base);
  } catch (e) {
    console.error('  miiot 异常：' + e.message);
  }
  console.log('  miiot 结果：' + (iot ? '成功' : '失败'));
  return !!na && !!iot;
}

async function verifySession(speaker) {
  console.log('\n[验证] 仅凭 .mi.json 缓存会话登录（relogin=true，不触发密码登录）');
  let lib;
  try {
    lib = require(LIB_PATH);
  } catch (e) {
    console.error('[×] 加载 mi-service-lite 失败：' + e.message);
    return false;
  }
  try {
    const na = await lib.getMiNA({
      userId: speaker.userId,
      password: speaker.password,
      did: speaker.did,
      relogin: true, // overrides={}，完全复用 store.mina 的 pass/serviceToken
      enableTrace: false,
      timeout: 20000,
    });
    console.log('  复用结果：' + (na ? '成功（已绕过密码登录）' : '失败（缓存无效或已过期）'));
    return !!na;
  } catch (e) {
    console.error('  复用异常：' + e.message);
    return false;
  }
}

function importSession(from) {
  const src = path.resolve(from);
  if (!fs.existsSync(src)) {
    console.error('[×] 源文件不存在：' + src);
    return false;
  }
  try {
    const data = JSON.parse(fs.readFileSync(src, 'utf8'));
    fs.writeFileSync(SESSION_PATH, JSON.stringify(data), 'utf8');
    console.log('[√] 已导入 .mi.json 到：' + SESSION_PATH);
    return true;
  } catch (e) {
    console.error('[×] 导入失败：' + e.message);
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  console.log('===== 方案二 Demo：.mi.json 会话缓存 =====');
  console.log('目标目录：' + BASE_DIR);

  if (!fs.existsSync(BASE_DIR)) {
    console.error('[×] 目标目录不存在：' + BASE_DIR);
    process.exit(1);
  }
  // 关键：库用相对路径 .mi.json，必须切到与服务端子进程相同的 cwd
  process.chdir(BASE_DIR);
  console.log('当前工作目录：' + process.cwd());

  const speaker = loadSpeaker();
  if (!speaker) process.exit(1);

  summarizeSession('开始前');

  if (args[0] === '--import') {
    if (!args[1] || !importSession(args[1])) process.exit(1);
    summarizeSession('导入后');
    const ok = await verifySession(speaker);
    console.log('\n[结论] ' + (ok ? '会话复用有效，方案二可行。' : '会话复用未通过。'));
    process.exit(ok ? 0 : 2);
  }

  if (args[0] !== '--verify') {
    const generated = await generateSession(speaker);
    summarizeSession('生成后');
    if (!generated) {
      console.log('\n[结论] 本次未能生成 .mi.json：登录被风控拦截。');
      console.log('       下一步：在同网络浏览器完成验证，或找一台能登录的机器生成后 --import 导入。');
      process.exit(2);
    }
  }

  const ok = await verifySession(speaker);
  console.log('\n[结论] ' + (ok ? '会话复用有效，方案二可行（后续启动不再走密码登录）。' : '会话复用未通过。'));
  process.exit(ok ? 0 : 2);
}

main().catch((e) => {
  console.error('[×] 未捕获错误：' + (e && e.stack ? e.stack : e));
  process.exit(1);
});
