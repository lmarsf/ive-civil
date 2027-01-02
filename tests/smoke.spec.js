import { test, expect } from '@playwright/test';

const PAGES = [
  { path: '/index.html', name: 'Portal Home', isSubject: false },
  { path: '/con4318.html', name: 'CON4318 Temporary Works', isSubject: true },
  { path: '/con4334.html', name: 'CON4334 Steelwork Design', isSubject: true },
  { path: '/con4342.html', name: 'CON4342 Geotechnical', isSubject: true },
  { path: '/con4388.html', name: 'CON4388 Highway & Transport', isSubject: true },
];

for (const p of PAGES) {
  test(`${p.name} (${p.path}) loads cleanly with zero CSP violations`, async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Capture any runtime Content-Security-Policy violations
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push({
          directive: e.violatedDirective,
          blockedURI: e.blockedURI,
        });
      });
    });

    const res = await page.goto(p.path, { waitUntil: 'domcontentloaded' });
    expect(res?.status()).toBe(200);

    await page.waitForFunction(() => Boolean(window.IveLicense));

    // Verify unified 25-scope license registry
    const scopeCheck = await page.evaluate(() => ({
      count: window.IveLicense.VALID_SCOPES.length,
      has4342P7: window.IveLicense.VALID_SCOPES.includes('4342P7'),
      hasCON4388: window.IveLicense.VALID_SCOPES.includes('CON4388'),
    }));
    expect(scopeCheck.count).toBe(25);
    expect(scopeCheck.has4342P7).toBe(true);
    expect(scopeCheck.hasCON4388).toBe(true);

    if (p.isSubject) {
      await page.waitForFunction(() => typeof window.safeEvalMath === 'function');
      const mathCheck = await page.evaluate(() => {
        const sin30 = window.safeEvalMath('__sin(30)');
        const pow = window.safeEvalMath('2 ** 3 ** 2');
        let blocked = false;
        try {
          window.safeEvalMath('alert(1)');
        } catch {
          blocked = true;
        }
        return { sin30, pow, blocked };
      });
      expect(Math.abs(mathCheck.sin30 - 0.5)).toBeLessThan(1e-9);
      expect(mathCheck.pow).toBe(512);
      expect(mathCheck.blocked).toBe(true);

      await page.waitForFunction(() => Boolean(window.FSRS6 && typeof window.FSRS6.schedule === 'function'));
      const fsrsCheck = await page.evaluate(() => {
        const r = window.FSRS6.schedule(null, 3, Date.now());
        return { reps: r.card.reps, ivl: r.intervalDays };
      });
      expect(fsrsCheck.reps).toBe(1);
      expect(fsrsCheck.ivl).toBeGreaterThanOrEqual(1);

      // Verify upgraded SVG leader-line overlay, sticky pill, and paper integrity on all 4 subject pages
      const overlayCheck = await page.evaluate(() => {
        const paper = window.currentPaper || null;
        let badAnswers = 0;
        let totalMarks = 0;
        if (paper && Array.isArray(paper.fields)) {
          for (const f of paper.fields) {
            if (typeof f.ans === 'number' && !Number.isFinite(f.ans)) badAnswers++;
            if (typeof f.marks === 'number' && f.marks > 0) totalMarks += f.marks;
          }
        }
        return {
          hasSvg: Boolean(document.getElementById('qRefLeaderSvg')),
          hasPill: Boolean(document.getElementById('qRefStickyPill')),
          hasSensorBar: Boolean(document.getElementById('progSensorBar')),
          badAnswers,
        };
      });
      expect(overlayCheck).toEqual({ hasSvg: true, hasPill: true, hasSensorBar: true, badAnswers: 0 });
    }

    if (p.path === '/con4318.html') {
      const c18Check = await page.evaluate(() => {
        window.selectTopic(2);
        window.setAppMode('exam');
        window.fillSubField('sub_pao_ka', 0.333);
        window.fillSubField('sub_pao_q', 10);
        const paoExam = document.querySelector('input[data-ans-input="Pao"]');
        if (!paoExam || paoExam.value !== '') return { ok: false, step: 'exam_lock', val: paoExam?.value };

        window.setAppMode('practice');
        window.fillSubField('sub_pao_ka', 0.333);
        window.fillSubField('sub_pao_q', 10);
        const paoPractice = document.querySelector('input[data-ans-input="Pao"]');
        if (!paoPractice || Math.abs(Number(paoPractice.value) - 3.33) > 0.02) {
          return { ok: false, step: 'practice_autocalc', val: paoPractice?.value };
        }
        window.startProgram(2);
        if (document.querySelectorAll('#progRegLedStrip .reg-led-chip').length !== 7) {
          return { ok: false, step: 'c18_missing_7_leds' };
        }
        if (document.querySelectorAll('.q-ref.q-calc-sensor').length < 1) {
          return { ok: false, step: 'c18_prog2_prompt_not_lit' };
        }
        window.pressAC();
        window.gradePaper();

        // Anti-omission & SVG text overlap check on Question B1 (AY 2024/25 — Topic 3 Soffit Formwork)
        window.selectTopic(3);
        window.loadPaper('2425');
        const detailsEl = document.querySelector('#secAASvg')?.closest('details');
        if (detailsEl) detailsEl.open = true;

        const figB1 = document.getElementById('figB1Svg');
        const secAA = document.getElementById('secAASvg');
        if (!figB1 || !secAA) return { ok: false, step: 'missing_b1_svgs' };

        const checkSvgTextOverlaps = (svgEl, tol = 1.5) => {
          const texts = [...svgEl.querySelectorAll('text')]
            .map(el => ({ text: (el.textContent || '').trim(), rect: el.getBoundingClientRect() }))
            .filter(t => t.rect.width > 0 && t.rect.height > 0);
          const hits = [];
          for (let i = 0; i < texts.length; i++) {
            for (let j = i + 1; j < texts.length; j++) {
              const a = texts[i].rect;
              const b = texts[j].rect;
              const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (ox > tol && oy > tol) {
                hits.push(`${texts[i].text} <-> ${texts[j].text}`);
              }
            }
          }
          return hits;
        };

        const figB1Overlaps = checkSvgTextOverlaps(figB1);
        const secAAOverlaps = checkSvgTextOverlaps(secAA);
        if (figB1Overlaps.length > 0) return { ok: false, step: 'figB1_text_overlap', figB1Overlaps };
        if (secAAOverlaps.length > 0) return { ok: false, step: 'secAA_text_overlap', secAAOverlaps };

        const bodyTxt = document.body.innerText;
        if (!bodyTxt.includes('4.5 m × 12 m') || !bodyTxt.includes('Fig. B.1') || !bodyTxt.includes('(7 marks)')) {
          return { ok: false, step: 'b1_missing_exam_text' };
        }
        return { ok: true };
      });
      expect(c18Check).toEqual({ ok: true });
    }

    if (p.path === '/con4342.html') {
      const allNewPapersOk = await page.evaluate(() => {
        if (typeof window.setConsolDrawStep !== 'function') return { ok: false, step: 'missing_setConsolDrawStep' };
        if (typeof window.setAppMode !== 'function') return { ok: false, step: 'missing_setAppMode' };

        // 1. Verify Exam Mode locks reactive auto-calc AND hides PROGRAM sensor
        window.selectTopic(1);
        window.loadPaper('2425');
        window.setAppMode('exam');
        window.startProgram(1);
        const sensorBar = document.getElementById('progSensorBar');
        if (!sensorBar || !sensorBar.classList.contains('hidden')) return { ok: false, step: 'exam_sensor_should_hide' };
        if (document.querySelectorAll('.q-ref.q-calc-sensor').length !== 0) return { ok: false, step: 'exam_sensor_should_not_light' };
        // Verify mid-program Exam -> Practice switch immediately lights diagram without re-pressing Prog 1
        window.setAppMode('practice');
        if (document.querySelectorAll('.q-ref.q-calc-sensor').length < 1) return { ok: false, step: 'mid_program_switch_sync_failed' };
        window.setAppMode('exam');
        window.pressAC();
        window.setActiveField('s_phi1', 'sub');
        window.fillSubField('s_phi1', 28);
        const ka1Exam = document.querySelector('input[data-ans-input="Ka1"]');
        if (!ka1Exam || ka1Exam.value !== '') return { ok: false, step: 'exam_mode_should_lock', val: ka1Exam?.value };

        // 2. Verify Practice Mode enables reactive auto-calc & Bi-Directional PROGRAM Sensor
        window.setAppMode('practice');
        window.setActiveField('s_phi1', 'sub');
        window.fillSubField('s_phi1', 28);
        const ka1Practice = document.querySelector('input[data-ans-input="Ka1"]');
        if (!ka1Practice || Math.abs(Number(ka1Practice.value) - 0.361) > 0.002) {
          return { ok: false, step: 'practice_autocalc_failed', val: ka1Practice?.value };
        }
        // Start Prog 1 in practice mode -> sensor bar visible, 7 LEDs, q highlighted, feed 5 values -> Disp 1 lights Ka1
        window.startProgram(1);
        if (sensorBar.classList.contains('hidden')) return { ok: false, step: 'practice_sensor_hidden' };
        if (document.querySelectorAll('#progRegLedStrip .reg-led-chip').length !== 7) return { ok: false, step: 'missing_7_reg_leds' };
        if (document.querySelectorAll('.q-ref.q-calc-sensor').length < 1) return { ok: false, step: 'prompt_qref_not_lit' };
        for (const v of [10, 3, 18.9, 0, 28]) window.feedNumberToCalcPrompt(v);
        const ka1Lit = document.querySelector('input[data-ans-input="Ka1"].ans-calc-sensor');
        if (!ka1Lit) return { ok: false, step: 'disp1_ka1_not_lit' };
        window.pressAC();

        // 2b. Verify Prog 2 (Slope), Prog 3 (Shallow), Prog 4 (Pile), Prog 5 (Triaxial), Prog 6 (Consol) PROMPT diagram lighting
        for (const [topicId, progId] of [[2, 2], [3, 3], [4, 4], [5, 5], [6, 6]]) {
          window.selectTopic(topicId);
          window.startProgram(progId);
          if (document.querySelectorAll('.q-ref.q-calc-sensor').length < 1) {
            return { ok: false, step: `prog${progId}_prompt_qref_not_lit` };
          }
          window.pressAC();
        }

        // 3. Verify all past papers & Topic 6 drag-ruler practice
        const checks = [
          [1, ['1617_2nc09', '1617_2nc10', 'test_sol_q2', 'a1_q3']],
          [2, ['test_sol_q4']],
          [4, ['a3_bored_gwt']],
          [5, ['2425', '2526', 'test_sol_q1', 'a1_q1']]
        ];
        for (const [topic, keys] of checks) {
          window.selectTopic(topic);
          for (const k of keys) window.loadPaper(k);
        }
        window.selectTopic(6);
        const t6Papers = ['notes_5b_logtime', 'logtime_q3', '2324_10jan', '1617_2nc09', '1617_2nc10', 'test_sol_q3', '2425_2jan', '2324_9jan', '2627'];
        for (const k of t6Papers) {
          window.loadPaper(k);
          for (let step = 0; step <= 4; step++) window.setConsolDrawStep(step);
          if (k === 'logtime_q3' || k === 'test_sol_q3') {
            window.toggleConsolDragPractice();
            window.checkConsolDragAnswer();
            window.toggleConsolDragPractice();
          }
        }
        // 4. Verify grading accuracy: Topic 6 tiny-number rejection (0 must NOT pass mv/k) & scientific notation acceptance
        window.selectTopic(6);
        window.loadPaper('2627');
        window.onAnsChange('mv', '0');
        window.onAnsChange('k', '0');
        window.gradePaper();
        const mvZeroOk = document.querySelector('[data-ans-card="mv"]')?.classList.contains('ans-ok');
        const kZeroOk = document.querySelector('[data-ans-card="k"]')?.classList.contains('ans-ok');
        if (mvZeroOk || kZeroOk) return { ok: false, step: 'tiny_zero_false_positive' };

        // Verify Topic 1 AY 24/25 full reactive auto-calc chain passes gradePaper() with 100% marks
        window.selectTopic(1);
        window.loadPaper('2425');
        window.setAppMode('practice');
        const subVals = {
          s_phi1: 28, s_q: 10, s_H1: 3, s_gd1: 18.9,
          s_phi2: 34, s_c2a: 2, s_gs2: 20, s_H2a: 4, s_H2w: 4, s_c2p: 2, s_H2p: 4
        };
        for (const [k, v] of Object.entries(subVals)) window.fillSubField(k, v);
        window.gradePaper();
        const errCards = document.querySelectorAll('[data-ans-card].ans-err').length;
        if (errCards > 0) return { ok: false, step: 'ay2425_autocalc_grading_mismatch', errCards };

        return { ok: true };
      });
      expect(allNewPapersOk).toEqual({ ok: true });
    }

    if (p.path === '/con4388.html') {
      const isolation = await page.evaluate(() => ({
        foreignKeys: Object.keys(localStorage).filter((k) => k.startsWith('con4342_')),
        has4388DrillTitle: document.body.innerText.includes('CON4388') || document.body.innerHTML.includes('CON4388 見字入數'),
      }));
      expect(isolation.foreignKeys).toEqual([]);
      expect(isolation.has4388DrillTitle).toBe(true);
    }

    const cspViolations = await page.evaluate(() => window.__cspViolations || []);
    expect(cspViolations, `CSP violations on ${p.path}`).toEqual([]);
    expect(pageErrors, `Uncaught page errors on ${p.path}`).toEqual([]);
  });
}

test('Built PWA manifest, Service Worker, and PNG icons are served', async ({ request }) => {
  for (const asset of [
    '/manifest.webmanifest',
    '/sw.js',
    '/icon.svg',
    '/apple-touch-icon.png',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/pwa-maskable-512x512.png',
  ]) {
    const res = await request.get(asset);
    expect(res.status(), `Expected 200 for ${asset}`).toBe(200);
  }
});

test('CON4334 CalcSheet34 3-stage KaTeX, Unity Check, Step Reveal & Exam Mode Lock', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto('/con4334.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#btnRevealStepByStep');

  // Unified EngineeringPaper-style Workspace checks (zero redundant Symbolab panel, MathLive hidden until tab click)
  await expect(page.locator('#cs34WsBar')).toBeVisible();
  expect(await page.locator('#symbolabPanel').count()).toBe(0);
  await expect(page.locator('#ml34Host')).toBeHidden();

  // Direct safe arithmetic evaluation inside .ans-input (EngineeringPaper.xyz style, zero eval)
  await page.fill('.ans-input[data-ans-key="wd"]', '1.4*(0.15*24+1.5)+1.6*4');
  await page.locator('.ans-input[data-ans-key="wd"]').press('Enter');
  expect(await page.locator('.ans-input[data-ans-key="wd"]').inputValue()).toBe('13.54');

  // Integrated CalcSheet34 inside formula blanks (AQ.1)
  expect(await page.locator('.cs34-blank-step').count()).toBeGreaterThanOrEqual(6);
  await page.waitForSelector('.cs34-blank-step .cs34-inline-formula .katex', { timeout: 10000 });
  expect(await page.locator('.cs34-blank-step .cs34-inline-formula .katex').count()).toBeGreaterThanOrEqual(6);

  // Per-row inline 3-stage KaTeX drawer toggle
  const firstStep = page.locator('.cs34-blank-step').first();
  await firstStep.locator('.cs34-inline-btn').click();
  await expect(firstStep.locator('.cs34-inline-drawer')).toBeVisible();
  expect(await firstStep.locator('.cs34-inline-drawer .cs34-card').count()).toBeGreaterThanOrEqual(1);

  // Live Unity Check when typing into v1 & vc1 blanks
  await page.fill('.ans-input[data-ans-key="v1"]', '91.68');
  await page.fill('.ans-input[data-ans-key="vc1"]', '367.3');
  await expect(page.locator('.cs34-live-unity .cs34-live-chip').first()).toBeVisible();

  // Per-row quick check button
  await page.fill('.ans-input[data-ans-key="wd"]', '14.52');
  await firstStep.locator('.cs34-inline-check').click();
  await expect(page.locator('.ans-input[data-ans-key="wd"]')).toHaveClass(/correct/);

  // Step-by-step reveal 1 -> 2 -> All on AQ.1 (FT 25/26)
  await page.click('#btnRevealStepByStep');
  expect(await page.locator('#workedSolutionList .cs34-card').count()).toBe(1);
  await page.click('#btnCs34Next');
  expect(await page.locator('#workedSolutionList .cs34-card').count()).toBe(2);
  await page.click('#btnCs34All');
  expect(await page.locator('#workedSolutionList .cs34-card').count()).toBe(9);
  expect(await page.locator('#workedSolutionList .cs34-card.cs34-fail').count()).toBe(2);
  expect(await page.locator('#workedSolutionList .cs34-card.cs34-pass').count()).toBe(2);

  // Switch to BQ.2 and verify full reveal
  await page.locator('button', { hasText: 'BQ.2 螺栓與銲道連接' }).click();
  await page.click('#btnRevealFullSteps');
  expect(await page.locator('#workedSolutionList .cs34-card').count()).toBe(7);
  expect(await page.locator('#workedSolutionList .cs34-unity').count()).toBe(6);

  // Switch to Exam Mode and verify CalcSheet34 stays locked
  await page.locator('button', { hasText: '考試模式' }).click();
  await page.locator('button', { hasText: 'AQ.1 側向束制鋼梁' }).click();
  await page.click('#btnRevealFullSteps');
  await expect(page.locator('#workedSolutionBox')).toBeHidden();
  await expect(page.locator('.cs34-blank-step .cs34-inline-formula').first()).toBeHidden();

  expect(pageErrors).toEqual([]);
});

test('All-Subjects Unified EngineeringPaper Workspace (CON4318, CON4342, CON4388)', async ({ page }) => {
  for (const url of ['/con4318.html', '/con4342.html', '/con4388.html']) {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#csWsBar')).toBeVisible();
    await expect(page.locator('#csFillProg')).toBeVisible();
    expect(await page.locator('#symbolabPanel').count()).toBe(0);
    expect(await page.locator('.cs-step-badge').count()).toBeGreaterThanOrEqual(1);

    // Direct safe arithmetic expression evaluation on first answer input
    const firstInp = page.locator('#examPaper [data-ans-input]').first();
    await firstInp.fill('10+2*5');
    await firstInp.press('Enter');
    expect(await firstInp.inputValue()).toBe('20');

    // Default Exam Mode: Full Calculation Sheet tab must be zero-spoiler locked
    await page.locator('.cs-ws-tab', { hasText: '完整計算書' }).click();
    await expect(page.locator('.cs-sheet-lock')).toBeVisible();

    // Switch to Practice Mode: Full Calculation Sheet unlocks cleanly
    await page.evaluate(() => window.setAppMode('practice'));
    await page.locator('.cs-ws-tab', { hasText: '完整計算書' }).click();
    await expect(page.locator('.cs-sheet-panel')).toBeVisible();

    expect(pageErrors, `Page errors on ${url}`).toEqual([]);
  }
});

test('All-Subjects Calculator Prompt ↔ Question Highlight & Click-to-Feed', async ({ page }) => {
  // 1. CON4318: Prog 1 highlights H -> click feeds H and highlights L
  {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.goto('/con4318.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.setAppMode('practice'));
    await page.click('#btnPrg1');
    const sensor1 = page.locator('.q-ref.q-calc-sensor').first();
    await expect(sensor1).toBeVisible();
    await sensor1.click();
    await expect(page.locator('.q-ref.q-calc-sensor').first()).toBeVisible();
    expect(pageErrors, 'CON4318 calc-sensor errors').toEqual([]);
  }

  // 2. CON4334: Prog 1 highlights slab -> click feeds and highlights ll
  {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.goto('/con4334.html', { waitUntil: 'domcontentloaded' });
    await page.locator('button', { hasText: '練習模式' }).click();
    await page.locator('button.prog-btn', { hasText: 'Prog 1' }).first().click();
    const sensor34 = page.locator('.q-val.q-calc-sensor').first();
    await expect(sensor34).toBeVisible();
    await sensor34.click();
    await expect(page.locator('.q-val.q-calc-sensor').first()).toBeVisible();
    expect(pageErrors, 'CON4334 calc-sensor errors').toEqual([]);
  }

  // 3. CON4342: Prog 1 highlights q -> click feeds and highlights H1
  {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.goto('/con4342.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.setAppMode('practice'));
    await page.click('#btnPrg1');
    const sensor42 = page.locator('.q-ref.q-calc-sensor').first();
    await expect(sensor42).toBeVisible();
    await sensor42.click();
    await expect(page.locator('.q-ref.q-calc-sensor').first()).toBeVisible();
    expect(pageErrors, 'CON4342 calc-sensor errors').toEqual([]);
  }

  // 4. CON4388: Topic 3 (Pavement) & Topic 4 (Drainage) Prog highlight + data-val click-to-feed
  {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.goto('/con4388.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.setAppMode('practice'); window.selectTopic(3); });
    await page.click('#btnPrg3');
    const s3 = page.locator('.q-ref.q-calc-sensor[data-qref="aadtB"]');
    await expect(s3).toBeVisible();
    await s3.click();
    await expect(page.locator('.q-ref.q-calc-sensor[data-qref="rPct"]')).toBeVisible();

    await page.evaluate(() => window.selectTopic(4));
    await page.click('#btnPrg4');
    const s4 = page.locator('.q-ref.q-calc-sensor[data-qref="ks"]');
    await expect(s4).toBeVisible();
    await s4.click();
    await expect(page.locator('.q-ref.q-calc-sensor[data-qref="nu"]')).toBeVisible();
    expect(pageErrors, 'CON4388 calc-sensor errors').toEqual([]);
  }
});

test('Offline-Ready Local KaTeX & Lazy MathLive Network Contract', async ({ page }) => {
  const pages = [
    { url: '/index.html', subject: false },
    { url: '/con4318.html', subject: true },
    { url: '/con4334.html', subject: true },
    { url: '/con4342.html', subject: true },
    { url: '/con4388.html', subject: true },
  ];

  for (const { url, subject } of pages) {
    const extKatexReqs = [];
    const eagerMathLiveReqs = [];
    const onReq = (req) => {
      const u = req.url();
      if (u.includes('cdn.jsdelivr.net/npm/katex')) extKatexReqs.push(u);
      if (subject && (u.includes('mathlive@') || u.includes('compute-engine@'))) eagerMathLiveReqs.push(u);
    };
    page.on('request', onReq);

    await page.goto(url, { waitUntil: 'networkidle' });
    const hasLocalKatex = await page.evaluate(() => Boolean(window.katex && typeof window.katex.renderToString === 'function'));
    expect(hasLocalKatex, `Local window.katex should be ready on ${url}`).toBe(true);
    expect(extKatexReqs, `Zero external KaTeX CDN requests allowed on ${url}`).toEqual([]);
    if (subject) {
      expect(eagerMathLiveReqs, `Zero eager MathLive/ComputeEngine requests allowed on ${url}`).toEqual([]);
    }

    page.off('request', onReq);
  }
});

test('Modern HTML5 APIs: View Transitions, ARIA Live Toast, IDB Mirror & Native Compression Share', async ({ page }) => {
  await page.goto('/con4388.html', { waitUntil: 'networkidle' });
  const result = await page.evaluate(async () => {
    const toast = document.getElementById('toastBox');
    const role = toast ? toast.getAttribute('role') : null;
    const ariaLive = toast ? toast.getAttribute('aria-live') : null;
    const caps = window.iveHtml5Caps || null;
    const saved = await window.iveIdbMirror.save('phase8_smoke_key', { ok: true, v: 8 });
    const loaded = await window.iveIdbMirror.load('phase8_smoke_key');
    await window.iveIdbMirror.remove('phase8_smoke_key');
    const payload = { subj: 'CON4388', topic: 3, aadt: 12000 };
    const encoded = await window.encodeHashState(payload);
    const decoded = await window.decodeHashState(encoded);
    return { role, ariaLive, caps, saved, loaded, encoded, decoded };
  });
  expect(result.role).toBe('status');
  expect(result.ariaLive).toBe('polite');
  expect(result.caps && result.caps.indexedDB).toBe(true);
  expect(result.saved).toBe(true);
  expect(result.loaded).toEqual({ ok: true, v: 8 });
  expect(typeof result.encoded).toBe('string');
  expect(result.decoded).toEqual({ subj: 'CON4388', topic: 3, aadt: 12000 });
});

test('Phase 9 HTML5 UI: Zero-Inline Share Button, Native Popover #ive= Restore & Modal ARIA/Esc', async ({ page }) => {
  await page.goto('/con4388.html', { waitUntil: 'networkidle' });
  const initCheck = await page.evaluate(async () => {
    const btn = document.getElementById('btnShareCalcState');
    const modal = document.getElementById('mistakeModal');
    const token = await window.encodeHashState({ subj: 'CON4388', lcd: '42.85', history: ['42.85', '18.20'] });
    return {
      hasShareBtn: Boolean(btn),
      hasInlineOnclick: btn ? btn.hasAttribute('onclick') : true,
      modalRole: modal ? modal.getAttribute('role') : null,
      modalAria: modal ? modal.getAttribute('aria-modal') : null,
      token,
    };
  });
  expect(initCheck.hasShareBtn).toBe(true);
  expect(initCheck.hasInlineOnclick).toBe(false);
  expect(initCheck.modalRole).toBe('dialog');
  expect(initCheck.modalAria).toBe('true');

  // Navigate to #ive=<token> and verify native Popover API snapshot opens
  await page.goto(`/con4388.html#ive=${initCheck.token}`, { waitUntil: 'networkidle' });
  const pop = page.locator('#iveSharedPopover');
  await expect(pop).toBeVisible();
  await expect(pop).toHaveAttribute('popover', 'auto');
  await expect(pop).toContainText('42.85');
});

test('Phase 10 Scenario UX: Handedness Swap, Font Scale, Keyboard Calc & Mobile Thumb Bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/con4388.html', { waitUntil: 'networkidle' });

  // 1. iPad/Desktop Left-Right Handedness Swap & Font Scale
  await page.click('#btnSwapHand');
  await expect(page.locator('#mainGrid')).toHaveAttribute('data-calc-side', 'right');
  await page.click('#btnCycleFontScale');
  await expect(page.locator('#mainGrid')).toHaveAttribute('data-paper-scale', 'lg');
  await expect(page.locator('#iveNetStatusPill')).toContainText('離線');

  // 2. Keyboard-First Casio Input (7 * 8 + Enter -> 56 in COMP mode)
  await page.keyboard.press('7');
  await page.keyboard.press('*');
  await page.keyboard.press('8');
  await page.keyboard.press('Enter');
  await expect(page.locator('#lcdBottom')).toContainText('56');

  // 3. Mobile Commute Bottom Thumb Bar visibility & synced LCD readout
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#iveMobileThumbBar')).toBeVisible();
  await expect(page.locator('#iveThumbLcd')).toContainText('56');
});

test('Phase 11 P2: CSP Event Delegation Keypad, CalcpadCE SI Unit Popover & Sheet Restore', async ({ page }) => {
  await page.goto('/con4388.html', { waitUntil: 'networkidle' });

  // 1. Verify zero-inline Event Delegation keypad works (click 9 + 6 EXE -> 15)
  await page.click('[data-calc-key="9"]');
  await page.click('[data-calc-key="+"]');
  await page.click('[data-calc-key="6"]');
  await page.click('[data-calc-act="exe"]');
  await expect(page.locator('#lcdBottom')).toContainText('15');

  // 2. CalcpadCE SI Unit Converter Popover (default 10 kN -> 10000 N + Send to LCD)
  await page.click('#btnUnitConverter');
  await expect(page.locator('#iveUnitPopover')).toBeVisible();
  await expect(page.locator('#iveUnitOut')).toHaveText('10000');
  await page.click('#iveUnitSendLcd');
  await expect(page.locator('#lcdTop')).toContainText('10000');
});

test('CON4334 Question-Synced Calculator Input Order Panel & Live Step Highlight', async ({ page }) => {
  await page.goto('/con4334.html', { waitUntil: 'networkidle' });
  const box = page.locator('#inputOrderBox34');
  await expect(box).toBeVisible();
  await expect(page.locator('#io34ProgTag')).toContainText('Prog 1');
  await expect(page.locator('#io34List .io34-row')).toHaveCount(14);
  // Verify V2 Blue Book Left-to-Right order + conditional Step 8 (a) & Step 14 (I_x)
  await expect(page.locator('#io34List .io34-row').nth(7)).toContainText('距支座距離 a');
  await expect(page.locator('#io34List .io34-row').nth(8)).toContainText('梁深 D');
  await expect(page.locator('#io34List .io34-row').nth(9)).toContainText('腹板厚 t');
  await expect(page.locator('#io34List .io34-row').nth(10)).toContainText('Z_x');
  await expect(page.locator('#io34List .io34-row').nth(11)).toContainText('S_x');
  await expect(page.locator('#io34List .io34-row').nth(12)).toContainText('未加乘活載');
  await expect(page.locator('#io34List .io34-row').nth(13)).toContainText('慣性矩 I_x');

  // Start Prog 1 -> Step 1 (A?) highlights active; enter 5 + EXE -> Step 2 (B?) highlights active
  await page.click('.prog-btn[data-prog="1"]');
  await expect(page.locator('#io34List .io34-row.io34-active')).toContainText('A?');
  await page.click('.key[data-ins="5"]');
  await page.click('.key-exe[data-act="exe"]');
  await expect(page.locator('#io34List .io34-row.io34-active')).toContainText('B?');

  // Exam Mode hides #inputOrderBox34 cleanly (zero spoilers)
  await page.evaluate(() => document.body.classList.add('exam-mode'));
  await expect(box).toBeHidden();
});

test('Phase 13: CON4334 Zero-Inline Event Delegation & Strict SHA-256 CSP (No unsafe-inline script-src)', async ({ page }) => {
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI || e.sample}`);
    });
  });

  await page.goto('/con4334.html', { waitUntil: 'networkidle' });

  // 1. Verify built CSP meta eliminates 'unsafe-inline' from script-src and injects sha256 hashes
  const cspContent = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(cspContent).toBeTruthy();
  const scriptSrcMatch = cspContent.match(/script-src\s+([^;]+)/i);
  expect(scriptSrcMatch).toBeTruthy();
  expect(scriptSrcMatch[1]).not.toContain("'unsafe-inline'");
  expect(scriptSrcMatch[1]).toContain("'sha256-");

  // 2. Verify refactored Event Delegation works cleanly (Cheat Sheet drawer + Symbolab step toggle)
  await page.click('#btnCheatSheet');
  await expect(page.locator('#cheatSheetOverlay')).toHaveClass(/open/);
  await page.click('[data-csp34-act="closeCheatSheet"]');
  await expect(page.locator('#cheatSheetOverlay')).not.toHaveClass(/open/);

  // 3. Zero CSP violations throughout interactions
  const violations = await page.evaluate(() => window.__cspViolations || []);
  expect(violations).toEqual([]);
});

test('Phase 15: index.html Zero-Inline Event Delegation & Strict SHA-256 CSP (No unsafe-inline script-src)', async ({ page }) => {
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI || e.sample}`);
    });
  });

  await page.goto('/index.html', { waitUntil: 'networkidle' });

  // 1. Verify built CSP meta eliminates 'unsafe-inline' from script-src and injects sha256 hashes
  const cspContent = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(cspContent).toBeTruthy();
  const scriptSrcMatch = cspContent.match(/script-src\s+([^;]+)/i);
  expect(scriptSrcMatch).toBeTruthy();
  expect(scriptSrcMatch[1]).not.toContain("'unsafe-inline'");
  expect(scriptSrcMatch[1]).toContain("'sha256-");

  // 2. Verify Phase 34 Blueprint Hero, Tool Dock expand + refactored Event Delegation (Unlock Modal & Plan tab)
  await expect(page.locator('#iveBlueprintHero')).toBeVisible();
  await page.click('#btnHeaderUnlock');
  await expect(page.locator('#fpsUnlockModal')).toBeVisible();
  await page.click('[data-idx-act="closeUnlock"]');
  await expect(page.locator('#fpsUnlockModal')).toBeHidden();
  const pricingPill = page.locator('#iveHomeDock [data-sec-id="pricing"]');
  if (await pricingPill.count()) {
    await pricingPill.click();
  }
  await expect(page.locator('#planBtn_single')).toBeVisible();
  await page.click('#planBtn_single');
  await expect(page.locator('#planBtn_single')).toHaveClass(/active/);
  const syncPill = page.locator('#iveHomeDock [data-sec-id="syncHubSection"]');
  if (await syncPill.count()) {
    await syncPill.click();
    await expect(page.locator('#syncHubSection')).toContainText('道路、交通與排水');
  }

  // 3. Zero CSP violations throughout interactions
  const violations = await page.evaluate(() => window.__cspViolations || []);
  expect(violations).toEqual([]);
});

test('Phase 16: CON4342 & CON4388 Question-Synced Calculator Input Order Panel & Exam Mode Lock', async ({ page }) => {
  // 1. CON4342 (Prog 1-7): hidden in default Exam Mode -> visible in Practice Mode -> live highlight advances on EXE
  {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.goto('/con4342.html', { waitUntil: 'networkidle' });
    const box = page.locator('#iveInputOrderBox');
    await expect(box).toBeHidden();

    await page.evaluate(() => window.setAppMode('practice'));
    await expect(box).toBeVisible();
    await expect(page.locator('#iveIoProgTag')).toContainText('Prog 1');
    await expect(page.locator('#iveIoList .ive-io-row')).toHaveCount(9);

    // Start Prog 1 -> Step 1 (X?) active; input 10 + EXE -> Step 2 (A?) active
    await page.click('#btnPrg1');
    await expect(page.locator('#iveIoList .ive-io-row.ive-io-active')).toContainText('X?');
    await page.click('[data-calc-key="1"]');
    await page.click('[data-calc-key="0"]');
    await page.click('[data-calc-act="exe"]');
    await expect(page.locator('#iveIoList .ive-io-row.ive-io-active')).toContainText('A?');

    // Switch back to Exam Mode -> hides cleanly (zero spoilers)
    await page.evaluate(() => window.setAppMode('exam'));
    await expect(box).toBeHidden();
    expect(pageErrors, 'CON4342 input-order panel errors').toEqual([]);
  }

  // 2. CON4388 (Prog 1-4): hidden in Exam Mode -> visible in Practice Mode -> branch tabs & live highlight on EXE
  {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.goto('/con4388.html', { waitUntil: 'networkidle' });
    const box = page.locator('#iveInputOrderBox');
    await expect(box).toBeHidden();

    await page.evaluate(() => window.setAppMode('practice'));
    await expect(box).toBeVisible();
    await expect(page.locator('#iveIoTabs .ive-io-tab')).toHaveCount(2);

    // Start Prog 1 -> Step 1 (A?) active; enter 1 + EXE -> Mode 1 Step 2 (B? AADT1) active
    await page.click('#btnPrg1');
    await expect(page.locator('#iveIoList .ive-io-row.ive-io-active')).toContainText('A?');
    await page.click('[data-calc-key="1"]');
    await page.click('[data-calc-act="exe"]');
    await expect(page.locator('#iveIoList .ive-io-row.ive-io-active')).toContainText('B?');

    // Switch back to Exam Mode -> hides cleanly (zero spoilers)
    await page.evaluate(() => window.setAppMode('exam'));
    await expect(box).toBeHidden();
    expect(pageErrors, 'CON4388 input-order panel errors').toEqual([]);
  }
});

test('Phase 17: CON4334 Optimized Input Logic (Mode Guard, Zero-Div Block, Undo Sync & Keyboard)', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  await page.goto('/con4334.html', { waitUntil: 'networkidle' });

  // 1. Mode validation guardrail on Prog 2A (entering 9 stays on mode prompt with warning; clicking Mode 2 tab submits 2)
  await page.click('.prog-btn[data-prog="2a"]');
  await page.keyboard.press('9');
  await page.keyboard.press('Enter');
  await expect(page.locator('#calcSanityWarn34')).toBeVisible();
  await expect(page.locator('#lcdStepTag')).toHaveText('X?');
  await page.locator('#io34Modes .io34-mode-btn').nth(1).click();
  await expect(page.locator('#lcdStepTag')).toHaveText('A?');

  // 2. Zero-division block + Undo sync on Prog 1
  await page.click('.prog-btn[data-prog="1"]');
  await page.keyboard.type('5');
  await page.keyboard.press('Enter'); // A = 5 -> B?
  await expect(page.locator('#io34List .io34-row.io34-active')).toContainText('B?');
  await expect(page.locator('#io34List .io34-row.io34-done')).toHaveCount(1);

  // Undo moves active highlight back to Step 1 (A?)
  await page.click('#btnCalcUndo34');
  await expect(page.locator('#io34List .io34-row.io34-active')).toContainText('A?');

  // Entering p_y = 0 at Step 3 is blocked (stays on C?)
  await page.keyboard.type('5');
  await page.keyboard.press('Enter'); // A=5 -> B?
  await page.keyboard.type('4');
  await page.keyboard.press('Enter'); // B=4 -> Disp wd
  await page.keyboard.press('Enter'); // -> C? (p_y)
  await page.keyboard.type('0');
  await page.keyboard.press('Enter'); // Blocked!
  await expect(page.locator('#calcSanityWarn34')).toBeVisible();
  await expect(page.locator('#lcdStepTag')).toHaveText('C?');

  expect(pageErrors).toEqual([]);
});

test('Phases 25-30: Fullscreen Calculator Portal, In-Calc Hints, Exam Paper Mode & Deep-Links (CON4334/4342/4388)', async ({ page }) => {
  for (const url of ['/con4318.html', '/con4334.html', '/con4342.html', '/con4388.html']) {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI || e.sample}`);
      });
    });

    // 1. Strict SHA-256 CSP check on migrated pages (con4318 preserves legacy inline PRGM handlers)
    await page.goto(`${url}?mode=practice`, { waitUntil: 'networkidle' });
    if (url !== '/con4318.html') {
      const cspContent = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
      expect(cspContent).toBeTruthy();
      const scriptSrcMatch = cspContent.match(/script-src\s+([^;]+)/i);
      expect(scriptSrcMatch).toBeTruthy();
      expect(scriptSrcMatch[1]).not.toContain("'unsafe-inline'");
      expect(scriptSrcMatch[1]).toContain("'sha256-");
    }

    // 2. Beginner Coach visible in Practice Mode + Fullscreen Calculator Portal & In-Calc Hints
    await expect(page.locator('#iveBeginnerCoach')).toBeVisible();
    await expect(page.locator('#btnDualScreenP2p')).toBeVisible();
    await expect(page.locator('#btnStartTour')).toBeVisible();
    if (url === '/con4334.html') {
      await page.setViewportSize({ width: 1280, height: 800 });
      const layout = await page.evaluate(() => {
        const paper = document.getElementById('paperContainer')?.getBoundingClientRect();
        const calc = document.querySelector('aside.calc-column')?.getBoundingClientRect();
        const coach = document.getElementById('iveBeginnerCoach')?.getBoundingClientRect();
        return {
          paperW: paper ? paper.width : 0,
          calcW: calc ? calc.width : 0,
          paperLeft: paper ? paper.left : 0,
          calcLeft: calc ? calc.left : 0,
          coachW: coach ? coach.width : 0,
        };
      });
      expect(layout.coachW).toBeGreaterThan(800);
      expect(layout.paperW).toBeGreaterThan(layout.calcW);
      expect(layout.paperLeft).toBeLessThan(layout.calcLeft);
    }
    await page.click('#btnCalcFullscreen');
    await expect(page.locator('#iveCalcFsPortal')).toBeVisible();
    await expect(page.locator('#iveCalcModeHint')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#iveCalcFsPortal')).toHaveCount(0);

    // 3. Exam Paper Mode (?mode=paper): A4 header, timer, progress tracker, Beginner Coach hidden
    await page.goto(`${url}?mode=paper`, { waitUntil: 'networkidle' });
    await expect(page.locator('#ivePaperSheetHeader')).toBeVisible();
    await expect(page.locator('#ivePaperClock')).toBeVisible();
    await expect(page.locator('#ivePaperProgText')).toBeVisible();
    await expect(page.locator('#iveBeginnerCoach')).toBeHidden();

    // 4. Phase 37 Exam Paper Mode Auto-Save & Reload Resume check (on CON4334)
    if (url === '/con4334.html') {
      await page.click('[data-paper-action="timer-sprint"]');
      await expect(page.locator('#ivePaperClock')).toHaveText('60:00');
      await page.fill('.ans-input[data-ans-key="wd"]', '13.54');
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.locator('#ivePaperClock')).toHaveText('60:00');
      await expect(page.locator('.ans-input[data-ans-key="wd"]')).toHaveValue('13.54');
      await page.click('[data-paper-action="timer-reset"]');
    }

    const violations = await page.evaluate(() => window.__cspViolations || []);
    expect(violations, `CSP violations on ${url}`).toEqual([]);
    expect(pageErrors, `Page errors on ${url}`).toEqual([]);
  }
});
