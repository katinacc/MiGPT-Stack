import path from 'node:path';
import express from 'express';
import open from 'open';
import os from 'node:os';
import { appendSystemLog, clearLogs, getLogs, getStatus, run, stop, } from '@migptgui/controller';
import fse from 'fs-extra';
import fs from 'node:fs/promises';
import { createTTS, kTTSSpeakers, kTTSProviders } from 'mi-gpt-tts';
import { getMiIOT, getMiNA } from 'mi-service-lite';
import { Readable } from 'node:stream';
import baseAuth from 'express-basic-auth';
import { nanoid } from 'nanoid';
import _trimEnd from 'lodash/trimEnd.js';
import createDebug from 'debug';
const dDefault = createDebug('@migptgui/server:default');
// dDefault.enabled = true
const dRoute = createDebug('@migptgui/server:route');
// dRoute.enabled = true
const dAudio = createDebug('@migptgui/server:audio');
// dAudio.enabled = true
export function runServer(options) {
    const port = options?.port || 36592;
    const defaultBotCwd = path.join(os.homedir(), '.migptgui/default/');
    /**
     * mi-gpt-tts 依据“音色名”反查所属引擎（volcano / edge / openai）。
     * 硅基流动、七牛云等 OpenAI 兼容服务使用自定义音色名（如
     * `FunAudioLLM/CosyVoice2-0.5B:alex`），不在内置列表里，会被误判并
     * 回退到火山引擎。这里在调用前把自定义音色注册到 OpenAI provider，
     * 确保走 /audio/speech 兼容引擎。
     */
    function registerOpenAICompatSpeaker(ttsConfig) {
        const speaker = ttsConfig?.defaultSpeaker;
        if (!speaker || !ttsConfig?.openai)
            return;
        if (kTTSProviders.some((provider) => provider.speakers.some((s) => s.speaker === speaker || s.name === speaker))) {
            return;
        }
        const openaiProvider = kTTSProviders.find((p) => p.name === 'OpenAI TTS');
        if (!openaiProvider)
            return;
        const entry = { name: speaker, speaker, gender: '' };
        openaiProvider.speakers.push(entry);
        kTTSSpeakers.push(entry);
        dAudio('已注册 OpenAI 兼容音色：%s', speaker);
    }
    let guiConfigRunning;
    const isAuth = !!options?.users;
    const ttsSecret = nanoid();
    const ttsSecretPath = '/' + ttsSecret;
    const ttsPath = ttsSecretPath + '/tts/tts.mp3';
    const ttsSpeakersPath = ttsSecretPath + '/tts/speakers';
    async function saveConfig(config) {
        await fse.ensureDir(defaultBotCwd);
        return fs.writeFile(path.join(os.homedir(), '.migptgui/default/migptgui.json'), JSON.stringify(config));
    }
    const app = express();
    // 用于测试用户填写的对外地址是否正确
    app.post('/ping', (req, res) => {
        dRoute('进入 POST /ping');
        res.status(204).send();
    });
    // mi-gpt 会通过这个接口获取可用的音色列表，用于通过【切换音色关键词】来切换音色
    app.get(ttsSpeakersPath, (req, res) => {
        dRoute('进入 GET /tts/speakers，`req.query`：%O', req.query);
        res.json(kTTSSpeakers);
    });
    // 小爱音箱会通过这个接口获取语音合成的音频，所以不能给它加 basicAuth
    app.get(ttsPath, (req, res) => {
        dRoute('进入 GET /tts/tts.mp3，`req.url`：%s', req.url);
        // req.url 会是这么个格式：`/tts/tts.mp3?speaker=zh-CN-liaoning-XiaobeiNeural+text=要朗读的文本`
        // 其中要注意的是：
        // - speaker 与 text 参数中间用的是加号 + 来连接，而不是 &，所以需要先修正一下
        // - speaker 参数一般是空的，但是，如果用户通过【切换音色关键词】换过音色，那么这个参数就会有值，例如 zh-CN-liaoning-XiaobeiNeural
        // 没有启动 MiGPT，或者没有配置过 tts
        if (!guiConfigRunning || !guiConfigRunning.tts) {
            dDefault('没有启动 MiGPT，或者没有配置过 tts，所以返回 500');
            res.status(500).send('Internal Server Error');
            return;
        }
        registerOpenAICompatSpeaker(guiConfigRunning.tts);
        const tts = createTTS(guiConfigRunning.tts);
        const nUrl = req.url.replace('+text=', '&text='); // 修正请求 URL
        const url = new URL('http://localhost' + nUrl);
        const audioStream = new Readable({ read() { } });
        const options = {
            // 指定 speaker 的原因见 `/api/test/audio` 接口的注释
            speaker: url.searchParams.get('speaker') || guiConfigRunning.tts.defaultSpeaker,
            text: decodeURIComponent(url.searchParams.get('text') || ''),
            stream: audioStream,
        };
        dAudio('准备合成语音。参数：%O', options);
        tts(options)
            // 错误处理的代码是复制的 `/api/test/audio` 接口里的
            .then((buffer) => {
            if (!buffer) {
                // 没有填写配置的时候，会走到这里面来
                audioStream.destroy(new Error('没有把配置填写完整'));
            }
        });
        let headersSent = false;
        audioStream.on('data', (chunk) => {
            if ((chunk.length === 3 && chunk.toString('utf8') === '404') ||
                (chunk.length === 5 && chunk.toString('utf8') === 'error')) {
                audioStream.destroy(new Error('配置填写有误'));
                return;
            }
            // 到了这里才可以确保这次是正常响应了
            if (!headersSent) {
                res.writeHead(200, {
                    'Transfer-Encoding': 'chunked',
                    'Content-Type': 'audio/mp3',
                });
                headersSent = true;
            }
            // 流式响应数据
            res.write(chunk);
        });
        audioStream.on('end', () => {
            res.end();
        });
        audioStream.once('error', (error) => {
            if (!headersSent) {
                res.status(400).send(error.message || 'Internal Server Error');
            }
            else {
                res.end();
            }
        });
    });
    app.use(express.json());
    if (options?.users) {
        app.use(baseAuth({ users: options.users, challenge: true }));
    }
    if (options?.staticPath) {
        app.use(express.static(options.staticPath));
    }
    app.get('/api/status', async (req, res) => {
        const s = getStatus();
        dRoute('进入 GET /api/status，响应：%O', s);
        res.json(s);
    });
    // 增量获取运行日志：客户端带 since（上次返回的 cursor）轮询即可。
    app.get('/api/logs', (req, res) => {
        const since = Number(req.query.since) || 0;
        res.json(getLogs(since));
    });
    // 清空运行日志缓冲。
    app.post('/api/logs/clear', (req, res) => {
        clearLogs();
        res.json({ success: true });
    });
    // 测试对外地址是否能连通
    app.post('/api/test', async (req, res) => {
        const testBaseUrl = req.body.url;
        const ping = _trimEnd(testBaseUrl, '/') + '/ping';
        dRoute('进入 POST /api/test，url 参数为：%s；拼接后的 ping 接口地址为：%s', testBaseUrl, ping);
        try {
            const fetchRes = await fetch(ping, {
                method: 'POST',
                signal: AbortSignal.timeout(500),
            });
            if (fetchRes.ok) {
                res.json({
                    success: true,
                });
            }
            else {
                res.json({
                    success: false,
                });
            }
        }
        catch (e) {
            res.json({
                success: false,
            });
        }
    });
    // 测试 AI 服务连接（兼容 OpenAI 协议的接口，含七牛云）
    app.post('/api/test/ai', async (req, res) => {
        const env = req.body?.env;
        const baseURL = env?.OPENAI_BASE_URL?.trim().replace(/\/+$/, '');
        const apiKey = env?.OPENAI_API_KEY?.trim();
        const model = env?.OPENAI_MODEL?.trim();
        if (!baseURL || !apiKey || !model) {
            res.json({
                success: false,
                message: '请先填写完整的接口地址、密钥和模型。',
            });
            return;
        }
        const url = baseURL + '/chat/completions';
        const startedAt = Date.now();
        try {
            const fetchRes = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model,
                    messages: [{ role: 'user', content: '请只回复“连接成功”四个字。' }],
                    max_tokens: 32,
                    stream: false,
                }),
                signal: AbortSignal.timeout(15000),
            });
            const text = await fetchRes.text();
            if (!fetchRes.ok) {
                res.json({
                    success: false,
                    elapsedMs: Date.now() - startedAt,
                    status: fetchRes.status,
                    message: `接口返回 HTTP ${fetchRes.status}：${text.slice(0, 300)}`,
                });
                return;
            }
            let reply = '';
            try {
                const data = JSON.parse(text);
                reply = data?.choices?.[0]?.message?.content ?? '';
            }
            catch {
                reply = text.slice(0, 300);
            }
            res.json({
                success: true,
                elapsedMs: Date.now() - startedAt,
                model,
                reply: String(reply).trim(),
                message: `连接成功，模型「${model}」已正常响应。`,
            });
        }
        catch (e) {
            res.json({
                success: false,
                elapsedMs: Date.now() - startedAt,
                message: `连接失败：${e?.name === 'TimeoutError' ? '请求超时（15 秒）' : e?.message || String(e)}`,
            });
        }
    });
    app.get('/api/test/audio', (req, res) => {
        dRoute('进入 GET /api/test/audio，query 参数：%O', req.query);
        const params = req.query;
        const options = JSON.parse(params.ttsConfig);
        registerOpenAICompatSpeaker(options);
        const testTTS = createTTS(options);
        const audioStream = new Readable({ read() { } });
        options.stream = audioStream;
        const ro = {
            text: '配置成功！',
            stream: audioStream,
            // 关于 defaultSpeaker：
            // mi-gpt-tts 支持三种 tts 服务，但是，这三种服务是耦合在一起的。
            // 举个例子：我同时配置了 edge 和 volcano，如果我不指定 defaultSpeaker，那么 mi-gpt-tts 会默认使用 volcano；
            // 如果我想要使用 edge，那么我需要在配置中指定 defaultSpeaker 为 edge 所支持的 speaker 比如“云希”。
            //
            // 同时，mi-gpt-tts 会将第一次调用的 defaultSpeaker 作为之后所有朗读的 speaker，举个例子，如果我第一次朗读时 defaultSpeaker 为“云希”，
            // 那么之后所有的朗读都会使用 edge，如果我在这之后把 defaultSpeaker 切换为了 volcano 的“灿灿”，它仍然是用 edge 的“云希”朗读的。
            // 为了解决这个问题，需要每次调用都指定下面的 speaker，这个可以强制要求 mi-gpt-tts 使用指定的 speaker。
            speaker: options.defaultSpeaker,
        };
        dAudio('在语音测试接口中，开始合成语音。配置：%O', ro);
        testTTS(ro)
            // 以下错误处理的目的是如果判断到错误就让响应迅速中断，不然的话响应会一直挂起，导致配置界面 / 小爱音箱长时间处于无反应的状态
            .then((buffer) => {
            if (!buffer) {
                // 没有填写配置的时候，会走到这里面来
                audioStream.destroy(new Error('没有把配置填写完整'));
            }
        });
        let headersSent = false;
        audioStream.on('data', (chunk) => {
            // console.log('data 事件数据长度：', chunk.length)
            // 如果填写了配置但是填写的不对，则第一次会推送过来一个 404
            // __但奇怪的是我没有在 mi-gpt-tts 里找到这个 404 的推送，先不管了__
            // 破案了。
            // npm 上发布的是 v2.0.0 的 mi-gpt-tts，当时它推送的确实是 "404"，见
            // https://github.com/idootop/mi-gpt-tts/blob/v2.0.0/src/common/stream.ts#L30
            // github 上现在是 v3.0.0 的，它给改成 "error" 了，见
            // https://github.com/idootop/mi-gpt-tts/blob/v3.0.0/src/common/stream.ts#L30
            if ((chunk.length === 3 && chunk.toString('utf8') === '404') ||
                (chunk.length === 5 && chunk.toString('utf8') === 'error')) {
                audioStream.destroy(new Error('配置填写有误'));
                return;
            }
            // 到了这里才可以确保这次是正常响应了
            if (!headersSent) {
                res.writeHead(200, {
                    'Transfer-Encoding': 'chunked',
                    'Content-Type': 'audio/mp3',
                });
                headersSent = true;
            }
            // 流式响应数据
            res.write(chunk);
        });
        audioStream.on('end', () => {
            res.end();
        });
        audioStream.once('error', (error) => {
            if (!headersSent) {
                res.status(400).send(error.message || 'Internal Server Error');
            }
            else {
                res.end();
            }
        });
    });
    // 在自己运行 tts 服务时需要有一个局域网或公网 IP 地址给小爱音箱来访问下面的 /tts/tts.mp3 接口
    // app.get('/api/myip', (req, res) => {
    //   res.json({ ip: ip.address('public') })
    // })
    // 读取配置
    app.get('/api/default', async (req, res) => {
        dRoute('进入 GET /api/default');
        let migptConfig;
        try {
            const migptConfigStr = await fs.readFile(path.join(defaultBotCwd, 'migptgui.json'), 'utf-8');
            migptConfig = JSON.parse(migptConfigStr);
        }
        catch (e) {
            // console.log('master: 读取默认配置文件失败：', e)
        }
        if (migptConfig) {
            res.json({
                config: migptConfig,
            });
        }
        else {
            res.json({});
        }
    });
    // 保存配置
    app.put('/api/default', async (req, res) => {
        const migptConfig = req.body;
        dRoute('进入 PUT /api/default，body 参数：%O', migptConfig);
        await saveConfig(migptConfig);
        res.json({ success: true });
    });
    // 重置：清空所有配置与会话（配置/会话/bot/续期状态），并停止机器人
    app.delete('/api/default', async (req, res) => {
        dRoute('进入 DELETE /api/default，准备清空的路径：%s', defaultBotCwd);
        try {
            // 先停止机器人，避免它在清空过程中继续持有旧会话/配置运行
            await stop();
            await Promise.all([
                fse.remove(path.join(defaultBotCwd, 'migptgui.json')),
                fse.remove(path.join(defaultBotCwd, '.mi.json')),
                fse.remove(path.join(defaultBotCwd, '.bot.json')),
                fse.remove(path.join(defaultBotCwd, 'renew.json')),
            ]);
            appendSystemLog('[重置] 已清空配置、会话与自动续期状态，机器人已停止');
            res.json({ success: true });
        }
        catch (err) {
            res.json({ success: false, error: err });
        }
    });
    // 启动 MiGPT
    app.post('/api/default/start', async (req, res) => {
        dRoute('进入 POST /api/default/start，body 参数：%O', req.body);
        const migptConfig = req.body;
        // 空请求曾导致先覆盖 migptgui.json 再访问 speaker 而崩溃，
        // 这里先校验结构，避免损坏已保存的配置。
        if (!migptConfig?.config?.speaker || !migptConfig?.env) {
            res.status(400).json({ success: false, error: '缺少有效配置，请先在配置页保存' });
            return;
        }
        await saveConfig(migptConfig);
        // 如果使用了内置的 TTS 服务
        if (migptConfig.config.speaker.tts === 'custom' &&
            migptConfig.gui &&
            migptConfig.gui.ttsProvider !== 'custom' &&
            migptConfig.tts) {
            migptConfig.env.TTS_BASE_URL = `${_trimEnd(migptConfig.gui.publicURL, '/')}${ttsSecretPath}/tts`;
            dAudio('检测到用户启用了内建 TTS 配置，所以修改了 TTS_BASE_URL 为：%s', migptConfig.env.TTS_BASE_URL);
        }
        // console.log('master: 收到 /api/start', migptConfig)
        guiConfigRunning = migptConfig;
        await run(migptConfig, defaultBotCwd);
        res.json({ success: true });
    });
    app.post('/api/default/stop', async (req, res) => {
        dRoute('进入 POST /api/default/stop');
        await stop();
        res.json({ success: true });
    });
    // ===== 会话管理（.mi.json）：passToken 直登，绕过小米异地登录风控 =====
    const sessionFile = path.join(defaultBotCwd, '.mi.json');
    // 固定设备 ID：社区实测随机 deviceId 会导致“验证设备”与“登录设备”不一致而反复触发风控
    const FIXED_DEVICE_ID = 'android_f4c8b2e6-3a71-4d90-9c25-8b17e4a6d0f3';
    function summarizeSession(store) {
        const services = {};
        for (const svc of ['mina', 'miiot']) {
            const a = store?.[svc] || {};
            services[svc] = {
                hasPassToken: !!(a.pass && a.pass.passToken),
                hasServiceToken: !!a.serviceToken,
                deviceId: a.deviceId || '',
                did: a.did || '',
            };
        }
        return {
            exists: !!store && Object.keys(store).length > 0,
            ready: !!(store?.mina?.serviceToken && store?.miiot?.serviceToken),
            services,
        };
    }
    async function readSession() {
        try {
            return JSON.parse(await fs.readFile(sessionFile, 'utf-8'));
        }
        catch {
            return {};
        }
    }
    // 查询会话状态（不返回任何 token 原文）
    app.get('/api/session', async (req, res) => {
        dRoute('进入 GET /api/session');
        res.json(summarizeSession(await readSession()));
    });
    // 导入 passToken：账号信息取自已保存配置，写入 mina+miiot 并保留已有 deviceId/serviceToken
    app.post('/api/session/token', async (req, res) => {
        dRoute('进入 POST /api/session/token');
        try {
            const passToken = String(req.body?.passToken || '').trim();
            if (!passToken || /\s/.test(passToken) || /^https?:\/\//i.test(passToken)) {
                res.status(400).json({ success: false, error: 'passToken 无效，或误填成了验证链接' });
                return;
            }
            // 从已保存配置读取账号信息，用户只需提供 passToken
            let config;
            try {
                config = JSON.parse(await fs.readFile(path.join(defaultBotCwd, 'migptgui.json'), 'utf-8'));
            }
            catch {
                res.status(400).json({ success: false, error: '请先在「配置」页填写并保存小米账号' });
                return;
            }
            const speaker = config?.config?.speaker;
            if (!speaker?.userId || !speaker?.password) {
                res.status(400).json({ success: false, error: '配置中缺少小米账号 userId / password' });
                return;
            }
            const store = await readSession();
            for (const svc of ['mina', 'miiot']) {
                const prev = store[svc] || {};
                store[svc] = {
                    ...prev,
                    deviceId: prev.deviceId || FIXED_DEVICE_ID,
                    userId: speaker.userId,
                    password: speaker.password,
                    did: speaker.did || prev.did,
                    pass: { ...(prev.pass || {}), passToken },
                };
            }
            await fse.ensureDir(defaultBotCwd);
            await fs.writeFile(sessionFile, JSON.stringify(store), 'utf-8');
            res.json({ success: true, session: summarizeSession(store) });
        }
        catch (e) {
            res.status(500).json({ success: false, error: e?.message || String(e) });
        }
    });
    // ===== 会话自动续期 =====
    // 状态独立存于 renew.json，避免与业务配置互相覆盖；只记录时间/结果，不存任何 token
    const renewFile = path.join(defaultBotCwd, 'renew.json');
    const defaultRenewState = {
        enabled: false,
        intervalHours: 6,
        lastRenewAt: null,
        nextRenewAt: null,
        lastResult: null,
        lastError: null,
        runCount: 0,
        failCount: 0,
    };
    async function readRenewState() {
        try {
            const raw = JSON.parse(await fs.readFile(renewFile, 'utf-8'));
            return { ...defaultRenewState, ...raw };
        }
        catch {
            return { ...defaultRenewState };
        }
    }
    async function writeRenewState(state) {
        await fse.ensureDir(defaultBotCwd);
        await fs.writeFile(renewFile, JSON.stringify(state, null, 2), 'utf-8');
    }
    // 手动验证与自动续期都会 chdir + relogin，必须串行，避免工作目录竞争
    let renewChain = Promise.resolve();
    function withRenewLock(fn) {
        const run = renewChain.then(() => fn(), () => fn());
        renewChain = run.then(() => undefined, () => undefined);
        return run;
    }
    // 真正执行一次 relogin，刷新 .mi.json 中的 serviceToken
    async function doRelogin() {
        const originalCwd = process.cwd();
        try {
            // mi-service-lite 用相对路径读取 .mi.json，必须切到机器人工作目录
            process.chdir(defaultBotCwd);
            const cfg = { relogin: true, enableTrace: false, timeout: 20000 };
            const na = await getMiNA(cfg);
            const iot = await getMiIOT(cfg);
            return { success: !!(na && iot) };
        }
        catch (e) {
            return { success: false, error: e?.message || String(e) };
        }
        finally {
            if (process.cwd() !== originalCwd)
                process.chdir(originalCwd);
        }
    }
    // 统一续期入口：检查会话 → 执行 relogin → 更新状态 → 写系统日志
    async function performRenew(trigger) {
        return withRenewLock(async () => {
            const tag = trigger === 'auto' ? '[自动续期]' : '[会话验证]';
            const before = await readSession();
            if (!before?.mina?.pass?.passToken) {
                const error = '未检测到 passToken，请先在会话页导入。';
                appendSystemLog(`${tag} 跳过：${error}`);
                return { success: false, error, session: summarizeSession(before) };
            }
            const result = await doRelogin();
            const state = await readRenewState();
            const now = new Date();
            state.runCount += 1;
            if (result.success) {
                state.lastRenewAt = now.toISOString();
                state.lastResult = 'success';
                state.lastError = null;
                state.failCount = 0;
                state.nextRenewAt = new Date(now.getTime() + state.intervalHours * 3600_000).toISOString();
                appendSystemLog(`${tag} 成功，下次续期 ${state.nextRenewAt}`);
            }
            else {
                state.lastResult = 'failure';
                state.lastError = result.error || '未知错误';
                state.failCount += 1;
                // 失败后 30 分钟重试，避免高频失败刷屏
                state.nextRenewAt = new Date(now.getTime() + 30 * 60_000).toISOString();
                appendSystemLog(`${tag} 失败：${state.lastError}（连续失败 ${state.failCount} 次）`);
                if (state.failCount >= 3) {
                    appendSystemLog(`${tag} 连续失败 3 次，passToken 可能已失效，请重新从浏览器获取并导入。`);
                }
            }
            await writeRenewState(state);
            return {
                success: result.success,
                error: result.error,
                session: summarizeSession(await readSession()),
            };
        });
    }
    // 手动验证会话（复用自动续期同一执行器）
    app.post('/api/session/verify', async (req, res) => {
        dRoute('进入 POST /api/session/verify');
        try {
            res.json(await performRenew('manual'));
        }
        catch (e) {
            res.json({ success: false, error: e?.message || String(e) });
        }
    });
    // 查询自动续期状态
    app.get('/api/session/renew', async (req, res) => {
        dRoute('进入 GET /api/session/renew');
        res.json(await readRenewState());
    });
    // 更新自动续期配置（启用/停用、间隔小时）
    app.post('/api/session/renew', async (req, res) => {
        dRoute('进入 POST /api/session/renew');
        try {
            const state = await readRenewState();
            if (typeof req.body?.enabled === 'boolean')
                state.enabled = req.body.enabled;
            if (typeof req.body?.intervalHours === 'number' && Number.isFinite(req.body.intervalHours)) {
                state.intervalHours = Math.min(720, Math.max(1, Math.floor(req.body.intervalHours)));
            }
            state.nextRenewAt = state.enabled
                ? new Date(Date.now() + state.intervalHours * 3600_000).toISOString()
                : null;
            await writeRenewState(state);
            appendSystemLog(`[自动续期] 配置已更新：${state.enabled ? '启用' : '停用'}，间隔 ${state.intervalHours} 小时`);
            res.json(state);
        }
        catch (e) {
            res.status(500).json({ error: e?.message || String(e) });
        }
    });
    // 立即续期一次
    app.post('/api/session/renew/now', async (req, res) => {
        dRoute('进入 POST /api/session/renew/now');
        try {
            res.json(await performRenew('manual'));
        }
        catch (e) {
            res.json({ success: false, error: e?.message || String(e) });
        }
    });
    // 清除会话（删除 .mi.json）
    app.delete('/api/session', async (req, res) => {
        dRoute('进入 DELETE /api/session');
        try {
            await fse.remove(sessionFile);
            res.json({ success: true });
        }
        catch (e) {
            res.json({ success: false, error: e?.message || String(e) });
        }
    });
    // ===== 完整备份：GUI 配置 + 会话凭据 + 自动续期设置 =====
    // 备份文件含 passToken / serviceToken，等同登录态，导出后请妥善保管。
    const BACKUP_VERSION = 1;
    const configFile = path.join(defaultBotCwd, 'migptgui.json');
    const botFile = path.join(defaultBotCwd, '.bot.json');
    async function readJSONSafe(file) {
        try {
            return JSON.parse(await fs.readFile(file, 'utf-8'));
        }
        catch {
            return undefined;
        }
    }
    // 导出完整备份
    app.get('/api/backup/export', async (req, res) => {
        dRoute('进入 GET /api/backup/export');
        try {
            const [config, session, renew, bot] = await Promise.all([
                readJSONSafe(configFile),
                readJSONSafe(sessionFile),
                readJSONSafe(renewFile),
                readJSONSafe(botFile),
            ]);
            res.json({
                version: BACKUP_VERSION,
                exportedAt: new Date().toISOString(),
                app: 'migptgui',
                sensitive: true,
                config: config ?? null,
                session: session ?? null,
                renew: renew ?? null,
                bot: bot ?? null,
            });
        }
        catch (e) {
            res.status(500).json({ error: e?.message || String(e) });
        }
    });
    // 导入完整备份（覆盖式恢复，写回各文件）
    app.post('/api/backup/import', async (req, res) => {
        dRoute('进入 POST /api/backup/import');
        try {
            const backup = req.body;
            if (!backup || typeof backup !== 'object') {
                res.status(400).json({ success: false, error: '备份内容无效' });
                return;
            }
            // 兼容纯 GUI 配置：没有 version/app/session 字段时视为仅 config
            const isFullBackup = backup.app === 'migptgui' || 'session' in backup || 'renew' in backup;
            const imported = [];
            await fse.ensureDir(defaultBotCwd);
            // 1) GUI 配置
            const cfg = isFullBackup ? backup.config : backup;
            if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) {
                await fs.writeFile(configFile, JSON.stringify(cfg, null, 2), 'utf-8');
                imported.push('config');
            }
            // 2) 会话凭据
            if (isFullBackup && backup.session && typeof backup.session === 'object') {
                const s = backup.session;
                // 校验：至少要有 mina / miiot 之一，或明确为空对象（表示清除会话）
                if ('mina' in s || 'miiot' in s || Object.keys(s).length === 0) {
                    await fs.writeFile(sessionFile, JSON.stringify(s, null, 2), 'utf-8');
                    imported.push('session');
                }
            }
            // 3) 自动续期设置
            if (isFullBackup && backup.renew && typeof backup.renew === 'object') {
                const r = backup.renew;
                const state = {
                    ...defaultRenewState,
                    ...r,
                    enabled: typeof r.enabled === 'boolean' ? r.enabled : false,
                    intervalHours: typeof r.intervalHours === 'number' && Number.isFinite(r.intervalHours)
                        ? Math.min(720, Math.max(1, Math.floor(r.intervalHours)))
                        : defaultRenewState.intervalHours,
                };
                await fs.writeFile(renewFile, JSON.stringify(state, null, 2), 'utf-8');
                imported.push('renew');
            }
            // 4) .bot.json（可选）
            if (isFullBackup && backup.bot && typeof backup.bot === 'object') {
                await fs.writeFile(botFile, JSON.stringify(backup.bot, null, 2), 'utf-8');
                imported.push('bot');
            }
            appendSystemLog(`[备份导入] 已恢复：${imported.join('、') || '无有效内容'}`);
            res.json({
                success: true,
                imported,
                warning: imported.includes('session')
                    ? '会话已恢复。如果机器人正在运行，请点击「停止」再「启动」以使用新会话。'
                    : undefined,
            });
        }
        catch (e) {
            res.status(500).json({ success: false, error: e?.message || String(e) });
        }
    });
    // ===== 自动续期调度器：每分钟检查是否到期 =====
    const RENEW_TICK_MS = 60 * 1000;
    async function renewTick() {
        try {
            const state = await readRenewState();
            if (!state.enabled)
                return;
            // 无会话或缺少 passToken 时不续期
            const session = await readSession();
            if (!session?.mina?.pass?.passToken)
                return;
            const due = !state.nextRenewAt || Date.now() >= new Date(state.nextRenewAt).getTime();
            if (!due)
                return;
            await performRenew('auto');
        }
        catch (e) {
            appendSystemLog(`[自动续期] 调度异常：${e?.message || String(e)}`);
        }
    }
    setInterval(renewTick, RENEW_TICK_MS);
    // 启动后延迟 10 秒做一次检查（避免启动时立即触发登录）
    setTimeout(renewTick, 10_000);
    app.listen(port, () => {
        console.log('端口：', port);
        console.log('登录认证：', isAuth ? '已启用' : '未启用');
        console.log('秘密路径：', '已启用');
        if (options?.open) {
            open(`http://localhost:${port}`);
        }
    });
}
