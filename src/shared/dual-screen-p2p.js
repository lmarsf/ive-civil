/**
 * IVE Civil Portal — Phase 31: Real-Time Dual-Screen WebRTC P2P Pairing (iPad 試卷 + iPhone 全螢幕計數機)
 * - Original MIT libraries pinned strictly in package.json (no runtime CDN, lazy code-split):
 *     - peers/peerjs @ 1.5.5 (WebRTC DataChannel signaling wrapper)
 *     - kazuhikoarase/qrcode-generator @ 1.4.4 (offline local SVG QR renderer)
 * - Zero inline on*= handlers, zero eval/Function(), strict SHA-256 CSP compatible.
 * - Supports con4334.html, con4342.html, con4388.html (con4318.html untouched).
 */
(function initIveDualScreenP2P() {
  if (typeof document === 'undefined' || window.__iveDualP2pInit) return;
  window.__iveDualP2pInit = true;

  const PEER_PREFIX = 'ivecivil-';
  const CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // omit ambiguous 0/O/1/I
  const STYLE_ID = 'iveDualP2pStyle';

  function genCode(len = 6) {
    const arr = new Uint8Array(len);
    if (window.crypto && crypto.getRandomValues) {
      crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(arr, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
  }

  function detectSubject() {
    const p = (window.location.pathname || '').toLowerCase();
    if (p.includes('con4318') || document.title.includes('CON4318')) return 'con4318';
    if (p.includes('con4334') || document.getElementById('btnPractice')) return 'con4334';
    if (p.includes('con4342') || document.title.includes('CON4342')) return 'con4342';
    if (p.includes('con4388') || document.title.includes('CON4388')) return 'con4388';
    return 'portal';
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .ive-p2p-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        border-radius: 999px;
        border: 1px solid rgba(52, 211, 153, 0.5);
        background: rgba(6, 78, 59, 0.85);
        color: #d1fae5;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        touch-action: manipulation;
      }
      .ive-p2p-btn:hover { background: rgba(4, 120, 87, 0.95); }
      .ive-p2p-btn.connected {
        background: #059669;
        border-color: #6ee7b7;
        color: #ffffff;
      }

      /* Pairing Dialog */
      #iveP2pDialog {
        padding: 0;
        border: 1.5px solid #334155;
        border-radius: 16px;
        background: #0f172a;
        color: #f8fafc;
        max-width: min(400px, calc(100vw - 24px));
        width: 100%;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
        font-family: 'Noto Sans TC', system-ui, -apple-system, sans-serif;
      }
      #iveP2pDialog::backdrop {
        background: rgba(2, 6, 23, 0.72);
        backdrop-filter: blur(4px);
      }
      .ive-p2p-card { padding: 18px 20px; }
      .ive-p2p-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 12px;
      }
      .ive-p2p-title { font-size: 16px; font-weight: 900; color: #f8fafc; }
      .ive-p2p-close {
        border: 1px solid #475569;
        background: #1e293b;
        color: #cbd5e1;
        border-radius: 8px;
        padding: 4px 10px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .ive-p2p-qrbox {
        display: flex;
        align-items: center;
        justify-content: center;
        background: #ffffff;
        border-radius: 12px;
        padding: 12px;
        margin: 0 auto 12px;
        width: 210px;
        height: 210px;
      }
      .ive-p2p-qrbox svg { width: 100%; height: 100%; display: block; }
      .ive-p2p-code {
        text-align: center;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 26px;
        font-weight: 900;
        letter-spacing: 0.18em;
        color: #38bdf8;
        margin-bottom: 6px;
      }
      .ive-p2p-status {
        text-align: center;
        font-size: 12.5px;
        font-weight: 700;
        color: #fde68a;
        margin-bottom: 12px;
      }
      .ive-p2p-status.ok { color: #6ee7b7; }
      .ive-p2p-status.err { color: #fca5a5; }
      .ive-p2p-desc {
        font-size: 12px;
        line-height: 1.55;
        color: #cbd5e1;
        background: #1e293b;
        border-radius: 9px;
        padding: 9px 11px;
        margin-bottom: 12px;
      }
      .ive-p2p-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .ive-p2p-actbtn {
        flex: 1 1 auto;
        border: 1px solid #38bdf8;
        background: #0284c7;
        color: #ffffff;
        border-radius: 9px;
        padding: 8px 12px;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
      }
      .ive-p2p-actbtn.secondary {
        border-color: #475569;
        background: #1e293b;
        color: #e2e8f0;
      }
      .ive-p2p-join {
        display: flex;
        gap: 6px;
        border-top: 1px solid #334155;
        padding-top: 10px;
        margin-top: 4px;
      }
      .ive-p2p-input {
        flex: 1;
        border: 1px solid #475569;
        border-radius: 8px;
        background: #020617;
        color: #f8fafc;
        padding: 7px 10px;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 13px;
        text-transform: uppercase;
        letter-spacing: 0.1em;
      }

      /* Host Live Result Dock (when phone sends EXE result to iPad) */
      #iveP2pResultDock {
        display: none;
        position: fixed;
        left: 50%;
        bottom: max(16px, env(safe-area-inset-bottom));
        transform: translateX(-50%);
        z-index: 9994;
        align-items: center;
        gap: 8px;
        padding: 9px 14px;
        border-radius: 999px;
        border: 1.5px solid #34d399;
        background: rgba(15, 23, 42, 0.96);
        color: #f8fafc;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
        font-size: 13px;
        font-weight: 700;
        max-width: calc(100vw - 24px);
      }
      #iveP2pResultDock.show { display: inline-flex; }
      .ive-p2p-rval {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        color: #6ee7b7;
        font-size: 15px;
        font-weight: 900;
      }
      .ive-p2p-fillbtn {
        border: none;
        background: #059669;
        color: #ffffff;
        border-radius: 999px;
        padding: 5px 11px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
      }

      /* Controller Slim Strip inside Calculator */
      #iveP2pCtrlStrip {
        display: none;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        background: rgba(6, 78, 59, 0.9);
        border: 1px solid rgba(52, 211, 153, 0.65);
        color: #ecfdf5;
        border-radius: 8px;
        padding: 5px 9px;
        font-size: 11.5px;
        font-weight: 700;
        margin: 2px 0 4px;
      }
      #iveP2pCtrlStrip.show { display: flex; }
      .ive-p2p-sendbtn {
        border: 1px solid #a7f3d0;
        background: #047857;
        color: #ffffff;
        border-radius: 6px;
        padding: 3px 9px;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
      }

      @media print {
        #iveP2pResultDock, #iveP2pDialog, #iveP2pCtrlStrip { display: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function readLcdResult() {
    const el =
      document.getElementById('lcdBottom') ||
      document.querySelector('.lcd-result') ||
      document.querySelector('.lcd-main') ||
      document.querySelector('.lcd');
    if (!el) return '';
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    const nums = txt.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi);
    return nums && nums.length > 0 ? nums[nums.length - 1] : txt.slice(0, 24);
  }

  function getActiveTopicId(subject) {
    if (subject === 'con4334') {
      const tab = document.querySelector('#qTabs .q-tab.active');
      return (tab && tab.getAttribute('data-q')) || 'aq1';
    }
    const btns = Array.from(document.querySelectorAll('#topicButtons button[data-topic]'));
    const active = btns.find(
      (b) =>
        b.className.includes('bg-emerald-600') ||
        b.className.includes('bg-sky-600') ||
        b.className.includes('bg-indigo-600') ||
        b.className.includes('ring-2')
    );
    return (active && active.getAttribute('data-topic')) || '1';
  }

  function switchTopicId(subject, topicId) {
    if (!topicId) return;
    if (subject === 'con4334') {
      const btn = document.querySelector(`#qTabs .q-tab[data-q="${topicId}"]`);
      if (btn && !btn.classList.contains('active')) btn.click();
    } else {
      const btn = document.querySelector(`#topicButtons button[data-topic="${topicId}"]`);
      if (btn) btn.click();
    }
  }

  async function renderQrSvg(container, text) {
    try {
      const mod = await import('qrcode-generator');
      const qrcodeFn = mod.default || mod;
      const qr = qrcodeFn(0, 'M');
      qr.addData(text);
      qr.make();
      container.innerHTML = qr.createSvgTag({ scalable: true, margin: 1 });
    } catch (_e) {
      container.textContent = text;
    }
  }

  function mount() {
    const subject = detectSubject();
    if (subject === 'portal') return;
    injectStyles();

    let peer = null;
    let conn = null;
    let role = null; // 'host' | 'controller'
    let roomCode = '';
    let lastFocusedInput = null;
    let lastReceivedValue = '';

    document.addEventListener('focusin', (e) => {
      const el = e.target;
      if (
        el &&
        el.tagName === 'INPUT' &&
        !el.closest('#iveP2pDialog') &&
        !el.closest('#ivePaperSheetHeader')
      ) {
        lastFocusedInput = el;
      }
    });

    // 1. Mount header "🔗 雙屏聯機" button
    const p2pBtn = document.createElement('button');
    p2pBtn.id = 'btnDualScreenP2p';
    p2pBtn.type = 'button';
    p2pBtn.className = 'ive-p2p-btn';
    p2pBtn.textContent = '🔗 雙屏聯機';
    p2pBtn.title = 'iPad 睇試卷 ＋ iPhone 當全螢幕計數機（WebRTC P2P 點對點即時同步）';

    const paperModeBtn = document.getElementById('btnModePaper');
    const examBtn = document.getElementById('btnExam') || document.getElementById('btnModePractice');
    if (paperModeBtn && paperModeBtn.parentElement) {
      paperModeBtn.insertAdjacentElement('afterend', p2pBtn);
    } else if (examBtn && examBtn.parentElement) {
      examBtn.insertAdjacentElement('afterend', p2pBtn);
    } else {
      document.body.appendChild(p2pBtn);
    }

    // 2. Native <dialog> Pairing Modal
    const dialog = document.createElement('dialog');
    dialog.id = 'iveP2pDialog';
    const card = document.createElement('div');
    card.className = 'ive-p2p-card';
    card.innerHTML = `
      <div class="ive-p2p-head">
        <div class="ive-p2p-title">📱↔️📋 雙屏即時聯機（WebRTC P2P）</div>
        <button type="button" class="ive-p2p-close" data-p2p-act="close">關閉</button>
      </div>
      <div class="ive-p2p-qrbox" id="iveP2pQrBox">載入 QR Code…</div>
      <div class="ive-p2p-code" id="iveP2pCodeText">------</div>
      <div class="ive-p2p-status" id="iveP2pStatus">準備建立點對點連線…</div>
      <div class="ive-p2p-desc">
        用 <strong>iPhone 相機掃描 QR Code</strong>，即會自動開啟全螢幕 Casio 計數機。手機每按一次 <strong>EXE</strong>，答案即時飛到本頁，點一下即可填入作答格！數據點對點直傳，唔會存入第三方伺服器。
      </div>
      <div class="ive-p2p-actions">
        <button type="button" class="ive-p2p-actbtn" data-p2p-act="copy-url">📋 複製聯機網址</button>
        <button type="button" class="ive-p2p-actbtn secondary" data-p2p-act="disconnect">斷開連線</button>
      </div>
      <div class="ive-p2p-join">
        <input type="text" id="iveP2pJoinInput" class="ive-p2p-input" maxlength="8" placeholder="輸入 6 位配對碼">
        <button type="button" class="ive-p2p-actbtn" data-p2p-act="join-code">當手機連線</button>
      </div>
    `;
    dialog.appendChild(card);
    document.body.appendChild(dialog);

    // 3. Host Live Result Dock
    const resultDock = document.createElement('div');
    resultDock.id = 'iveP2pResultDock';
    resultDock.innerHTML = `
      <span>📱 手機結果：</span>
      <span class="ive-p2p-rval" id="iveP2pRVal">—</span>
      <button type="button" class="ive-p2p-fillbtn" data-p2p-act="fill-last">填入目前空格</button>
      <button type="button" class="ive-p2p-close" data-p2p-act="hide-dock">✕</button>
    `;
    document.body.appendChild(resultDock);

    // 4. Controller Status Strip inside .calc-shell
    const ctrlStrip = document.createElement('div');
    ctrlStrip.id = 'iveP2pCtrlStrip';
    ctrlStrip.innerHTML = `
      <span id="iveP2pCtrlText">🟢 已聯機主屏｜按 EXE 自動回傳</span>
      <button type="button" class="ive-p2p-sendbtn" data-p2p-act="send-now">📤 傳送到主屏</button>
    `;
    const shell = document.querySelector('.calc-shell');
    if (shell) {
      const lcd = shell.querySelector('.lcd-frame') || shell.firstChild;
      if (lcd && lcd.nextSibling) {
        shell.insertBefore(ctrlStrip, lcd.nextSibling);
      } else {
        shell.appendChild(ctrlStrip);
      }
    }

    const statusEl = dialog.querySelector('#iveP2pStatus');
    const codeEl = dialog.querySelector('#iveP2pCodeText');
    const qrBox = dialog.querySelector('#iveP2pQrBox');
    const rValEl = resultDock.querySelector('#iveP2pRVal');
    const ctrlTextEl = ctrlStrip.querySelector('#iveP2pCtrlText');

    function setStatus(text, kind = '') {
      statusEl.textContent = text;
      statusEl.className = 'ive-p2p-status' + (kind ? ` ${kind}` : '');
    }

    function sendMsg(payload) {
      if (conn && conn.open) {
        try {
          conn.send(payload);
        } catch (_e) {}
      }
    }

    function handleIncoming(msg) {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'result' && role === 'host') {
        lastReceivedValue = String(msg.value || '').trim();
        if (lastReceivedValue) {
          rValEl.textContent = lastReceivedValue;
          resultDock.classList.add('show');
        }
      } else if (msg.type === 'topic' && role === 'controller') {
        switchTopicId(subject, msg.topicId);
      } else if (msg.type === 'timer' && role === 'controller') {
        ctrlTextEl.textContent = `🟢 已聯機｜試卷計時 ${msg.clock || ''}`;
      }
    }

    function wireConn(c) {
      conn = c;
      conn.on('open', () => {
        p2pBtn.classList.add('connected');
        p2pBtn.textContent = '🟢 已聯機';
        setStatus('✅ 雙屏已成功建立 WebRTC 點對點連線！', 'ok');
        if (role === 'controller') {
          ctrlStrip.classList.add('show');
          ctrlTextEl.textContent = `🟢 已聯機主屏（${roomCode}）`;
        } else if (role === 'host') {
          sendMsg({ type: 'topic', topicId: getActiveTopicId(subject) });
        }
      });
      conn.on('data', handleIncoming);
      conn.on('close', () => {
        p2pBtn.classList.remove('connected');
        p2pBtn.textContent = '🔗 雙屏聯機';
        ctrlStrip.classList.remove('show');
        setStatus('連線已斷開，可重新掃碼配對。', 'err');
      });
      conn.on('error', () => {
        setStatus('連線發生錯誤，請檢查網絡後重試。', 'err');
      });
    }

    function teardown() {
      try { if (conn) conn.close(); } catch (_e) {}
      try { if (peer) peer.destroy(); } catch (_e) {}
      conn = null;
      peer = null;
      role = null;
      p2pBtn.classList.remove('connected');
      p2pBtn.textContent = '🔗 雙屏聯機';
      ctrlStrip.classList.remove('show');
      resultDock.classList.remove('show');
    }

    function getPairUrl(code) {
      const u = new URL(window.location.href);
      u.searchParams.set('pair', code);
      u.searchParams.set('calc', 'fs');
      u.searchParams.delete('mode');
      return u.toString();
    }

    async function startHost() {
      teardown();
      role = 'host';
      roomCode = genCode(6);
      codeEl.textContent = roomCode;
      const url = getPairUrl(roomCode);
      setStatus('正在建立加密信令握手…');
      await renderQrSvg(qrBox, url);

      try {
        const { Peer } = await import('peerjs');
        peer = new Peer(PEER_PREFIX + roomCode, { debug: 0 });
        peer.on('open', () => {
          setStatus('⏳ 等待 iPhone 掃碼連線中…');
        });
        peer.on('connection', (incoming) => {
          wireConn(incoming);
        });
        peer.on('error', (err) => {
          setStatus(`信令連線失敗：${err && err.type ? err.type : '請重試'}`, 'err');
        });
      } catch (_e) {
        setStatus('無法載入 WebRTC 模組（請確認網絡連線或重新整理）。', 'err');
      }
    }

    async function startController(targetCode) {
      const clean = String(targetCode || '').trim().toUpperCase();
      if (!clean) return;
      teardown();
      role = 'controller';
      roomCode = clean;
      ctrlStrip.classList.add('show');
      ctrlTextEl.textContent = `⏳ 正在連線主屏 ${clean}…`;

      try {
        const { Peer } = await import('peerjs');
        peer = new Peer({ debug: 0 });
        peer.on('open', () => {
          const out = peer.connect(PEER_PREFIX + clean, { reliable: true });
          wireConn(out);
        });
        peer.on('error', () => {
          ctrlTextEl.textContent = '⚠️ 連線主屏失敗，請重新掃碼';
        });
      } catch (_e) {
        ctrlTextEl.textContent = '⚠️ 無法載入 WebRTC 模組';
      }
    }

    // Button opens pairing dialog (and starts host if idle)
    p2pBtn.addEventListener('click', () => {
      p2pBtn.blur();
      if (!dialog.open) dialog.showModal();
      if (!peer) startHost();
    });

    dialog.addEventListener('click', async (e) => {
      const actBtn = e.target.closest('[data-p2p-act]');
      if (!actBtn) return;
      const act = actBtn.getAttribute('data-p2p-act');
      if (act === 'close') {
        dialog.close();
      } else if (act === 'copy-url' && roomCode) {
        const url = getPairUrl(roomCode);
        try {
          await navigator.clipboard.writeText(url);
          setStatus('📋 已複製聯機網址！貼去 iPhone 即可連線。', 'ok');
        } catch (_e) {
          setStatus('請手動掃描上方 QR Code 或輸入配對碼。');
        }
      } else if (act === 'disconnect') {
        teardown();
        codeEl.textContent = '------';
        setStatus('已斷開連線。');
      } else if (act === 'join-code') {
        const inp = dialog.querySelector('#iveP2pJoinInput');
        if (inp && inp.value.trim()) {
          dialog.close();
          await startController(inp.value);
          if (typeof window.__iveToggleCalcFullscreen === 'function') {
            window.__iveToggleCalcFullscreen();
          }
        }
      }
    });

    // Result dock fill action
    resultDock.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-p2p-act]');
      if (!actBtn) return;
      const act = actBtn.getAttribute('data-p2p-act');
      if (act === 'hide-dock') {
        resultDock.classList.remove('show');
      } else if (act === 'fill-last' && lastReceivedValue) {
        const target =
          lastFocusedInput ||
          document.querySelector('#paperContainer input.ans-input, #mainGrid input[type="text"], #mainGrid input[type="number"], #mainWorkspace input[type="text"], #mainWorkspace input[type="number"]');
        if (target) {
          target.value = lastReceivedValue;
          target.dispatchEvent(new Event('input', { bubbles: true }));
          target.dispatchEvent(new Event('change', { bubbles: true }));
          target.focus();
        }
      }
    });

    // Controller manual send + auto-send on EXE
    ctrlStrip.addEventListener('click', (e) => {
      if (e.target.closest('[data-p2p-act="send-now"]')) {
        const val = readLcdResult();
        if (val) sendMsg({ type: 'result', value: val });
      }
    });

    if (shell) {
      shell.addEventListener('click', (e) => {
        if (role !== 'controller') return;
        const exe = e.target.closest('.key-exe, [data-act="exe"], [data-calc-act="exe"]');
        if (exe) {
          setTimeout(() => {
            const val = readLcdResult();
            if (val) sendMsg({ type: 'result', value: val });
          }, 80);
        }
      });
    }

    // Host broadcasts topic switches to paired phone
    [document.getElementById('qTabs'), document.getElementById('topicButtons')].forEach((el) => {
      if (!el) return;
      el.addEventListener('click', () => {
        if (role === 'host') {
          setTimeout(() => sendMsg({ type: 'topic', topicId: getActiveTopicId(subject) }), 60);
        }
      });
    });

    // Auto-connect if URL carries ?pair=XXXXXX
    try {
      const sp = new URLSearchParams(window.location.search);
      const pairParam = sp.get('pair');
      if (pairParam && pairParam.trim().length >= 4) {
        setTimeout(() => startController(pairParam), 120);
      }
    } catch (_e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
