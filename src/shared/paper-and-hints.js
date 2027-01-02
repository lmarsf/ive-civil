/**
 * IVE Civil Portal — Phase 26: Exam Paper Mode (試卷模式) + Beginner Practice Hints (初學者級提示)
 * - Zero inline on*= handlers, zero eval/Function(), strict SHA-256 CSP safe.
 * - Supports con4334.html (Steelwork), con4342.html (Geotechnical), con4388.html (Highway/Drainage).
 * - Does NOT touch con4318.html.
 */
(function () {
  'use strict';

  const STORAGE_KEY_HINT = 'ive_beginner_hints_open_v1';

  function detectSubject() {
    const p = (location.pathname || '').toLowerCase();
    if (p.includes('con4318') || document.title.includes('CON4318')) return 'con4318';
    if (p.includes('con4334') || document.getElementById('btnPractice')) return 'con4334';
    if (p.includes('con4342') || document.title.includes('CON4342')) return 'con4342';
    if (p.includes('con4388') || document.title.includes('CON4388')) return 'con4388';
    return null;
  }

  const SUBJECT_META = {
    con4318: {
      code: 'CON4318',
      name: 'Temporary Works Design（臨時工程設計）',
      duration: '2 小時 30 分鐘（150 分鐘）',
      durationMin: 150,
      codeRef: 'CIRIA Report 108 / BS 5975 / HK CoP Temporary Works',
      rules: '本試卷模式已鎖定所有初學者提示、公式提示與 PRGM 原始碼，模擬真實考場紙本閱讀。計算時可按右下角「考場計數機」開啟 Casio 全螢幕鍵盤。'
    },
    con4334: {
      code: 'CON4334',
      name: 'Structural Steelwork Design（結構鋼設計）',
      duration: '2 小時 30 分鐘（150 分鐘）',
      durationMin: 150,
      codeRef: 'HK Code of Practice for the Structural Use of Steel 2011',
      rules: '本試卷模式已隱藏所有初學者提示、公式提示與參考詳解。可按右下角「考場計數機」隨時呼叫全螢幕 Casio fx-50FH / fx-3650P 計算，交卷或切回練習模式後即可查閱詳解。'
    },
    con4342: {
      code: 'CON4342',
      name: 'Geotechnical and Foundation Engineering（岩土與基礎工程）',
      duration: '2 小時 30 分鐘（150 分鐘）',
      durationMin: 150,
      codeRef: 'GEO Guide 1 / Geoguide 1 & IVE Formula Sheet',
      rules: '本試卷模式已鎖定所有提示卡、PRGM 原始碼與參考回歸線，模擬真實考場紙本閱讀。需要計數時請按右下角「考場計數機」彈出 Casio 模擬器。'
    },
    con4388: {
      code: 'CON4388',
      name: 'Highway, Traffic and Drainage Engineering（道路、交通與排水工程）',
      duration: '2 小時（120 分鐘）',
      durationMin: 120,
      codeRef: 'HyD TPDM / RD/GN042 / DSD Stormwater Drainage Manual',
      rules: '本試卷模式已鎖定所有初學者提示與 PRGM 原始碼，提供專注 A4 考卷介面。計算時可按右下角「考場計數機」開啟 Casio 全螢幕鍵盤。'
    }
  };

  /**
   * Subject-specific Beginner Coach Database (初學者級提示庫)
   * Keyed by subject -> topic/question key
   */
  const BEGINNER_HINTS = {
    con4318: {
      '1': {
        badge: 'A1 CIRIA 108 石屎側壓力',
        prog: 'Prog 1（石屎側壓封頂）',
        steps: [
          '① 先分清結構類型係「牆身（Wall）」定「柱身（Column）」，並睇清楚石屎品種（OPC / 緩凝劑）以決定係數 C1 與 C2。',
          '② 用 CIRIA 108 公式計最大側壓 P_max = γ [ C1 √R + C2 K √(H - C1 √R) ]，其中溫度係數 K = (36 / (T + 16))²。',
          '③ 最後一定要同靜液壓 γ·H 比較取較小值（P_design = min(P_max, γ·H)），並畫出封頂深度 h_max = P_design / γ 之梯形壓力圖。'
        ],
        glossary: [
          ['R (m/h)', '混凝土垂直澆築速率（Rate of placing）'],
          ['H (m)', '單次澆築高度（Pour height），柱高與牆高分別處理'],
          ['T (°C)', '澆築時混凝土溫度，溫度越低凝固越慢，K 越大、側壓越高！'],
          ['K', '溫度係數 = (36 / (T + 16))²，T = 20°C 時 K = 1.0'],
          ['C1 / C2', '形狀與振搗係數（牆身 C1=1.0、柱 C1=1.5）及外加劑係數'],
          ['γ (kN/m³)', '濕混凝土容重，香港常用 25 kN/m³']
        ],
        calcOrder: '按 [Prog] [1] [EXE] → 順序輸入 H, R, T, C1, C2 與 γ，程式即時輸出 K、P_max、封頂高度 h_max 及總推力。',
        traps: [
          '⚠️ 忘記同靜液壓 γ·H 比較！當澆築極快或溫度極低時，公式計出嘅 P_max 可能大過 γ·H，設計值絕唔可以超過 γ·H！',
          '⚠️ 牆身（Wall）C1 = 1.0，柱身（Column）C1 = 1.5；題目講有緩凝劑（Retarder）時 C2 會增大，切勿照抄默認值。',
          '⚠️ 若 C1 √R ≥ H，根號內變負數，代表直接取靜液壓 γ·H。'
        ],
        levels: [
          '💡 思路方向：先搵出 C1、C2 → 算溫度係數 K → 代入 CIRIA 108 求 P_max → 同 γ·H 取細值定出封頂深度。',
          '📐 核心公式：K = (36/(T+16))²；P_max = γ [C1√R + C2 K √(H - C1√R)] ≤ γH；h_max = P_design / γ。',
          '✅ 合理範圍自檢：一般 3m–4m 牆身側壓約 40–85 kPa；20°C 時 K 必為 1.0，低於 20°C 時 K > 1.0。'
        ]
      },
      '2': {
        badge: 'Cofferdam 鋼板樁圍堰設計',
        prog: 'Prog 2（圍堰主動／被動土壓）',
        steps: [
          '① 先劃出圍堰兩側土層與地下水位線：開挖面外（主動側）推向基坑，開挖面內（被動側）提供抗力。',
          '② 計主動係數 K_a 與被動係數 K_p，逐層計有效土壓 σ′_h 及靜水壓 u（留意水位以下用有效容重 γ′ = γ_sat - 9.81）。',
          '③ 對支撐點（Strut / Prop）取矩計最小板樁入土深度 D，並核對抗管湧（Piping / Hydraulic heave）安全係數。'
        ],
        glossary: [
          ['K_a / K_p', '主動土壓係數 (1-sinφ)/(1+sinφ) 與被動係數 (1+sinφ)/(1-sinφ)'],
          ['γ′', '浮容重 = γ_sat - 9.81（kN/m³）'],
          ['D', '板樁在開挖面以下之入土深度（Embedment depth, m）'],
          ['FoS_p', '被動土壓折減係數或抗轉動安全係數（常見 1.5–2.0）'],
          ['i_c', '臨界水力梯度 = γ′ / γ_w ≈ 1.0，用於核對抗管湧']
        ],
        calcOrder: '按 [Prog] [2] [EXE] → 輸入 φ′、γ、水位差與開挖深度，程式輸出各深度壓力點及支撐反力。',
        traps: [
          '⚠️ 靜水壓力 u = 9.81 h_w 絕唔可以乘 K_a 或 K_p！',
          '⚠️ 被動土壓在設計時常要除以安全係數 FoS（或乘折減係數），切勿把未折減被動土壓直接當設計抗力。',
          '⚠️ 算入土深度 D 後，實務上常按題目要求把理論深度再乘 1.2（加長 20%）作最終施工深度。'
        ],
        levels: [
          '💡 思路方向：畫淨水壓＋土壓分佈圖 → 算主動側傾覆矩 M_A 與被動側抗力矩 M_P → 解入土深度 D → 驗算抗管湧。',
          '📐 核心公式：K_a = tan²(45°-φ′/2)；K_p = 1/K_a；P_a = 0.5 K_a γ′ H²；抗管湧 FoS = i_c / i_exit。',
          '✅ 合理範圍自檢：φ′ = 30° 時 K_a = 0.333、K_p = 3.0；一般淺圍堰入土深度 D 約為開挖深度嘅 0.5–1.0 倍。'
        ]
      },
      '3': {
        badge: '樓板與牆身模板設計（Formwork）',
        prog: 'Prog 3（模板三項校核）',
        steps: [
          '① 先計算總設計荷載 w（恆載：濕石屎自重＋模板自重；施工活載：工人、工具與堆料荷載，按 BS 5975 / 題目取值）。',
          '② 按傳力路徑由上而下逐層校核：面板（Plywood / Sheathing）→ 次楞（Joist）→ 主楞（Bearer）→ 支撐柱（Prop）。',
          '③ 每一層均需完成三項校核：① 抗彎應力 f_b ≤ p_b（或 M ≤ M_R）；② 抗剪應力 f_v ≤ p_v；③ 撓度 δ ≤ 限值（如 L/270 或 3mm）。'
        ],
        glossary: [
          ['w (kN/m² 或 kN/m)', '面荷載轉線荷載時記住乘支承間距 s（w_line = q × s）！'],
          ['M_max', '單跨簡支 wL²/8；多跨連續常見 0.1 wL²（即 wL²/10）'],
          ['V_max', '單跨 wL/2；多跨連續邊跨支座常見 0.6 wL'],
          ['δ_max', '單跨 5wL⁴/(384EI)；多跨連續常見 wL⁴/(145EI) 或題目係數'],
          ['Z / I', '截面模量（mm³）與慣性矩（mm⁴），注意寬度 b 與厚度 d 次序']
        ],
        calcOrder: '按 [Prog] [3] [EXE] → 輸入面荷載、跨距 L、間距 s 及材料容許應力，程式自動輸出彎矩、剪力與撓度比對。',
        traps: [
          '⚠️ 單位地獄：w 係 kN/m（即 N/mm），L 係 m 時，算撓度 δ (mm) 必須將 L 轉 mm（L×1000）先代入 L⁴！',
          '⚠️ 搞錯「單跨」定「三跨以上連續梁」係數：連續梁彎矩係 wL²/10、剪力係 0.6wL，題目有講多跨就要用連續係數。',
          '⚠️ 支撐柱（Prop）荷載要按「受荷面積 = 主楞間距 × 支撐間距」計算，並核對單支 Prop 容許承載力。'
        ],
        levels: [
          '💡 思路方向：先算總面荷載 q (kN/m²) → 按「面板 → 次楞 → 主楞 → 支撐」順序把面荷載乘間距變線荷載 → 每層驗 M、V、δ。',
          '📐 核心公式：M = k_m w L²；V = k_v w L；δ = k_d w L⁴ / (E I)；f_b = M / Z ≤ f_allow。',
          '✅ 合理範圍自檢：19mm 夾板次楞間距多在 300–450 mm；撓度限值一般為 2–3 mm，若計出 > 50 mm 多數係 L 或 I 單位錯！'
        ]
      },
      '4': {
        badge: '棚架與臨時支撐穩定性（Scaffolding）',
        prog: 'Prog 4（棚架抗風與穩定）',
        steps: [
          '① 先確定棚架高度 H、寬度 B、受風遮蔽面積（如圍網／帆布透風率）與設計風壓 q_w。',
          '② 計水平風荷載 F_w 與其合力作用高度，求傾覆彎矩 M_o = Σ(F_w · h_i)。',
          '③ 計棚架自重與壓重（Kentledge）產生嘅穩定彎矩 M_r = W · (B/2)，核對抗傾覆 FoS = M_r / M_o 與連牆件（Tie）拉力。'
        ],
        glossary: [
          ['q_w (kPa)', '設計風壓，視乎香港風速高度修正係數與棚架位置'],
          ['M_o / M_r', '傾覆彎矩（Overturning moment）與穩定彎矩（Restoring moment）'],
          ['FoS', '抗傾覆安全係數 = M_r / M_o（臨時結構常要求 ≥ 1.5 或 2.0）'],
          ['Tie force', '連牆件（狗臂架／拉桿）需承受之水平拉力／推力（kN）'],
          ['Kentledge', '底部壓重塊（混凝土配重），用於在無連牆件時提供額外 M_r']
        ],
        calcOrder: '按 [Prog] [4] [EXE] → 輸入風壓、寬高尺寸、自重與安全係數目標，即出 M_o、M_r、FoS 與所需壓重。',
        traps: [
          '⚠️ 算穩定彎矩力臂時，均勻自重嘅力臂係棚架底寬一半 B/2（唔係全寬 B！）。',
          '⚠️ 獨立塔式棚架高度與最小底寬比（H/B）有上限（室內常限 3.5，室外常限 3.0），超標必須加外伸支腳或連牆件。',
          '⚠️ 題目若有斜撐或防塵網（Debris netting），受風面積會大幅上升，記得乘題目指定之形狀／透風係數。'
        ],
        levels: [
          '💡 思路方向：先計風荷載與作用點高度 → 算傾覆矩 M_o → 算自重穩定矩 M_r → 核對 FoS 是否達標，不足則計所需配重或連牆拉力。',
          '📐 核心公式：F_w = C_f · q_w · A；M_o = F_w · (H/2)；M_r = W · (B/2)；FoS = M_r / M_o ≥ 目標值。',
          '✅ 合理範圍自檢：獨立棚架 FoS 必大於 1.5（或題目規定 2.0）；每點連牆件設計拉力常在 3.5–12.5 kN 範圍。'
        ]
      }
    },
    con4334: {
      aq1: {
        badge: 'AQ.1 側向約束鋼梁設計',
        prog: 'Prog 1（鋼梁一條龍）',
        steps: [
          '① 先睇荷載圖：分清邊個係恆載 G_k（自重／樓板）同活載 Q_k（使用荷載），並睇清楚係均布荷載 (kN/m) 定集中荷載 (kN)。',
          '② 先算設計荷載 w = 1.4 G_k + 1.6 Q_k，再由剪力圖 / 彎矩圖搵出最大支座反力 V_max 同最大彎矩 M_max。',
          '③ 根據鋼號（S275 / S355）同翼緣厚度 T 查表搵 p_y，計 ε = √(275/p_y) 分類截面，最後核對抗剪 V_c、抗彎 M_c（留意高剪力 V > 0.6 V_c 需折減）同撓度 δ。'
        ],
        glossary: [
          ['G_k / Q_k', '特徵恆載 / 特徵活載（未乘安全係數）'],
          ['w (ULS)', '極限狀態設計荷載 = 1.4 G_k + 1.6 Q_k（kN/m）'],
          ['p_y', '鋼材設計強度（N/mm²），隨翼緣厚度 T 增大而降低'],
          ['ε', '鋼材係數 √(275 / p_y)，用於判斷 Plastic / Compact / Semi-compact'],
          ['V_c / M_c', '截面抗剪承載力 (kN) 與抗彎承載力 (kNm)'],
          ['δ_max', '活載（SLS，唔乘 1.4/1.6！）引起嘅最大撓度（mm），常限 L/360']
        ],
        calcOrder: '按 [Prog] [1] [EXE] → 順序輸入截面參數 D, t, T, Z_x, S_x（全部用 mm / cm³ 原表數字，留意程式提示單位），再對照題目 M_max、V_max 與 δ 驗算。',
        traps: [
          '⚠️ 算撓度 δ（SLS 正常使用極限狀態）時，千祈唔好乘 1.4 或 1.6！淨係用未放大嘅活載 Q_k。',
          '⚠️ 當剪力 V > 0.6 V_c 時屬「高剪力」，抗彎承載力 M_c 必須扣減（改用 M_c,red），唔可以直接用 p_y S_x。',
          '⚠️ 單位常錯：p_y 係 N/mm²，S_x 查表多數係 cm³，計 M_c (kNm) 要 × 10⁻³（即 p_y × S_x × 10⁻³）。'
        ],
        levels: [
          '💡 思路方向：先做「力學（求 V、M）」→ 再做「材料與截面（查 p_y、分 Class）」→ 最後逐項「驗算（剪力 → 彎矩 → 撓度）」。',
          '📐 核心公式：w = 1.4G_k + 1.6Q_k；V_c = 0.6 p_y A_v（A_v = t·D）；M_c = p_y S_x ≤ 1.2 p_y Z_x；δ = 5 Q_k L⁴ / (384 E I)。',
          '✅ 合理範圍自檢：S275 常見 p_y = 265~275 N/mm²、S355 常見 345~355 N/mm²；撓度多在 5~30 mm 之間，若計出 0.005 mm 或 5000 mm 多數係 L 漏咗轉 mm！'
        ]
      },
      bq2: {
        badge: 'BQ.2 螺栓與偏心銲道連接',
        prog: 'Prog 2A / Prog 2B（螺栓與圍銲）',
        steps: [
          '① 先分辨題目係「角鋼抗拉／螺栓連接」定「偏心托架銲道／螺栓群」：見到偏心距 e 同荷載 P 就一定有直接剪力 + 偏心彎矩 M = P·e。',
          '② 螺栓題：先算單粒抗剪 P_s = p_s A_s、承壓 P_bb / P_bs，取細值再乘粒數；偏心螺栓組要用幾何中心計極慣性矩 Σ(x² + y²)。',
          '③ 圍銲題：先將銲腳尺寸 s 換算為有效喉厚 a = 0.7 s，再將水平分量 F_x 同垂直分量 F_y 用畢氏定理合成 F_R = √(F_x² + F_y²) ≤ p_w · a。'
        ],
        glossary: [
          ['A_s', '螺栓受拉應力面積（mm²），M20 常用 245 mm²、M24 常用 353 mm²'],
          ['p_s / p_bb', '螺栓抗剪強度 / 承壓強度（N/mm²），Grade 8.8 常用 p_s = 375'],
          ['a = 0.7 s', '角銲縫有效喉厚（mm），s 為銲腳尺寸（leg length）'],
          ['p_w', '銲縫設計強度（N/mm²），E35 配 S275 常用 220 N/mm²'],
          ['e', '偏心距（mm），荷載作用線到螺栓群／銲道形心的距離'],
          ['F_R', '最不利點嘅合成剪力（kN/mm 或 N/mm），必須 ≤ 銲縫承載力 p_w·a']
        ],
        calcOrder: '雙角鋼＋托架銲道用 [Prog] [2]（2A），偏心螺栓群＋四邊圍銲用 [Prog] [2]（2B）；所有座標 x, y, e 統一用 mm，荷載 P 用 kN。',
        traps: [
          '⚠️ 銲道最常錯：忘記乘 0.7 把銲腳 s 轉成有效喉厚 a（a = 0.7 s），直接用 s × p_w 會高估 43%！',
          '⚠️ 偏心矩合成時，直接剪力同扭轉剪力係「向量」唔係純數字相加，一定要拆 X、Y 分量再 √(F_x² + F_y²)！',
          '⚠️ 雙剪（Double shear）螺栓抗剪承載力要 × 2，單剪（Single shear）唔好亂乘 2。'
        ],
        levels: [
          '💡 思路方向：先搵「形心（Centroid）」→ 再將荷載拆成「直接剪力 P/A（或 P/n）」同「偏心扭矩 M = P·e 引起嘅剪力」→ 最後搵距離形心最遠角點做向量合成。',
          '📐 核心公式：F_v = P / L_w；F_mx = M·y / I_p；F_my = M·x / I_p；F_R = √((F_mx)² + (F_v + F_my)²) ≤ 0.7 s · p_w。',
          '✅ 合理範圍自檢：常見 6mm~10mm 角銲縫承載力約 0.9~1.6 kN/mm；單粒 M20 Grade 8.8 螺栓單剪承載力約 91.9 kN。'
        ]
      },
      bq3: {
        badge: 'BQ.3 鋼柱挫屈與壓彎交互檢核',
        prog: 'Prog 3（鋼柱挫屈 / 交互作用）',
        steps: [
          '① 先睇鋼柱兩端支承條件（Pinned / Fixed），查有效長度係數決定兩個軸向嘅有效長度 L_Ex 同 L_Ey。',
          '② 計兩個方向細長比 λ_x = L_Ex / r_x 同 λ_y = L_Ey / r_y，通常弱軸 y-y 細長比最大，先查挫屈曲線（a/b/c/d）再查表搵抗壓強度 p_c。',
          '③ 計純軸壓承載力 P_c = A_g · p_c；若果柱同時受彎矩 M_x / M_y，就要做交互公式檢核 (F_c / P_c) + (M_x / M_cx) + (M_y / M_cy) ≤ 1.0。'
        ],
        glossary: [
          ['L_E', '有效長度（mm），題目畀嘅柱高 L (m) 記得 × 1000 轉 mm！'],
          ['r_x / r_y', '迴轉半徑（cm，查表記得 × 10 轉 mm！），r_y 通常最細最關鍵'],
          ['λ', '細長比 = L_E / r（無單位，常見 40 ~ 140）'],
          ['p_c', '抗壓強度（N/mm²），由 λ 同 p_y 查 Table 8.7/8.8 線性內插得出'],
          ['P_c', '鋼柱抗壓承載力 = A_g × p_c × 10⁻¹（若 A_g 用 cm²，答案為 kN）'],
          ['UC (交互比)', '壓彎組合使用率，必須 ≤ 1.0 先算合格（PASS）']
        ],
        calcOrder: '按 [Prog] [3] [EXE] → 順序輸入 p_y, A_g (cm²), Z_x, S_x 等表列數字，再輸入 L_E (m) 與 r_y (cm) 得出 λ，查表內插 p_c 後完成交互驗算。',
        traps: [
          '⚠️ 查型鋼表時 r_y 單位係 cm，而 L_E 題目多數畀 m，計 λ = L_E / r_y 必須統一成 mm（L_E×1000 ÷ (r_y×10) = L_E×100 ÷ r_y）！',
          '⚠️ UC 鋼柱嘅挫屈曲線 x-x 軸同 y-y 軸唔同（常見 x-x 用曲線 b、y-y 用曲線 c），千祈唔好查錯表！',
          '⚠️ 內插 p_c 時留意：λ 越大，p_c 越細（負斜率），計出嘅 p_c 一定介乎上下兩行數字之間。'
        ],
        levels: [
          '💡 思路方向：先統一單位求最大細長比 λ → 判斷挫屈曲線（a/b/c/d）→ 查表線性內插 p_c → 算 P_c = A_g p_c → 若有偏心或彎矩則加做交互公式 ≤ 1.0。',
          '📐 核心公式：λ = L_E / r；內插 p_c = p_1 - (λ - λ_1)/(λ_2 - λ_1)·(p_1 - p_2)；P_c = A_g · p_c；F_c/P_c + m_LT M_x/M_b + m_y M_y/p_y Z_y ≤ 1.0。',
          '✅ 合理範圍自檢：p_c 永遠細過或等於 p_y；λ 約 80~100 時 p_c 多落在 120~180 N/mm² 之間；若計出 p_c > p_y 一定係內插正負號搞反！'
        ]
      },
      bq4: {
        badge: 'BQ.4 無側向支承鋼梁 LTB 側向扭轉挫屈',
        prog: 'Prog 4（鋼梁 LTB 防呆一條龍）',
        steps: [
          '① 先劃出無側向支承段（例如 AB、BC 或懸臂段），計出該段最大彎矩 M_x 同各四分點彎矩 M_2, M_3, M_4（用來算等效均勻彎矩係數 m_LT）。',
          '② 計等效細長比 λ_LT = u · v · λ · √β_w（其中 λ = L_E / r_y，由 λ/x 查表得 v）。',
          '③ 用 λ_LT 同 p_y 查 Table 8.3(a) 線性內插出彎曲強度 p_b，再算 M_b = p_b · S_x，最後驗證 m_LT · M_x ≤ M_b！'
        ],
        glossary: [
          ['LTB', 'Lateral-Torsional Buckling 側向扭轉挫屈（受壓翼緣打橫扭曲）'],
          ['L_E', '受壓翼緣無側向約束段嘅有效長度（懸臂梁要特別查係數！）'],
          ['u / x', '型鋼表嘅屈曲參數 u（約 0.87~0.90）同扭轉指數 x'],
          ['v', '細長比係數，由 λ/x 查表得出（約 0.75~1.00）'],
          ['m_LT', '等效均勻彎矩係數（≤ 1.0），彎矩唔均勻時可以幫手「慳力」'],
          ['p_b / M_b', 'LTB 抗彎強度（N/mm²）與抗彎承載力 M_b = p_b · S_x（kNm）']
        ],
        calcOrder: '按 [Prog] [4] [EXE] → 依型鋼表由左至右輸入 r_y, u, x, S_x, L_E，程式自動輸出 λ、λ/x 與 λ_LT，再配合頁內「表 8.3(a) 三步查表卡」內插 p_b。',
        traps: [
          '⚠️ 唔好漏計 m_LT（或唔好把 m_LT 乘錯去 M_b 嗰邊！）：正確驗算係 m_LT × M_x ≤ M_b（即 M_x ≤ M_b / m_LT）。',
          '⚠️ λ_LT 查 Table 8.3(a) 時，表入面每行間距係 5（例如 100 同 105），內插分母係 5，唔係 10！',
          '⚠️ 懸臂段（Cantilever）嘅有效長度 L_E 唔一定等於 1.0 L，要按支承與頂載情況查表（常見 0.8L、1.0L 或 2.5L）。'
        ],
        levels: [
          '💡 思路方向：先做 Step 1 靜力學搵各段彎矩與 m_LT → Step 2 算 λ = L_E/r_y 與 λ_LT = u·v·λ → Step 3 查 Table 8.3(a) 內插 p_b → Step 4 核對 m_LT·M_x ≤ M_b = p_b·S_x。',
          '📐 核心公式：λ = L_E / r_y；λ_LT = u · v · λ · √β_w；M_b = p_b · S_x × 10⁻³ (kNm)；驗算 m_LT · M_x ≤ M_b 且 M_x ≤ M_c。',
          '✅ 合理範圍自檢：p_b 永遠 ≤ p_y；λ_LT 介乎 60~120 時 p_b 多在 100~220 N/mm²；m_LT 永遠 ≤ 1.0（若計出 > 1.0 必取 1.0）。'
        ]
      }
    },
    con4342: {
      '1': {
        badge: 'Q1(b) 擋土牆土壓力與穩定性',
        prog: 'Prog 1（擋土牆土壓）',
        steps: [
          '① 先劃出牆背分層土圖：睇清楚地下水位（GWT）喺邊個深度，水位以上用容重 γ，水位以下一律轉有效容重 γ\' = γ_sat - 9.81！',
          '② 計主動土壓係數 K_a = (1 - sin φ\')/(1 + sin φ\')，再逐層算水平有效土壓 σ\'_h = K_a · σ\'_v（若有黏聚力 c\' 記得減 2 c\' √K_a），水位以下另加水壓 u = 9.81 h_w。',
          '③ 把各三角形／梯形壓力面積相加得總推力 P_a，對牆趾（Toe）取矩驗算抗滑移 FoS_slide（≥ 1.5）同抗傾覆 FoS_overturn（≥ 2.0）。'
        ],
        glossary: [
          ['K_a / K_p', '主動土壓係數 / 被動土壓係數（Rankine: tan²(45° ∓ φ\'/2)）'],
          ['γ\'', '有效（浮）容重 = γ_sat - γ_w（γ_w = 9.81 kN/m³）'],
          ['q (Surcharge)', '地面超載（kPa），會全程加上垂直應力，水平增加 K_a·q'],
          ['u', '靜水壓力 = 9.81 × h_w（水壓唔乘 K_a！直接水平作用）'],
          ['FoS_slide', '抗滑移安全係數 = 抗滑力 / 總水平推力（常見要求 ≥ 1.5）'],
          ['FoS_overturn', '抗傾覆安全係數 = 穩定彎矩 M_R / 傾覆彎矩 M_O（常見 ≥ 2.0）']
        ],
        calcOrder: '按 [Prog] [1] [EXE] → 依序輸入土層參數 φ\', γ, H, q, 水深等（留意計數機需設為 D 角度模式！）。',
        traps: [
          '⚠️ 最常見致命錯：把靜水壓力 u 乘咗 K_a！水壓係各向同性，永遠係 u = 9.81 h_w，絕唔乘 K_a！',
          '⚠️ 三角形壓力作用點喺底起 H/3，矩形壓力（例如超載 q）作用點喺 H/2，取矩力臂唔好搞混！',
          '⚠️ 計算機必須確認 LCD 顯示「D」（Degree），若誤設為「R」（Radian）成條 sin φ\' 會全錯。'
        ],
        levels: [
          '💡 思路方向：先計 K_a → 逐層列「深度 z → σ\'_v → σ\'_h → u」表 → 算各塊面積（力）同重心高度（力臂）→ 核對滑移與傾覆 FoS。',
          '📐 核心公式：K_a = (1 - sin φ\')/(1 + sin φ\')；σ\'_h = K_a(q + Σγ\'h) - 2c\'√K_a；u = 9.81 h_w；M = F × y_arm。',
          '✅ 合理範圍自檢：φ\' = 30° 時 K_a 必然等於 1/3 ≈ 0.333；一般擋土牆抗滑 FoS 約 1.3~2.5、抗傾覆約 2.0~4.0。'
        ]
      },
      '2': {
        badge: 'Q2 邊坡穩定分析（無限邊坡 / 條分法）',
        prog: 'Prog 2（邊坡穩定）',
        steps: [
          '① 先分辨係「無限邊坡（Infinite Slope，有坡角 β、滑面深度 z、滲流）」定「圓弧條分法（Method of Slices，有每條寬度 b、高度 h、底角 α）」。',
          '② 無限邊坡：先認清有冇平行坡面滲流（Seepage），有滲流時孔壓 u = γ_w · z · cos²β，會大幅拉低安全係數 FoS！',
          '③ 條分法：逐條計重量 W = γ b h、法向分力 W cos α、孔壓 U = u·l、切向滑動力 W sin α，最後 Σ抗剪力 ÷ Σ滑動力 = FoS。'
        ],
        glossary: [
          ['β / α', '邊坡傾角 / 條塊底面傾角（度 °）'],
          ['c\' / φ\'', '有效黏聚力 (kPa) 與有效內摩擦角 (°)'],
          ['r_u', '孔隙水壓比 = u / (γ z)，常用於簡化條分法計算'],
          ['W', '單一土條重量 = γ · b · h（kN/m）'],
          ['FoS', '安全係數 = 抗剪強度 / 下滑剪應力（一般要求 ≥ 1.4）']
        ],
        calcOrder: '按 [Prog] [2] [EXE] → 輸入坡角、c\', φ\', γ 與水壓／條塊參數，留意程式會提示每條數據輸入順序。',
        traps: [
          '⚠️ 平行坡面滲流時，水壓係 u = γ_w · h_w · cos²β（唔係單純 γ_w · h_w），漏咗 cos²β 會計細 FoS！',
          '⚠️ 條分法若出現「坡趾反傾條塊」，其底角 α 係負數，sin α 會幫手抗滑（負滑動力），記得帶負號！',
          '⚠️ c\' 單位係 kPa，若邊長用 m、容重用 kN/m³，所有力都係 kN/m，唔使再轉單位。'
        ],
        levels: [
          '💡 思路方向：先寫出總下滑力（重力切向分量）→ 再寫出有效法向力（扣去水壓 u）→ 套用 Mohr-Coulomb τ_f = c\' + σ\' tan φ\' 求 FoS。',
          '📐 核心公式：無限邊坡乾土 FoS = c\'/(γz sinβ cosβ) + tanφ\'/tanβ；滿水滲流時第二項變 (γ\'/γ_sat)·(tanφ\'/tanβ)。',
          '✅ 合理範圍自檢：乾無黏性土（c\'=0）只要 φ\' > β 就穩定（FoS > 1）；滿水滲流大約會令摩擦項跌接近一半！'
        ]
      },
      '3': {
        badge: 'Q4 淺基礎承載力（Terzaghi / Meyerhof / Brinch Hansen）',
        prog: 'Prog 3（淺基礎承載力）',
        steps: [
          '① 先確定基礎形狀（條形 Strip / 方形 Square / 圓形 Circular / 矩形 B×L）同埋置深度 D_f、地下水位位置。',
          '② 按 φ\' 查表攞承載力係數 N_c, N_q, N_γ（同形狀係數 s_c, s_q, s_γ），留意水位喺基礎底以上定以下（會影響 q 同 γ 嗰項！）。',
          '③ 計極限承載力 q_u → 扣埋深覆土得淨極限 q_net,u = q_u - γ D_f → 除以安全係數 FoS（常用 3）→ 加回 γ D_f 得容許總承載力 q_a！'
        ],
        glossary: [
          ['B / L / D_f', '基礎寬度 / 長度 / 埋置深度（m）'],
          ['N_c, N_q, N_γ', '承載力係數（僅取決於內摩擦角 φ\'）'],
          ['q = γ D_f', '基礎底面水平嘅有效覆土超載（kPa）'],
          ['q_u / q_net,u', '極限總承載力 / 淨極限承載力（q_u - γ D_f）'],
          ['q_a / Q_all', '容許承載力 (kPa) 與容許總荷載 Q_all = q_a × B × L (kN)']
        ],
        calcOrder: '按 [Prog] [3] [EXE] → 輸入 c\', φ\', γ, D_f, B, L 與 FoS，程式一次輸出 q_u、q_net,u 與容許荷載。',
        traps: [
          '⚠️ 最常見錯法：直接把 q_u ÷ FoS 當容許承載力！標準做法係 q_a = (q_u - γ D_f) / FoS + γ D_f（先減覆土，除完 FoS 再加返！）。',
          '⚠️ 若地下水位喺基礎底（D_f 處），第二項 q 仍用乾容重 γ，但第三項 0.5 γ B N_γ 要轉有效容重 γ\'！',
          '⚠️ 不排水黏土（φ_u = 0）時 N_c = 5.14（或 Terzaghi 5.7）、N_q = 1、N_γ = 0，千祈唔好亂代入其他數字。'
        ],
        levels: [
          '💡 思路方向：先辨認排水條件（c\', φ\' 定 c_u, φ=0）→ 檢查水位影響邊一項 → 算 q_u → 做淨承載力折減求 q_a 與 Q_all。',
          '📐 核心公式：q_u = c\' N_c s_c + q N_q s_q + 0.5 γ B N_γ s_γ；q_a = (q_u - γ D_f)/FoS + γ D_f；Q_all = q_a × A。',
          '✅ 合理範圍自檢：一般砂土或硬黏土淺基礎 q_a 常落在 150 ~ 600 kPa；若計出 > 5000 kPa 多數係係數或水位搞錯。'
        ]
      },
      '4': {
        badge: 'Q5 樁基礎單樁與群樁承載力',
        prog: 'Prog 4（樁基礎承載力）',
        steps: [
          '① 先分清係黏土（α 法，不排水剪力強度 c_u）定砂土（β 法 / SPT N 值法），並睇清楚樁係圓形（周長 πD、面積 πD²/4）定方形（4B、B²）。',
          '② 分開計「樁側摩阻力 Q_s = Σ(f_s · A_s)」同「樁端承載力 Q_b = q_b · A_b」，再相加得單樁極限承載力 Q_u = Q_s + Q_b。',
          '③ 最後按題目要求除以安全係數（總 FoS 或分項 FoS_s / FoS_b）得容許承載力 Q_a；群樁則額外檢核「單樁 × n × 效率 η」同「塊體破壞 Block Failure」取細值！'
        ],
        glossary: [
          ['Q_s / Q_b', '樁側摩阻力 (kN) 與樁端承載力 (kN)'],
          ['α', '黏土樁側黏著係數（0.4 ~ 1.0），f_s = α · c_u'],
          ['N_c = 9', '深基礎黏土樁端承載力係數，q_b = 9 · c_u'],
          ['K_s / δ', '砂土側壓力係數與樁土界面摩擦角，f_s = K_s σ\'_v tan δ'],
          ['Block Failure', '群樁整體塊體破壞檢核，特別喺軟黏土細樁距時最關鍵']
        ],
        calcOrder: '按 [Prog] [4] [EXE] → 輸入樁徑 D、各土層厚度 L、c_u/α 或 σ\'_v/β 與樁端參數，自動彙總 Q_s、Q_b 與 Q_a。',
        traps: [
          '⚠️ 砂土計算樁側摩阻力時，垂直有效應力 σ\'_v 喺「臨界深度 z_c（常為 15D~20D）」之後唔再增加，記得睇題目有冇限制！',
          '⚠️ 樁側面積係周長 × 層厚（π·D·L），樁端面積係截面面積（π·D²/4），千祈唔好將兩個公式對調！',
          '⚠️ 負摩阻力（Negative Skin Friction，軟土下沉時）係「向下拉」嘅額外荷載，要從容許承載力扣減！'
        ],
        levels: [
          '💡 思路方向：先畫土層剖面標出樁長 L 與各層參數 → 逐層算 Q_s → 算樁端 Q_b → 求 Q_u = Q_s + Q_b → 套用 FoS（及群樁檢核）。',
          '📐 核心公式：黏土 Q_s = Σ(α c_u π D L_i)、Q_b = 9 c_u (π D²/4)；砂土 f_s = K_s σ\'_v,avg tan δ、q_b = σ\'_vb N_q。',
          '✅ 合理範圍自檢：單支 600mm~1000mm 鑽孔樁容許承載力多落在 800 ~ 4000 kN；若計出 50 kN 多數漏咗 π 或搞錯 D 與 r。'
        ]
      },
      '5': {
        badge: "Q1(a) 三軸試驗 p'-q' 應力路徑分析",
        prog: "Prog 5（三軸 p'-q'）",
        steps: [
          '① 先睇試驗係 CU（固結不排水，有量孔隙水壓 u）定 CD（固結排水，u = 0）；題目通常畀圍壓 σ_3、軸差應力 Δσ_d 同孔壓 u。',
          '② 逐組試樣計有效主應力：σ\'_3 = σ_3 - u，σ\'_1 = σ\'_3 + Δσ_d；再計 MIT 座標 p\' = (σ\'_1 + σ\'_3)/2、q\' = (σ\'_1 - σ\'_3)/2（= Δσ_d / 2）。',
          '③ 用線性回歸搵 K_f 線斜率 tan α\' 同截距 a\'，最後轉回 Mohr-Coulomb 參數：sin φ\' = tan α\'、c\' = a\' / cos φ\'！'
        ],
        glossary: [
          ['σ_3 / Δσ_d', '圍壓（Cell Pressure）與軸差應力（Deviator Stress = σ_1 - σ_3）'],
          ['u', '破壞時嘅孔隙水壓力（kPa），有效應力必先減 u'],
          ['p\' / q\'', '平均有效主應力 (σ\'_1+σ\'_3)/2 與最大剪應力 (σ\'_1-σ\'_3)/2'],
          ['α\' / a\'', 'p\'-q\' 圖中 K_f 破壞線嘅傾角（斜率 = tan α\'）與縱軸截距'],
          ['c\' / φ\'', '最終要交嘅有效剪力強度參數：sin φ\' = tan α\'、c\' = a\'/cos φ\'']
        ],
        calcOrder: '按 [Prog] [5] [EXE] → 輸入多組試樣嘅 (σ_3, Δσ_d, u)，自動計算每組 (p\', q\') 並回歸出 tan α\', a\', φ\' 與 c\'！',
        traps: [
          '⚠️ 最易犯錯：直接把 p\'-q\' 圖嘅斜率當成 tan φ\'！記住：p\'-q\' 線斜率係 sin φ\'（唔係 tan φ\'），截距係 c\' cos φ\'（唔係 c\'）！',
          '⚠️ σ_1 = σ_3 + Δσ_d（係加軸差應力，唔係直接把 Δσ_d 當 σ_1！）。',
          '⚠️ 畫 p\'-q\' 圖時 X 軸同 Y 軸比例尺建議清晰標註，交卷前可在練習模式開「參考回歸線」對數！'
        ],
        levels: [
          '💡 思路方向：每組數據先扣 u 變有效應力 → 計 (p\', q\') → 搵最佳擬合直線 q\' = a\' + p\'·tan α\' → 換算成 φ\' = sin⁻¹(tan α\') 與 c\' = a\'/cos φ\'。',
          '📐 核心公式：p\' = σ\'_3 + Δσ_d/2；q\' = Δσ_d/2；sin φ\' = m（斜率）；c\' = b / cos φ\'（b 為截距）。',
          '✅ 合理範圍自檢：有效內摩擦角 φ\' 一般在 20° ~ 40° 之間，所以斜率 m = sin φ\' 一定介乎 0.34 ~ 0.64！若 m > 1 一定係計錯！'
        ]
      },
      '6': {
        badge: 'Q3(a) 一維固結試驗（c_v / m_v / k）',
        prog: 'Prog 6（固結試驗）',
        steps: [
          '① 先確定係用「時間平方根法（Taylor √t 法，搵 t_90，T_v = 0.848）」定「時間對數法（Casagrande log t 法，搵 t_50，T_v = 0.197）」。',
          '② 最關鍵：睇清楚試樣係「雙面排水（d = H/2）」定「單面排水（d = H）」，H 要用該級荷載嘅平均高度 H_avg！',
          '③ 計 c_v = T_v · d² / t，再由體積壓縮係數 m_v = (Δe / (1 + e_0)) / Δσ\' 推算滲透係數 k = c_v · m_v · γ_w。'
        ],
        glossary: [
          ['d (H_dr)', '最長排水路徑：雙面排水 = H/2；單面排水 = H'],
          ['T_v', '時間因數：U=50% 時 0.197；U=90% 時 0.848'],
          ['c_v', '固結係數（m²/year 或 mm²/min），決定沉降快慢'],
          ['m_v', '體積壓縮係數（m²/MN 或 kPa⁻¹），決定最終沉降量'],
          ['k', '滲透係數（m/s）= c_v · m_v · γ_w（留意秒與年嘅換算！）']
        ],
        calcOrder: '按 [Prog] [6] [EXE] → 輸入試樣高度 H、排水面數、t_50 或 t_90 及壓力增量 Δσ\'，自動換算 c_v (m²/yr) 與 k (m/s)。',
        traps: [
          '⚠️ 單位換算陷阱最大！1 year = 365.25 × 24 × 3600 ≈ 3.15576 × 10⁷ s；1 m²/MN = 10⁻³ m²/kN，漏咗 10⁻³ 會差一千倍！',
          '⚠️ 雙面排水唔好忘記 d = H/2，d² 會差足 4 倍！',
          '⚠️ t_90 係從 √t 圖讀出 √t_90 再平方（(√t_90)²），唔好直接把橫軸讀數當 t_90！'
        ],
        levels: [
          '💡 思路方向：先搵排水路徑 d → 由 t_50 或 t_90 計 c_v → 統一轉成 SI 單位（m, s, kN）→ 計 m_v → 相乘 γ_w (=9.81) 得 k。',
          '📐 核心公式：c_v = T_v d² / t；m_v = ΔH / (H_0 · Δσ\')；k = c_v · m_v · γ_w。',
          '✅ 合理範圍自檢：黏土 c_v 常在 0.5 ~ 15 m²/year；滲透係數 k 常在 10⁻¹¹ ~ 10⁻⁸ m/s 之間。'
        ]
      },
      '7': {
        badge: 'Q3(b) 基礎最終沉降與時間沉降',
        prog: 'Prog 7（基礎沉降）',
        steps: [
          '① 先判斷地基黏土層係「正常固結（NC，σ\'_v0 = σ\'_p）」定「超固結（OC，σ\'_v0 < σ\'_p）」：OC 土若加載後超過 σ\'_p 要拆兩段計（C_r 段 + C_c 段）！',
          '② 計黏土層中點嘅原有有效應力 σ\'_v0 同附加應力 Δσ（常見 2:1 應力擴散法 Δσ = Q / ((B+z)(L+z))）。',
          '③ 計最終固結沉降 S_c，再配合 T_v = c_v t / d² 查平均固結度 U，得出 t 年後沉降 S_t = U · S_c！'
        ],
        glossary: [
          ['C_c / C_r', '壓縮指數 / 再壓縮指數（OC 段斜率，約為 C_c 嘅 1/5~1/10）'],
          ['e_0', '黏土層初始孔隙比'],
          ['σ\'_p (OCR)', '前期固結壓力（超固結比 OCR = σ\'_p / σ\'_v0）'],
          ['Δσ', '基礎荷載傳至黏土層中點嘅附加應力（kPa）'],
          ['U (%)', 't 時間後完成嘅固結百分比，S_t = U × S_c']
        ],
        calcOrder: '按 [Prog] [7] [EXE] → 輸入 H, e_0, C_c, C_r, σ\'_v0, σ\'_p, Δσ，自動判斷 NC/OC 分段並計出 S_c (mm) 與 t 年沉降。',
        traps: [
          '⚠️ 計算對數時要用常用對數 log₁₀（計數機按 [log]），唔好用自然對數 [ln]！',
          '⚠️ 判斷地層係「單面排水（下層不透水岩層）」定「雙面排水（上下都係砂層）」會令 t 差 4 倍！',
          '⚠️ 最終答案多數要求 mm，如果層厚 H 用 m 計，最後記得 × 1000 轉 mm！'
        ],
        levels: [
          '💡 思路方向：先計黏土中點 σ\'_v0 與 Δσ → 比較 (σ\'_v0 + Δσ) 同 σ\'_p 決定用一條定兩條 log 公式 → 算最終沉降 S_c → 用 T_v 算任意時間沉降。',
          '📐 核心公式：NC: S_c = [C_c H / (1+e_0)] log₁₀((σ\'_v0+Δσ)/σ\'_v0)；OC 跨界先用 C_r 到 σ\'_p 再用 C_c 到 σ\'_v0+Δσ；U<60% 時 T_v ≈ (π/4)U²。',
          '✅ 合理範圍自檢：一般軟黏土基礎固結沉降多在 30 ~ 250 mm；若計出 0.08 mm 多數係漏咗 ×1000 轉 mm！'
        ]
      }
    },
    con4388: {
      '1': {
        badge: 'B1 交通增長預測與時空圖（Time-Space）',
        prog: 'Prog 1（交通增長與時空圖）',
        steps: [
          '① 先睇題目畀嘅係年增長率 r (%) 定已知兩年流量，用複利公式 Q_n = Q_0 (1 + r)^n 預測設計年交通量（AADT / 設計小時流量）。',
          '② 若涉及車流三參數（流量 q、速度 v、密度 k），記死黃金三角：q = k × v（留意單位必須統一：veh/h = veh/km × km/h）！',
          '③ 若涉及排隊／時空圖／衝擊波（Shockwave），先畫出到達率 λ 同放行率 μ，再計衝擊波速度 w = (q_2 - q_1)/(k_2 - k_1)。'
        ],
        glossary: [
          ['AADT', '年平均每日交通量（veh/day）'],
          ['r / n', '年均複合增長率（小數，例如 3% = 0.03）與年數'],
          ['q / v / k', '流量 (veh/h)、空間平均速度 (km/h)、密度 (veh/km)'],
          ['PHF', '高峰小時係數 = 高峰小時流量 / (4 × 最高 15 分鐘流量)'],
          ['PCU', '標準小客車當量（私家車=1，重型貨車／巴士 > 1）']
        ],
        calcOrder: '按 [Prog] [1] [EXE] → 輸入基年流量 Q_0、增長率 r (%)、年數 n 或車流參數，直接輸出預測流量與累計總量。',
        traps: [
          '⚠️ 增長率 r = 3.5% 入公式係 0.035（唔係 3.5！），(1 + 3.5)^10 會計出天文數字！',
          '⚠️ 留意「單向」定「雙向（Two-way）」流量，同埋有冇需要乘方向分佈係數 D 或車道係數！',
          '⚠️ 車流速度單位若畀 m/s 要 × 3.6 轉 km/h 先可以同 veh/km 相乘得 veh/h。'
        ],
        levels: [
          '💡 思路方向：先統一時間與車輛單位（轉成 veh/h 或 pcu/h）→ 用複利公式推算目標年 → 再核對容量或排隊消散時間。',
          '📐 核心公式：Q_n = Q_0 (1 + r)^n；q = k · v；累計設計期流量（幾何級數）= 365 · Q_0 · [(1+r)^n - 1] / r。',
          '✅ 合理範圍自檢：單條行車線飽和容量約 1800 ~ 2200 pcu/h；若計出每小時 50,000 架車一定係漏除車道數或搞錯單位！'
        ]
      },
      '2': {
        badge: 'B2 停車視距（SSD）與豎曲線設計',
        prog: 'Prog 2（視距與豎曲線）',
        steps: [
          '① 先計停車視距 SSD = 反應距離 (0.278 V t) + 煞車距離 V² / (254 (f ± G))，上坡取 +G、下坡取 -G（下坡最長最危險！）。',
          '② 計前後坡度代數差 A = |g_1 - g_2|（留意上坡正、下坡負！例如 +3% 接 -2% 係 A = |3 - (-2)| = 5%，唔係 1%！）。',
          '③ 按題目係凸形曲線（Crest）定凹形曲線（Sag）計最小曲線長度 L = K · A（或按 S < L / S > L 準確公式），最後計起點 PVC、終點 PVT 與高點／低點樁號及高程！'
        ],
        glossary: [
          ['SSD', '停車視距 Stopping Sight Distance（m）'],
          ['g_1 / g_2', '進坡與出坡百分率（%），上坡 (+)、下坡 (-)'],
          ['A', '坡度代數差 = |g_1 - g_2|（%），決定曲線轉折幅度'],
          ['K', '每改變 1% 坡度所需嘅水平曲線長度（m/%），L = K · A'],
          ['PVI / PVC / PVT', '變坡交點 / 豎曲線起點 / 豎曲線終點'],
          ['Offset y', '切線偏距 y = (A / 200L) · x²（x 由 PVC 起計）']
        ],
        calcOrder: '按 [Prog] [2] [EXE] → 輸入設計車速 V (km/h)、g_1 (%)、g_2 (%)、PVI 樁號與高程，自動輸出 A、L、PVC/PVT 與極值點高程！',
        traps: [
          '⚠️ 坡度正負號係頭號殺手：+4% 轉 -3% 嘅代數差 A = 7%（唔係 1%！），切記帶正負號相減！',
          '⚠️ 搵高點（Crest）或低點（Sag）位置：x_ext = |g_1| · L / A（只在 g_1 與 g_2 異號時存在於曲線內！）。',
          '⚠️ 凹形曲線（Sag）與凸形曲線（Crest）高程加減方向相反：凸形曲線低於切線（減 y），凹形曲線高於切線（加 y）！'
        ],
        levels: [
          '💡 思路方向：先計 A = |g_1 - g_2| → 求最小曲線長 L（檢查 S < L 定 S > L）→ 推算 PVC = PVI - L/2 與 PVT = PVI + L/2 → 用拋物線公式計任意點高程。',
          '📐 核心公式：SSD = 0.278Vt + V²/(254(f±G))；L = KA；RL(x) = RL_PVC + (g_1/100)x + ((g_2 - g_1)/(200L))x²。',
          '✅ 合理範圍自檢：時速 70~80 km/h 停車視距約 100~140 m；高點／低點高程一定介乎 PVC/PVT 同 PVI 高程之間！'
        ]
      },
      '3': {
        badge: 'B3 路面設計（RD/GN042 與標準軸次 msa）',
        prog: 'Prog 3（路面設計 RD/GN042）',
        steps: [
          '① 先從交通數據抽取出「商用車輛（CV，Commercial Vehicles）」嘅單向每日流量，唔好把私家車直接計入軸次！',
          '② 計設計壽命（常為 20 年或 40 年）嘅累計標準軸次 T（單位：msa，百萬標準軸次）= 365 × CV_0 × G_f × EF × 10⁻⁶。',
          '③ 用路基 CBR (%) 與累計軸次 T (msa) 查香港路政署 RD/GN042 圖表，決定底基層（Sub-base）、基層（Roadbase）同面層（Surfacing）厚度！'
        ],
        glossary: [
          ['CV', '商用車輛 Commercial Vehicles（> 1.5 噸重車，破壞路面主力）'],
          ['EF (Wear Factor)', '車輛破壞係數（每架商用車相當於幾多個 80 kN 標準軸）'],
          ['msa', 'Million Standard Axles（百萬標準軸次，1 msa = 10⁶ 個 80 kN 軸）'],
          ['CBR (%)', '加州承載比，量度路基土壤強度（越低就需要越厚 Sub-base）'],
          ['RD/GN042', '香港路政署路面設計指引（Guidance Notes on Pavement Design）']
        ],
        calcOrder: '按 [Prog] [3] [EXE] → 輸入首年商用車流量、年增長率 r、設計年期 n 與 EF，直接得出累計 msa！',
        traps: [
          '⚠️ 忘記除 10⁶！msa 係「百萬」標準軸次，如果計出 25,000,000 標準軸，寫落去係 25 msa！',
          '⚠️ 注意題目畀嘅係「雙向 AADT」定「單向設計行車道商用車」，多數要先乘商用車百分比 %CV、方向係數（0.5）同車道係數！',
          '⚠️ 路基 CBR < 2% 時通常需要設 Capping Layer（改善層），唔可以直接淨鋪薄 Sub-base。'
        ],
        levels: [
          '💡 思路方向：雙向總流量 → 轉單向慢線商用車 CV_0 → 乘累計增長因子 [(1+r)^n - 1]/r → 乘 365 同 EF → 除 10⁶ 得 msa → 查 RD/GN042 厚度。',
          '📐 核心公式：T (msa) = 365 × CV_0 × [(1+r)^n - 1]/r × EF × 10⁻⁶；四次方定律 EF = (W / 80)⁴。',
          '✅ 合理範圍自檢：香港市區主幹道設計軸次常見 5 ~ 80 msa；一般瀝青總厚度多在 200 ~ 400 mm 之間。'
        ]
      },
      '4': {
        badge: 'B4 排水管流量計算（合理化公式 / Manning / Colebrook）',
        prog: 'Prog 4（排水管流量）',
        steps: [
          '① 先分清兩大步：第一步係計「設計暴雨徑流量 Q_p」（水有幾多要排），常用合理化公式 Q_p = C · i · A / 3600（或單位換算後 m³/s）。',
          '② 第二步係計「管道滿管排水能力 Q_cap」（條喉排到幾多），用 Manning 公式 v = (1/n) R^(2/3) S^(1/2) 與 Q = A_pipe · v。',
          '③ 最後一定要做雙重驗算：排水量 Q_cap ≥ Q_p（唔水浸），同埋流速 v 符合自淨與防沖刷限制（香港 DSD 常見 0.75 ~ 1.0 m/s ≤ v ≤ 3.0 ~ 6.0 m/s）！'
        ],
        glossary: [
          ['C', '徑流係數（無單位，0~1；瀝青／混凝土路面約 0.85~0.95，草地約 0.2~0.3）'],
          ['i', '設計降雨強度（mm/hr），隨重現期 T 同集流時間 t_c 變化'],
          ['R (水力半徑)', 'A / P；圓管滿管或半滿管時恆等於 D / 4！'],
          ['S', '管底坡度（無單位，例如 1:100 = 0.01，唔好代入 100！）'],
          ['n', 'Manning 粗糙係數（混凝土管常用 0.013，膠管約 0.010）']
        ],
        calcOrder: '按 [Prog] [4] [EXE] → 輸入管徑 D (mm 或 m 依提示)、坡度 S、Manning n，即出滿管流速 v (m/s) 與流量 Q (m³/s)。',
        traps: [
          '⚠️ 合理化公式單位最易錯：當 A 用公頃 (ha)、i 用 mm/hr 時，Q (m³/s) = C · i · A / 360；當 A 用 m²、i 用 mm/hr 時，要除 3,600,000！',
          '⚠️ 坡度 1 in 200 係 S = 1/200 = 0.005（唔係 200！），管徑 600mm 係 D = 0.6 m！',
          '⚠️ 圓管滿管時水力半徑 R = D/4（唔係 D/2！D/2 係幾何半徑，水力半徑係面積除以濕周 (πD²/4)/(πD) = D/4）。'
        ],
        levels: [
          '💡 思路方向：先統一 SI 單位（m, s）計暴雨入流 Q_p → 算滿管幾何 A = πD²/4 與 R = D/4 → 用 Manning 公式計 v 與 Q_cap → 核對 Q_cap ≥ Q_p 及流速上下限。',
          '📐 核心公式：Q_p = C·i·A / 360（A: ha, i: mm/hr）；v = (1/n)·(D/4)^(2/3)·S^(1/2)；Q_cap = (πD²/4)·v。',
          '✅ 合理範圍自檢：常見 450~900 mm 雨水管滿管流速多在 1.0 ~ 4.0 m/s；若計出 25 m/s 或 0.01 m/s 必係坡度或管徑單位搞錯！'
        ]
      }
    }
  };

  function injectStyles() {
    if (document.getElementById('ive-paper-hints-css')) return;
    const style = document.createElement('style');
    style.id = 'ive-paper-hints-css';
    style.textContent = `
      /* ===== Beginner Coach Card (Practice Mode Only) ===== */
      main.workspace > #iveBeginnerCoach,
      main.workspace > #ivePaperSheetHeader {
        grid-column: 1 / -1;
      }
      main.workspace > #iveBeginnerCoach {
        margin-bottom: 0;
      }
      #iveBeginnerCoach {
        margin: 0 0 14px 0;
        border-radius: 14px;
        border: 1.5px solid #38bdf8;
        background: linear-gradient(180deg, #f0f9ff 0%, #ffffff 100%);
        color: #0f172a;
        box-shadow: 0 4px 14px rgba(14, 116, 144, 0.09);
        overflow: hidden;
        font-family: 'Noto Sans TC', system-ui, -apple-system, sans-serif;
      }
      body.dark-mode #iveBeginnerCoach,
      html.dark #iveBeginnerCoach {
        background: linear-gradient(180deg, #0c2233 0%, #0f172a 100%);
        border-color: #0284c7;
        color: #e2e8f0;
      }
      body.exam-mode #iveBeginnerCoach,
      body.ive-paper-mode #iveBeginnerCoach,
      #iveBeginnerCoach.ive-hidden {
        display: none !important;
      }
      .ive-bc-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 14px;
        background: rgba(14, 165, 233, 0.12);
        border-bottom: 1px solid rgba(14, 165, 233, 0.25);
      }
      .ive-bc-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13.5px;
        font-weight: 800;
        color: #0369a1;
      }
      body.dark-mode .ive-bc-title,
      html.dark .ive-bc-title { color: #7dd3fc; }
      .ive-bc-badge {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        background: #0284c7;
        color: #ffffff;
      }
      .ive-bc-toggle {
        border: 1px solid #0284c7;
        background: #ffffff;
        color: #0369a1;
        border-radius: 999px;
        padding: 3px 10px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      body.dark-mode .ive-bc-toggle,
      html.dark .ive-bc-toggle {
        background: #0f172a;
        color: #7dd3fc;
      }
      .ive-bc-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 10px 14px 6px;
      }
      .ive-bc-tab {
        border: 1px solid #bae6fd;
        background: #ffffff;
        color: #0369a1;
        border-radius: 8px;
        padding: 5px 10px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .ive-bc-tab.active {
        background: #0284c7;
        border-color: #0284c7;
        color: #ffffff;
        box-shadow: 0 2px 6px rgba(2, 132, 199, 0.25);
      }
      body.dark-mode .ive-bc-tab,
      html.dark .ive-bc-tab {
        background: #1e293b;
        border-color: #334155;
        color: #cbd5e1;
      }
      body.dark-mode .ive-bc-tab.active,
      html.dark .ive-bc-tab.active {
        background: #0284c7;
        color: #ffffff;
      }
      .ive-bc-body {
        padding: 8px 14px 12px;
        font-size: 12.8px;
        line-height: 1.65;
      }
      .ive-bc-list {
        margin: 0;
        padding-left: 18px;
      }
      .ive-bc-list li { margin-bottom: 5px; }
      .ive-bc-glossary {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 7px;
      }
      .ive-bc-gitem {
        background: rgba(241, 245, 249, 0.85);
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 6px 9px;
        font-size: 12px;
      }
      body.dark-mode .ive-bc-gitem,
      html.dark .ive-bc-gitem {
        background: rgba(30, 41, 59, 0.85);
        border-color: #334155;
      }
      .ive-bc-gterm {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-weight: 800;
        color: #0369a1;
        margin-right: 4px;
      }
      body.dark-mode .ive-bc-gterm,
      html.dark .ive-bc-gterm { color: #38bdf8; }
      .ive-bc-calcbox {
        background: #fefce8;
        border: 1px solid #fde047;
        color: #713f12;
        border-radius: 9px;
        padding: 8px 11px;
        font-weight: 600;
      }
      body.dark-mode .ive-bc-calcbox,
      html.dark .ive-bc-calcbox {
        background: rgba(113, 63, 18, 0.35);
        border-color: #ca8a04;
        color: #fef08a;
      }
      .ive-bc-trap {
        background: #fff1f2;
        border: 1px solid #fecdd3;
        color: #881337;
        border-radius: 8px;
        padding: 7px 10px;
        margin-bottom: 6px;
        font-weight: 600;
      }
      body.dark-mode .ive-bc-trap,
      html.dark .ive-bc-trap {
        background: rgba(136, 19, 55, 0.32);
        border-color: #be123c;
        color: #fecdd3;
      }
      .ive-bc-levels {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .ive-bc-level-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        align-self: flex-start;
        padding: 5px 11px;
        border-radius: 8px;
        border: 1px solid #0284c7;
        background: #e0f2fe;
        color: #0369a1;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .ive-bc-level-card {
        background: #f0fdf4;
        border: 1px solid #86efac;
        color: #14532d;
        border-radius: 8px;
        padding: 8px 11px;
        font-weight: 600;
      }
      body.dark-mode .ive-bc-level-card,
      html.dark .ive-bc-level-card {
        background: rgba(20, 83, 45, 0.35);
        border-color: #22c55e;
        color: #dcfce7;
      }

      /* ===== Exam Paper Mode (試卷模式: Authentic A4 Exam Layout) ===== */
      #ivePaperResumeBar {
        grid-column: 1 / -1;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin: 0 0 12px 0;
        padding: 10px 14px;
        border-radius: 10px;
        background: #0e1624;
        border: 1px solid rgba(16, 185, 129, 0.45);
        color: #f8fafc;
        font-size: 12.5px;
        font-weight: 700;
      }
      #ivePaperResumeBar .ive-pr-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      #ivePaperResumeBar .ive-pr-go {
        padding: 5px 12px;
        border-radius: 6px;
        border: 1px solid rgba(16, 185, 129, 0.6);
        background: #059669;
        color: #ffffff;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      #ivePaperResumeBar .ive-pr-dismiss {
        padding: 5px 10px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: #1a2230;
        color: #cbd5e1;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      #ivePaperSaveTag {
        font-size: 11px;
        font-weight: 700;
        color: #047857;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        border-radius: 6px;
        padding: 2px 8px;
        white-space: nowrap;
      }
      #ivePaperSheetHeader {
        display: none;
        background: #ffffff;
        color: #0f172a;
        border: 2px solid #0f172a;
        border-radius: 6px;
        padding: 16px 20px;
        margin: 0 auto 16px auto;
        max-width: 880px;
        box-shadow: 0 6px 22px rgba(15, 23, 42, 0.10);
        font-family: 'Noto Sans TC', 'Times New Roman', serif;
      }
      body.ive-paper-mode #ivePaperSheetHeader {
        display: block !important;
      }
      .ive-psh-top {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        border-bottom: 2px solid #0f172a;
        padding-bottom: 10px;
        margin-bottom: 10px;
      }
      .ive-psh-org {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #475569;
        text-transform: uppercase;
      }
      .ive-psh-title {
        font-size: 18px;
        font-weight: 900;
        color: #0f172a;
        margin: 2px 0;
      }
      .ive-psh-sub {
        font-size: 12px;
        color: #334155;
        font-weight: 600;
      }
      .ive-psh-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ive-psh-btn {
        border: 1.5px solid #0f172a;
        background: #f8fafc;
        color: #0f172a;
        border-radius: 7px;
        padding: 5px 11px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .ive-psh-btn.primary {
        background: #0f172a;
        color: #ffffff;
      }
      .ive-psh-meta {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 8px;
        margin-bottom: 10px;
        font-size: 12px;
      }
      .ive-psh-field {
        display: flex;
        align-items: center;
        gap: 6px;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        padding: 5px 9px;
      }
      .ive-psh-input {
        border: none;
        border-bottom: 1px dashed #64748b;
        background: transparent;
        font-size: 12px;
        font-weight: 700;
        color: #0f172a;
        width: 110px;
        outline: none;
      }
      .ive-psh-rules {
        font-size: 12px;
        line-height: 1.55;
        color: #334155;
        background: #f1f5f9;
        border-left: 4px solid #0f172a;
        padding: 7px 11px;
        border-radius: 4px;
      }

      /* Paper Mode Layout Transformation (Center A4 sheet, hide side calculator until popped) */
      body.ive-paper-mode {
        background: #e2e8f0 !important;
      }
      body.ive-paper-mode main.workspace {
        display: block !important;
        max-width: 900px !important;
        margin: 0 auto !important;
        padding: 14px 14px 84px !important;
      }
      body.ive-paper-mode main.workspace > aside.calc-column {
        display: none !important;
      }
      body.ive-paper-mode main.workspace > section.paper-card {
        max-width: 880px !important;
        margin: 0 auto !important;
        background: #ffffff !important;
        color: #0f172a !important;
        border: 1.5px solid #94a3b8 !important;
        border-radius: 6px !important;
        box-shadow: 0 8px 28px rgba(15, 23, 42, 0.12) !important;
        padding: 22px 24px !important;
      }
      body.ive-paper-mode #mainGrid,
      body.ive-paper-mode #mainWorkspace {
        display: block !important;
        max-width: 900px !important;
        margin: 0 auto !important;
        padding-bottom: 84px !important;
      }
      body.ive-paper-mode #mainGrid > aside,
      body.ive-paper-mode #mainWorkspace > aside {
        display: none !important;
      }
      body.ive-paper-mode #mainGrid > section,
      body.ive-paper-mode #mainWorkspace > section {
        max-width: 880px !important;
        margin: 0 auto !important;
      }
      /* Hide hints/spoilers in Paper Mode */
      body.ive-paper-mode #practiceGuideBox,
      body.ive-paper-mode .bq4-lookup-guide,
      body.ive-paper-mode .formula-hint,
      body.ive-paper-mode .practice-only {
        display: none !important;
      }

      /* When Calculator Drawer is opened inside Paper Mode */
      body.ive-paper-mode.ive-paper-calc-open main.workspace > aside.calc-column,
      body.ive-paper-mode.ive-paper-calc-open #mainGrid > aside,
      body.ive-paper-mode.ive-paper-calc-open #mainWorkspace > aside {
        display: flex !important;
        flex-direction: column !important;
        position: fixed !important;
        inset: 0 !important;
        z-index: 9990 !important;
        width: 100vw !important;
        max-width: 100vw !important;
        height: 100dvh !important;
        max-height: 100dvh !important;
        background: rgba(15, 23, 42, 0.94) !important;
        padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)) !important;
        overflow-y: auto !important;
        align-items: center !important;
        justify-content: flex-start !important;
      }
      body.ive-paper-mode.ive-paper-calc-open main.workspace > aside.calc-column > .calc-shell,
      body.ive-paper-mode.ive-paper-calc-open #mainGrid > aside > .calc-shell,
      body.ive-paper-mode.ive-paper-calc-open #mainWorkspace > aside > .calc-shell {
        width: 100% !important;
        max-width: 480px !important;
      }

      /* Floating Exam Hall Calculator Button */
      #ivePaperCalcFab {
        display: none;
        position: fixed;
        right: max(16px, env(safe-area-inset-right));
        bottom: max(18px, env(safe-area-inset-bottom));
        z-index: 9995;
        align-items: center;
        gap: 7px;
        padding: 11px 16px;
        border-radius: 999px;
        border: 2px solid #38bdf8;
        background: #0f172a;
        color: #f8fafc;
        font-size: 13.5px;
        font-weight: 800;
        box-shadow: 0 10px 24px rgba(15, 23, 42, 0.35);
        cursor: pointer;
        touch-action: manipulation;
      }
      body.ive-paper-mode #ivePaperCalcFab {
        display: inline-flex;
      }
      #ivePaperCalcFab:active { transform: scale(0.97); }

      /* Active highlight for Paper Mode button */
      #btnModePaper.ive-paper-active {
        background: #4f46e5 !important;
        color: #ffffff !important;
        border-color: #6366f1 !important;
      }

      /* ===== Phase 29: Paper Mode Countdown Timer, Progress Tracker & Mobile Overflow Guard ===== */
      .ive-psh-exam-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        background: #0f172a;
        color: #f8fafc;
        border-radius: 8px;
        padding: 9px 13px;
        margin-bottom: 10px;
      }
      .ive-psh-timer-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .ive-psh-clock {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 18px;
        font-weight: 900;
        letter-spacing: 0.04em;
        color: #38bdf8;
        min-width: 78px;
      }
      .ive-psh-clock.warn { color: #fbbf24; }
      .ive-psh-clock.danger { color: #f87171; }
      .ive-psh-tbtn {
        border: 1px solid rgba(148, 163, 184, 0.45);
        background: rgba(30, 41, 59, 0.95);
        color: #e2e8f0;
        border-radius: 6px;
        padding: 4px 9px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .ive-psh-tbtn.running {
        background: #0284c7;
        border-color: #38bdf8;
        color: #ffffff;
      }
      .ive-psh-prog-group {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 700;
      }
      .ive-psh-prog-track {
        width: 96px;
        height: 8px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.3);
        overflow: hidden;
      }
      .ive-psh-prog-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #38bdf8, #34d399);
        transition: width 0.2s ease;
      }
      .ive-bc-head-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .ive-bc-calc-jump {
        border: 1px solid #0f766e;
        background: #0d9488;
        color: #ffffff;
        border-radius: 999px;
        padding: 3px 10px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }

      /* Global Mobile Horizontal Overflow Guard (prevents iOS Safari shrink-to-fit zoom-out) */
      @media (max-width: 768px) {
        html, body {
          max-width: 100% !important;
          overflow-x: clip !important;
        }
        .paper-card, .code-card, .sfd-card, #mainGrid > section, #mainWorkspace > section {
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        .paper-card table, #mainGrid table, #mainWorkspace table, pre, .katex-display {
          max-width: 100% !important;
          overflow-x: auto !important;
          -webkit-overflow-scrolling: touch;
        }
      }

      @media print {
        #ivePaperCalcFab, .ive-psh-actions, #iveBeginnerCoach {
          display: none !important;
        }
        body.ive-paper-mode {
          background: #ffffff !important;
        }
        body.ive-paper-mode #ivePaperSheetHeader,
        body.ive-paper-mode main.workspace > section.paper-card {
          box-shadow: none !important;
          border-color: #000000 !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function getActiveTopicKey(subject) {
    if (subject === 'con4334') {
      const tab = document.querySelector('#qTabs .q-tab.active');
      return (tab && tab.getAttribute('data-q')) || 'aq1';
    }
    // con4342 & con4388: active topic button has bg-emerald-600 or bg-sky-600 or ring
    const btns = Array.from(document.querySelectorAll('#topicButtons button[data-topic]'));
    const active = btns.find(
      (b) =>
        b.className.includes('bg-blue-600') ||
        b.className.includes('bg-emerald-600') ||
        b.className.includes('bg-sky-600') ||
        b.className.includes('bg-indigo-600') ||
        b.className.includes('ring-2')
    );
    return (active && active.getAttribute('data-topic')) || '1';
  }

  function isCurrentlyPracticeMode(subject) {
    if (document.body.classList.contains('ive-paper-mode')) return false;
    if (subject === 'con4334') {
      return !document.body.classList.contains('exam-mode');
    }
    const pBtn = document.getElementById('btnModePractice');
    const guide = document.getElementById('practiceGuideBox');
    if (guide && !guide.classList.contains('hidden')) return true;
    if (pBtn && (pBtn.className.includes('bg-amber') || pBtn.className.includes('bg-blue') || pBtn.className.includes('bg-emerald'))) {
      return true;
    }
    return false;
  }

  function buildCoachElement() {
    const el = document.createElement('section');
    el.id = 'iveBeginnerCoach';
    el.setAttribute('aria-label', '初學者級提示中心');
    return el;
  }

  function renderCoach(subject, state) {
    const coach = document.getElementById('iveBeginnerCoach');
    if (!coach) return;

    const show = isCurrentlyPracticeMode(subject);
    coach.classList.toggle('ive-hidden', !show);
    if (!show) return;

    const key = getActiveTopicKey(subject);
    const dataMap = BEGINNER_HINTS[subject] || {};
    const data = dataMap[key] || Object.values(dataMap)[0];
    if (!data) return;

    if (state.lastTopicKey !== key) {
      state.lastTopicKey = key;
      state.revealedLevel = 0;
    }

    coach.innerHTML = '';

    // Header
    const head = document.createElement('div');
    head.className = 'ive-bc-head';

    const title = document.createElement('div');
    title.className = 'ive-bc-title';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = '🌱 初學者級提示中心';
    const badge = document.createElement('span');
    badge.className = 'ive-bc-badge';
    badge.textContent = `${data.badge} · ${data.prog}`;
    title.appendChild(titleSpan);
    title.appendChild(badge);

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'ive-bc-toggle';
    toggleBtn.setAttribute('data-bc-action', 'toggle-open');
    toggleBtn.textContent = state.open ? '收起新手提示 ▲' : '展開新手提示 ▼';

    const headActions = document.createElement('div');
    headActions.className = 'ive-bc-head-actions';

    const calcJumpBtn = document.createElement('button');
    calcJumpBtn.type = 'button';
    calcJumpBtn.className = 'ive-bc-calc-jump';
    calcJumpBtn.setAttribute('data-bc-action', 'open-fs-calc');
    calcJumpBtn.textContent = '🖩 全螢幕計數機';

    headActions.appendChild(calcJumpBtn);
    headActions.appendChild(toggleBtn);

    head.appendChild(title);
    head.appendChild(headActions);
    coach.appendChild(head);

    if (!state.open) return;

    // Tabs
    const tabsDef = [
      { id: 'steps', label: '🎯 睇題三步起步' },
      { id: 'glossary', label: '🔤 符號與單位字典' },
      { id: 'calc', label: '🧮 計數機入數次序' },
      { id: 'traps', label: '⚠️ 初學者常錯陷阱' },
      { id: 'levels', label: '🔍 逐層提示自檢' }
    ];
    const tabsRow = document.createElement('div');
    tabsRow.className = 'ive-bc-tabs';
    tabsDef.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ive-bc-tab' + (state.tab === t.id ? ' active' : '');
      b.setAttribute('data-bc-tab', t.id);
      b.textContent = t.label;
      tabsRow.appendChild(b);
    });
    coach.appendChild(tabsRow);

    // Body
    const body = document.createElement('div');
    body.className = 'ive-bc-body';

    if (state.tab === 'steps') {
      const ul = document.createElement('ul');
      ul.className = 'ive-bc-list';
      data.steps.forEach((s) => {
        const li = document.createElement('li');
        li.textContent = s;
        ul.appendChild(li);
      });
      body.appendChild(ul);
    } else if (state.tab === 'glossary') {
      const grid = document.createElement('div');
      grid.className = 'ive-bc-glossary';
      data.glossary.forEach(([term, desc]) => {
        const item = document.createElement('div');
        item.className = 'ive-bc-gitem';
        const strong = document.createElement('span');
        strong.className = 'ive-bc-gterm';
        strong.textContent = term;
        const txt = document.createElement('span');
        txt.textContent = desc;
        item.appendChild(strong);
        item.appendChild(txt);
        grid.appendChild(item);
      });
      body.appendChild(grid);
    } else if (state.tab === 'calc') {
      const box = document.createElement('div');
      box.className = 'ive-bc-calcbox';
      box.textContent = data.calcOrder;
      body.appendChild(box);
    } else if (state.tab === 'traps') {
      data.traps.forEach((tr) => {
        const d = document.createElement('div');
        d.className = 'ive-bc-trap';
        d.textContent = tr;
        body.appendChild(d);
      });
    } else if (state.tab === 'levels') {
      const wrap = document.createElement('div');
      wrap.className = 'ive-bc-levels';
      const labels = ['解鎖第 1 層：解題思路方向', '解鎖第 2 層：核心公式速查', '解鎖第 3 層：答案合理範圍自檢'];
      for (let i = 0; i < state.revealedLevel && i < data.levels.length; i++) {
        const card = document.createElement('div');
        card.className = 'ive-bc-level-card';
        card.textContent = data.levels[i];
        wrap.appendChild(card);
      }
      if (state.revealedLevel < data.levels.length) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ive-bc-level-btn';
        btn.setAttribute('data-bc-action', 'reveal-next');
        btn.textContent = `🔓 ${labels[state.revealedLevel]}`;
        wrap.appendChild(btn);
      } else {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'ive-bc-level-btn';
        resetBtn.setAttribute('data-bc-action', 'reset-levels');
        resetBtn.textContent = '↺ 重新收起逐層提示';
        wrap.appendChild(resetBtn);
      }
      body.appendChild(wrap);
    }

    coach.appendChild(body);
  }

  function buildPaperSheetHeader(subject) {
    const meta = SUBJECT_META[subject];
    const header = document.createElement('div');
    header.id = 'ivePaperSheetHeader';
    header.innerHTML = '';

    const top = document.createElement('div');
    top.className = 'ive-psh-top';

    const left = document.createElement('div');
    const org = document.createElement('div');
    org.className = 'ive-psh-org';
    org.textContent = 'Hong Kong Institute of Vocational Education (IVE) — 模擬試卷模式';
    const title = document.createElement('div');
    title.className = 'ive-psh-title';
    title.textContent = `${meta.code} ${meta.name}`;
    const sub = document.createElement('div');
    sub.className = 'ive-psh-sub';
    sub.textContent = `建議時限：${meta.duration} ｜ 參考規範：${meta.codeRef}`;
    left.appendChild(org);
    left.appendChild(title);
    left.appendChild(sub);

    const actions = document.createElement('div');
    actions.className = 'ive-psh-actions';

    const printBtn = document.createElement('button');
    printBtn.type = 'button';
    printBtn.className = 'ive-psh-btn';
    printBtn.setAttribute('data-paper-action', 'print');
    printBtn.textContent = '🖨️ 列印 A4 試卷';

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'ive-psh-btn primary';
    exitBtn.setAttribute('data-paper-action', 'exit-to-practice');
    exitBtn.textContent = '📘 退出並切回練習提示';

    actions.appendChild(printBtn);
    actions.appendChild(exitBtn);

    top.appendChild(left);
    top.appendChild(actions);

    const metaRow = document.createElement('div');
    metaRow.className = 'ive-psh-meta';
    [
      ['考生姓名', 'e.g. Chan Tai Man'],
      ['學生編號', 'e.g. 250123456'],
      ['班別／組別', 'e.g. CE114101']
    ].forEach(([lbl, ph]) => {
      const f = document.createElement('label');
      f.className = 'ive-psh-field';
      const s = document.createElement('span');
      s.textContent = lbl + '：';
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'ive-psh-input';
      inp.placeholder = ph;
      f.appendChild(s);
      f.appendChild(inp);
      metaRow.appendChild(f);
    });

    const rules = document.createElement('div');
    rules.className = 'ive-psh-rules';
    rules.textContent = meta.rules;

    // Built-in Paper Mode Countdown Timer + Live Completion Bar
    const examBar = document.createElement('div');
    examBar.className = 'ive-psh-exam-bar';

    const timerGroup = document.createElement('div');
    timerGroup.className = 'ive-psh-timer-group';
    const clock = document.createElement('span');
    clock.id = 'ivePaperClock';
    clock.className = 'ive-psh-clock';
    const initMin = meta.durationMin || 150;
    clock.textContent = `${String(initMin).padStart(2, '0')}:00`;

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.id = 'ivePaperTimerToggle';
    startBtn.className = 'ive-psh-tbtn';
    startBtn.setAttribute('data-paper-action', 'timer-toggle');
    startBtn.textContent = '▶ 開始計時';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'ive-psh-tbtn';
    resetBtn.setAttribute('data-paper-action', 'timer-reset');
    resetBtn.textContent = '↺ 重置';

    const sprintBtn = document.createElement('button');
    sprintBtn.type = 'button';
    sprintBtn.className = 'ive-psh-tbtn';
    sprintBtn.setAttribute('data-paper-action', 'timer-sprint');
    sprintBtn.textContent = '⚡ 60分衝刺';

    timerGroup.appendChild(clock);
    timerGroup.appendChild(startBtn);
    timerGroup.appendChild(resetBtn);
    timerGroup.appendChild(sprintBtn);

    const progGroup = document.createElement('div');
    progGroup.className = 'ive-psh-prog-group';
    const progText = document.createElement('span');
    progText.id = 'ivePaperProgText';
    progText.textContent = '📝 已作答：0 / 0 格';
    const progTrack = document.createElement('div');
    progTrack.className = 'ive-psh-prog-track';
    const progFill = document.createElement('div');
    progFill.id = 'ivePaperProgFill';
    progFill.className = 'ive-psh-prog-fill';
    progTrack.appendChild(progFill);
    const saveTag = document.createElement('span');
    saveTag.id = 'ivePaperSaveTag';
    saveTag.textContent = '💾 自動存檔就緒';
    progGroup.appendChild(progText);
    progGroup.appendChild(progTrack);
    progGroup.appendChild(saveTag);

    examBar.appendChild(timerGroup);
    examBar.appendChild(progGroup);

    // Add "交卷並批改檢討" button to header actions
    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'ive-psh-btn';
    submitBtn.setAttribute('data-paper-action', 'submit-grade');
    submitBtn.textContent = '✅ 交卷批改';
    actions.insertBefore(submitBtn, exitBtn);

    header.appendChild(top);
    header.appendChild(examBar);
    header.appendChild(metaRow);
    header.appendChild(rules);
    return header;
  }

  function init() {
    const subject = detectSubject();
    if (!subject) return;

    injectStyles();

    const state = {
      open: localStorage.getItem(STORAGE_KEY_HINT) !== '0',
      tab: 'steps',
      revealedLevel: 0,
      lastTopicKey: null
    };

    // 1. Inject "試卷模式" button into mode bar
    let paperBtn = document.getElementById('btnModePaper');
    if (!paperBtn) {
      paperBtn = document.createElement('button');
      paperBtn.id = 'btnModePaper';
      paperBtn.type = 'button';

      if (subject === 'con4334') {
        const examBtn = document.getElementById('btnExam');
        if (examBtn && examBtn.parentElement) {
          paperBtn.className = 'btn';
          paperBtn.textContent = '📄 試卷模式';
          examBtn.insertAdjacentElement('afterend', paperBtn);
        }
      } else {
        const pracBtn = document.getElementById('btnModePractice');
        if (pracBtn && pracBtn.parentElement) {
          paperBtn.className = 'px-3 py-1 rounded-full text-slate-200 hover:text-white transition';
          paperBtn.textContent = '📄 試卷模式';
          pracBtn.insertAdjacentElement('afterend', paperBtn);
        }
      }
    }

    // 2. Inject Official Exam Paper Sheet Header + Beginner Coach Card
    const paperHeader = buildPaperSheetHeader(subject);
    const coachEl = buildCoachElement();

    if (subject === 'con4334') {
      const ws = document.querySelector('main.workspace');
      const paperCard = document.getElementById('paperContainer');
      if (ws && paperCard) {
        ws.insertBefore(paperHeader, paperCard);
        paperCard.insertAdjacentElement('beforebegin', coachEl);
      } else if (ws) {
        ws.insertBefore(coachEl, ws.firstChild);
        ws.insertBefore(paperHeader, coachEl);
      }
    } else {
      const rightSection = document.querySelector('#mainGrid > section, #mainWorkspace > section');
      if (rightSection) {
        rightSection.insertBefore(coachEl, rightSection.firstChild);
        rightSection.insertBefore(paperHeader, coachEl);
      }
    }

    // 3. Inject Floating Exam Hall Calculator FAB
    let fab = document.getElementById('ivePaperCalcFab');
    if (!fab) {
      fab = document.createElement('button');
      fab.id = 'ivePaperCalcFab';
      fab.type = 'button';
      fab.textContent = '🖩 考場計數機';
      document.body.appendChild(fab);
    }

    function setPaperMode(enabled) {
      document.body.classList.toggle('ive-paper-mode', enabled);
      if (!enabled) {
        document.body.classList.remove('ive-paper-calc-open');
        fab.textContent = '🖩 考場計數機';
      }
      if (paperBtn) {
        paperBtn.classList.toggle('ive-paper-active', enabled);
        paperBtn.classList.toggle('active', enabled);
      }
      if (enabled) {
        // Trigger page's native Exam mode first to lock all spoilers/solutions
        const nativeExamBtn =
          document.getElementById('btnExam') || document.getElementById('btnModeExam');
        if (nativeExamBtn) nativeExamBtn.click();
        // Re-assert paper mode class after native click handler runs
        setTimeout(() => {
          document.body.classList.add('ive-paper-mode');
          if (paperBtn) {
            paperBtn.classList.add('ive-paper-active', 'active');
          }
          renderCoach(subject, state);
          updatePaperProgress();
        }, 0);
      } else {
        renderCoach(subject, state);
      }
    }

    // Wire Paper Mode button
    if (paperBtn) {
      paperBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const next = !document.body.classList.contains('ive-paper-mode');
        setPaperMode(next);
        paperBtn.blur();
      });
    }

    // Exit Paper Mode cleanly when user clicks native Practice or Exam buttons
    ['btnPractice', 'btnExam', 'btnModePractice', 'btnModeExam'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', (e) => {
          // Ignore synthetic click triggered by setPaperMode(true)
          if (!e.isTrusted) {
            setTimeout(() => renderCoach(subject, state), 20);
            return;
          }
          if (document.body.classList.contains('ive-paper-mode')) {
            document.body.classList.remove('ive-paper-mode', 'ive-paper-calc-open');
            if (paperBtn) paperBtn.classList.remove('ive-paper-active', 'active');
            fab.textContent = '🖩 考場計數機';
          }
          setTimeout(() => renderCoach(subject, state), 25);
        });
      }
    });

    // Paper Mode Built-in Countdown Timer, Live Progress & Auto-Save Resume (Phase 37)
    const AUTOSAVE_KEY = `ive_paper_autosave_v1_${subject}`;
    const defaultSeconds = ((SUBJECT_META[subject] && SUBJECT_META[subject].durationMin) || 150) * 60;
    let remainingSec = defaultSeconds;
    let timerHandle = null;

    function getPaperInputs() {
      const scope =
        document.getElementById('paperContainer') ||
        document.querySelector('#mainGrid > section, #mainWorkspace > section') ||
        document.body;
      return Array.from(scope.querySelectorAll('input[type="text"], input[type="number"], input:not([type])')).filter(
        (el) => !el.closest('#ivePaperSheetHeader') && !el.closest('#iveBeginnerCoach') && !el.closest('#ivePaperResumeBar') && el.offsetParent !== null
      );
    }

    function getInputStableKey(el, idx) {
      return (
        el.getAttribute('data-ans-key') ||
        el.getAttribute('data-ans-input') ||
        el.id ||
        el.name ||
        `idx_${idx}`
      );
    }

    function collectPaperAnswers() {
      const map = {};
      getPaperInputs().forEach((el, idx) => {
        const val = String(el.value || '').trim();
        if (val.length > 0) map[getInputStableKey(el, idx)] = el.value;
      });
      return map;
    }

    function restorePaperAnswers(map) {
      if (!map || typeof map !== 'object') return 0;
      let restored = 0;
      getPaperInputs().forEach((el, idx) => {
        const key = getInputStableKey(el, idx);
        if (Object.prototype.hasOwnProperty.call(map, key) && String(map[key]).trim().length > 0) {
          el.value = map[key];
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          restored += 1;
        }
      });
      return restored;
    }

    function updateSaveTag(ts) {
      const tag = document.getElementById('ivePaperSaveTag');
      if (!tag) return;
      if (!ts) {
        tag.textContent = '💾 自動存檔就緒';
        return;
      }
      const d = new Date(ts);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const ss = String(d.getSeconds()).padStart(2, '0');
      tag.textContent = `💾 已存檔 ${hh}:${mm}:${ss}`;
    }

    function savePaperSession() {
      try {
        const answers = collectPaperAnswers();
        const now = Date.now();
        const payload = {
          subject,
          remainingSec,
          answers,
          savedAt: now
        };
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
        updateSaveTag(now);
      } catch (_e) {}
    }

    function loadPaperSession() {
      try {
        const raw = localStorage.getItem(AUTOSAVE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || typeof data !== 'object') return null;
        // Expire stale exam drafts after 24 hours
        if (data.savedAt && Date.now() - data.savedAt > 24 * 60 * 60 * 1000) return null;
        const ansCount = data.answers ? Object.keys(data.answers).length : 0;
        const clockChanged = typeof data.remainingSec === 'number' && data.remainingSec >= 0 && data.remainingSec !== defaultSeconds;
        if (ansCount === 0 && !clockChanged) return null;
        return data;
      } catch (_e) {
        return null;
      }
    }

    function clearPaperSession() {
      try { localStorage.removeItem(AUTOSAVE_KEY); } catch (_e) {}
      updateSaveTag(null);
      const bar = document.getElementById('ivePaperResumeBar');
      if (bar) bar.remove();
    }

    function formatClock(sec) {
      const s = Math.max(0, sec);
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    function updateClockUi() {
      const clockEl = document.getElementById('ivePaperClock');
      const toggleEl = document.getElementById('ivePaperTimerToggle');
      if (clockEl) {
        clockEl.textContent = formatClock(remainingSec);
        clockEl.classList.toggle('warn', remainingSec <= 900 && remainingSec > 300);
        clockEl.classList.toggle('danger', remainingSec <= 300);
      }
      if (toggleEl) {
        toggleEl.classList.toggle('running', Boolean(timerHandle));
        toggleEl.textContent = timerHandle ? '⏸ 暫停計時' : (remainingSec === 0 ? '⏰ 時間到' : '▶ 開始計時');
      }
    }

    function stopPaperTimer() {
      if (timerHandle) {
        clearInterval(timerHandle);
        timerHandle = null;
      }
      updateClockUi();
      if (document.body.classList.contains('ive-paper-mode')) savePaperSession();
    }

    function updatePaperProgress() {
      const txtEl = document.getElementById('ivePaperProgText');
      const fillEl = document.getElementById('ivePaperProgFill');
      if (!txtEl || !fillEl) return;
      const inputs = getPaperInputs();
      const total = inputs.length;
      const filled = inputs.filter((el) => String(el.value || '').trim().length > 0).length;
      const pct = total > 0 ? Math.round((filled / total) * 100) : 0;
      txtEl.textContent = `📝 已作答：${filled} / ${total} 格 (${pct}%)`;
      fillEl.style.width = `${pct}%`;
    }

    document.addEventListener('input', () => {
      if (document.body.classList.contains('ive-paper-mode')) {
        updatePaperProgress();
        savePaperSession();
      }
    });

    window.addEventListener('pagehide', () => {
      if (document.body.classList.contains('ive-paper-mode')) savePaperSession();
    });

    // Paper Header actions
    paperHeader.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-paper-action]');
      if (!actBtn) return;
      const act = actBtn.getAttribute('data-paper-action');
      if (act === 'print') {
        window.print();
      } else if (act === 'timer-toggle') {
        if (timerHandle) {
          stopPaperTimer();
        } else {
          if (remainingSec <= 0) remainingSec = defaultSeconds;
          timerHandle = setInterval(() => {
            remainingSec = Math.max(0, remainingSec - 1);
            updateClockUi();
            if (remainingSec % 5 === 0) savePaperSession();
            if (remainingSec === 0) stopPaperTimer();
          }, 1000);
          updateClockUi();
          savePaperSession();
        }
      } else if (act === 'timer-reset') {
        stopPaperTimer();
        remainingSec = defaultSeconds;
        updateClockUi();
        clearPaperSession();
      } else if (act === 'timer-sprint') {
        stopPaperTimer();
        remainingSec = 60 * 60;
        updateClockUi();
        savePaperSession();
      } else if (act === 'submit-grade') {
        stopPaperTimer();
        clearPaperSession();
        setPaperMode(false);
        const gradeBtn =
          document.getElementById('btnGrade') ||
          document.getElementById('btnCheckAll') ||
          document.querySelector('[data-a42-click="gradeCurrentPaper"], [data-a88-click="gradeCurrentPaper"], [data-action="grade"]');
        if (gradeBtn) {
          gradeBtn.click();
        } else {
          const pracBtn =
            document.getElementById('btnPractice') || document.getElementById('btnModePractice');
          if (pracBtn) pracBtn.click();
        }
      } else if (act === 'exit-to-practice') {
        stopPaperTimer();
        setPaperMode(false);
        const pracBtn =
          document.getElementById('btnPractice') || document.getElementById('btnModePractice');
        if (pracBtn) pracBtn.click();
      }
      actBtn.blur();
    });

    // Floating Exam Calculator drawer toggle (uses full-bleed Portal fullscreen on iOS/mobile when available)
    fab.addEventListener('click', () => {
      if (typeof window.__iveToggleCalcFullscreen === 'function') {
        window.__iveToggleCalcFullscreen();
      } else {
        const opened = document.body.classList.toggle('ive-paper-calc-open');
        fab.textContent = opened ? '✕ 返回試卷' : '🖩 考場計數機';
      }
      fab.blur();
    });

    // Escape closes calculator overlay in Paper Mode
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('ive-paper-calc-open')) {
        document.body.classList.remove('ive-paper-calc-open');
        fab.textContent = '🖩 考場計數機';
      }
    });

    // Beginner Coach interactive tabs & progressive hint reveal
    coachEl.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-bc-tab]');
      if (tabBtn) {
        state.tab = tabBtn.getAttribute('data-bc-tab');
        renderCoach(subject, state);
        tabBtn.blur();
        return;
      }
      const actBtn = e.target.closest('[data-bc-action]');
      if (actBtn) {
        const act = actBtn.getAttribute('data-bc-action');
        if (act === 'toggle-open') {
          state.open = !state.open;
          localStorage.setItem(STORAGE_KEY_HINT, state.open ? '1' : '0');
          renderCoach(subject, state);
        } else if (act === 'reveal-next') {
          state.revealedLevel += 1;
          renderCoach(subject, state);
        } else if (act === 'reset-levels') {
          state.revealedLevel = 0;
          renderCoach(subject, state);
        } else if (act === 'open-fs-calc') {
          if (typeof window.__iveToggleCalcFullscreen === 'function') {
            window.__iveToggleCalcFullscreen();
          }
        }
        actBtn.blur();
      }
    });

    // Re-render Beginner Coach when user switches questions/topics
    const qTabs = document.getElementById('qTabs');
    const topicBtns = document.getElementById('topicButtons');
    [qTabs, topicBtns].forEach((container) => {
      if (!container) return;
      container.addEventListener('click', () => {
        setTimeout(() => renderCoach(subject, state), 30);
      });
    });

    // Observe body class (exam-mode) or practiceGuideBox visibility changes
    const obs = new MutationObserver(() => renderCoach(subject, state));
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const pGuide = document.getElementById('practiceGuideBox');
    if (pGuide) {
      obs.observe(pGuide, { attributes: true, attributeFilter: ['class'] });
    }

    // Initial render + URL deep-link support (?mode=paper | ?mode=practice)
    renderCoach(subject, state);
    try {
      const sp = new URLSearchParams(window.location.search);
      const urlMode = (sp.get('mode') || '').toLowerCase();
      const savedSession = loadPaperSession();
      if (urlMode === 'paper') {
        if (savedSession && typeof savedSession.remainingSec === 'number') {
          remainingSec = savedSession.remainingSec;
          updateClockUi();
          updateSaveTag(savedSession.savedAt);
        }
        setPaperMode(true);
        setTimeout(() => {
          if (!document.body.classList.contains('ive-paper-mode')) setPaperMode(true);
          if (savedSession && savedSession.answers) restorePaperAnswers(savedSession.answers);
          updateClockUi();
          updatePaperProgress();
        }, 120);
        setTimeout(() => {
          document.body.classList.add('ive-paper-mode');
          if (paperBtn) paperBtn.classList.add('ive-paper-active', 'active');
          if (savedSession && savedSession.answers) restorePaperAnswers(savedSession.answers);
          renderCoach(subject, state);
          updateClockUi();
          updatePaperProgress();
        }, 400);
      } else {
        if (savedSession && paperHeader.parentElement) {
          const ansCount = savedSession.answers ? Object.keys(savedSession.answers).length : 0;
          const bar = document.createElement('div');
          bar.id = 'ivePaperResumeBar';
          bar.innerHTML = `
            <span>💾 偵測到上次未完成模擬考（剩餘 ${formatClock(savedSession.remainingSec)}，已作答 ${ansCount} 格）</span>
            <div class="ive-pr-actions">
              <button type="button" class="ive-pr-go">▶ 繼續上次模擬考</button>
              <button type="button" class="ive-pr-dismiss">✕ 清除存檔</button>
            </div>
          `;
          bar.querySelector('.ive-pr-go').addEventListener('click', () => {
            if (typeof savedSession.remainingSec === 'number') remainingSec = savedSession.remainingSec;
            setPaperMode(true);
            setTimeout(() => {
              if (savedSession.answers) restorePaperAnswers(savedSession.answers);
              updateClockUi();
              updatePaperProgress();
              updateSaveTag(savedSession.savedAt);
            }, 80);
            bar.remove();
          });
          bar.querySelector('.ive-pr-dismiss').addEventListener('click', () => {
            clearPaperSession();
          });
          paperHeader.parentElement.insertBefore(bar, paperHeader);
        }
      }
      if (urlMode === 'practice') {
        setTimeout(() => {
          const pracBtn = document.getElementById('btnPractice') || document.getElementById('btnModePractice');
          if (pracBtn) pracBtn.click();
          state.open = true;
          renderCoach(subject, state);
        }, 40);
      }
    } catch (_e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
