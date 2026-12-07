(function(){
  const modal = document.getElementById('gunsmith-modal');
  const canvas = document.getElementById('gs-canvas');
  const wlistEl = document.getElementById('gs-wlist');
  const statsEl = document.getElementById('gs-stats');
  const wnameEl = document.getElementById('gs-wname');
  const wsubEl = document.getElementById('gs-wsub');
  const attSection = document.getElementById('gs-att-section');
  const toastEl = document.getElementById('gs-toast');
  const btnAction = document.getElementById('gs-btn-action');
  const btnReload = document.getElementById('gs-btn-reload');
  const btnAds = document.getElementById('gs-ads-toggle');
  const btnView = document.getElementById('gs-view-toggle');
  const btnAutoRot = document.getElementById('gs-autorot-toggle');
  const btnRandom = document.getElementById('gs-random-btn');
  const sels = {
    scope: document.getElementById('gs-sel-scope'),
    muzzle: document.getElementById('gs-sel-muzzle'),
    grip: document.getElementById('gs-sel-grip'),
    laser: document.getElementById('gs-sel-laser'),
    mag: document.getElementById('gs-sel-mag')
  };
  let gsRenderer = null, gsScene = null, gsCam = null, gsPivot = null, gsBenchGroup = null, gsRT = null;
  let gsCurModel = null, gsCurAnim = null, gsCurId = 'tacz_hk416a5', gsTab = 'guns', gsLoadSeq = 0;
  let gsFpsMode = false, gsAdsMode = false, gsAutoRot = true, gsRaf = 0, gsLastT = 0;
  let gsYaw = -0.58, gsPitch = 0.16, gsDist = 2.25, gsDrag = false, gsPx = 0, gsPy = 0, gsCloseTimer = 0;
  let gsM0 = null, gsInv = null, gsM1 = null, gsInv1 = null, gsCombo = 0;
  let gsP0 = null, gsQ0 = null, gsS0 = null, gsP1 = null, gsQ1 = null, gsS1 = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }

  function buildGunsmithWorkbench(T) {
    const g = new T.Group();
    g.name = 'gunsmith-workbench-3d';
    const mSteel = new T.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.45, metalness: 0.78 });
    const mDarkMetal = new T.MeshStandardMaterial({ color: 0x11161e, roughness: 0.55, metalness: 0.65 });
    const mMat = new T.MeshStandardMaterial({ color: 0x16202a, roughness: 0.88, metalness: 0.08 });
    const mAmber = new T.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.35, metalness: 0.5, emissive: 0x5c3700, emissiveIntensity: 0.45 });
    const mCyan = new T.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.4, emissive: 0x0c4a6e, emissiveIntensity: 0.55 });
    const mBrass = new T.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.28, metalness: 0.88 });
    const mCrate = new T.MeshStandardMaterial({ color: 0x2b3528, roughness: 0.72, metalness: 0.22 });

    // 1. 重型战术改枪台桌面
    const top = new T.Mesh(new T.BoxGeometry(3.4, 0.12, 1.75), mSteel);
    top.position.set(0, -0.58, 0);
    top.receiveShadow = true;
    g.add(top);

    // 桌面边缘战术装饰条（前缘琥珀光条 + 左右护边）
    const frontTrim = new T.Mesh(new T.BoxGeometry(3.42, 0.028, 0.025), mAmber);
    frontTrim.position.set(0, -0.56, 0.88);
    g.add(frontTrim);
    const backTrim = new T.Mesh(new T.BoxGeometry(3.42, 0.022, 0.025), mCyan);
    backTrim.position.set(0, -0.56, -0.88);
    g.add(backTrim);

    // 2. 防滑橡胶战术工作垫 + 精密网格线
    const matMesh = new T.Mesh(new T.BoxGeometry(2.55, 0.018, 1.28), mMat);
    matMesh.position.set(0, -0.512, 0.04);
    matMesh.receiveShadow = true;
    g.add(matMesh);
    const grid = new T.GridHelper(2.4, 16, 0x38bdf8, 0x25384d);
    grid.scale.set(1.02, 1, 0.5);
    grid.position.set(0, -0.501, 0.04);
    grid.material.opacity = 0.34;
    grid.material.transparent = true;
    g.add(grid);

    // 3. 四条重型工字钢桌腿与横梁
    const legGeo = new T.BoxGeometry(0.11, 1.25, 0.11);
    [[-1.52, -0.72], [1.52, -0.72], [-1.52, 0.72], [1.52, 0.72]].forEach(([lx, lz]) => {
      const leg = new T.Mesh(legGeo, mDarkMetal);
      leg.position.set(lx, -1.25, lz);
      g.add(leg);
    });
    const crossbar = new T.Mesh(new T.BoxGeometry(3.04, 0.07, 0.07), mDarkMetal);
    crossbar.position.set(0, -1.55, -0.72);
    g.add(crossbar);

    // 4. 中央 CNC 铝合金枪械展示夹具底座（双支臂托架）
    const basePlate = new T.Mesh(new T.BoxGeometry(1.15, 0.032, 0.32), mDarkMetal);
    basePlate.position.set(0, -0.492, 0);
    g.add(basePlate);
    [-0.36, 0.36].forEach(px => {
      const pillar = new T.Mesh(new T.BoxGeometry(0.06, 0.19, 0.07), mSteel);
      pillar.position.set(px, -0.39, 0);
      g.add(pillar);
      const jawL = new T.Mesh(new T.BoxGeometry(0.055, 0.07, 0.025), mAmber);
      jawL.position.set(px, -0.29, -0.055);
      const jawR = new T.Mesh(new T.BoxGeometry(0.055, 0.07, 0.025), mAmber);
      jawR.position.set(px, -0.29, 0.055);
      g.add(jawL, jawR);
    });

    // 5. 后置洞洞板工具墙 + 顶部柔和工作灯条（避免亮白横带切过瞄具轮廓）
    const pegboard = new T.Mesh(new T.BoxGeometry(3.6, 1.48, 0.05), mDarkMetal);
    pegboard.position.set(0, 0.16, -0.96);
    g.add(pegboard);
    const pegFrame = new T.Mesh(new T.BoxGeometry(3.64, 0.04, 0.07), mSteel);
    pegFrame.position.set(0, 0.91, -0.95);
    g.add(pegFrame);
    const ledBar = new T.Mesh(new T.BoxGeometry(2.4, 0.018, 0.04), new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 }));
    ledBar.position.set(0, 0.88, -0.92);
    g.add(ledBar);

    // 6. 桌面战术道具：军绿弹药箱 + 备用弹匣托盘 + 黄铜弹壳
    const crate = new T.Mesh(new T.BoxGeometry(0.42, 0.24, 0.24), mCrate);
    crate.position.set(-1.32, -0.4, -0.38);
    crate.rotation.y = 0.28;
    g.add(crate);
    const crateLid = new T.Mesh(new T.BoxGeometry(0.44, 0.04, 0.26), mDarkMetal);
    crateLid.position.set(-1.32, -0.27, -0.38);
    crateLid.rotation.y = 0.28;
    g.add(crateLid);

    const tray = new T.Mesh(new T.BoxGeometry(0.46, 0.03, 0.28), mDarkMetal);
    tray.position.set(1.22, -0.495, -0.34);
    tray.rotation.y = -0.18;
    g.add(tray);

    const shellGeo = new T.CylinderGeometry(0.012, 0.012, 0.065, 8);
    [[1.12, -0.28, 0.3], [1.19, -0.31, -0.6], [1.26, -0.27, 1.1], [1.16, -0.37, 0.8], [1.31, -0.35, -0.2]].forEach(([sx, sz, rot]) => {
      const sh = new T.Mesh(shellGeo, mBrass);
      sh.position.set(sx, -0.47, sz);
      sh.rotation.set(Math.PI / 2, 0, rot);
      g.add(sh);
    });

    // 工具架上的简易六角扳手 / 螺丝刀剪影
    for (let ti = 0; ti < 5; ti++) {
      const tool = new T.Mesh(new T.BoxGeometry(0.025, 0.24 + (ti % 2) * 0.07, 0.025), mSteel);
      tool.position.set(-1.1 + ti * 0.14, 0.28, -0.79);
      g.add(tool);
    }
    return g;
  }

  function buildStudioEnv(T, renderer) {
    try {
      const pmrem = new T.PMREMGenerator(renderer);
      const envScene = new T.Scene();
      const dome = new T.Mesh(
        new T.BoxGeometry(14, 10, 14),
        new T.MeshBasicMaterial({ color: 0x101722, side: T.BackSide })
      );
      envScene.add(dome);
      const mkBox = (w, h, d, col, pos, rot) => {
        const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: col }));
        m.position.set(pos[0], pos[1], pos[2]);
        if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
        envScene.add(m);
      };
      // 顶部主柔光箱 + 左侧暖琥珀轮廓光 + 右侧冷青补光，赋予高金属度枪械真实高光反射
      mkBox(6.5, 0.15, 3.2, 0xf8fbff, [0, 4.6, 0.6]);
      mkBox(0.15, 3.4, 5.2, 0xffe4bc, [6.5, 1.4, 2.2]);
      mkBox(0.15, 3.6, 5.6, 0x8ecdf8, [-6.5, 1.6, -1.5]);
      mkBox(4.8, 1.8, 0.15, 0x3b536e, [0, 1.2, 6.6]);
      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      envScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      return rt.texture;
    } catch { return null; }
  }

  function ensureRenderer() {
    const api = window.__gunsmith;
    if (!api || !api.THREE || typeof api.createBedrockRuntime !== 'function') return false;
    const T = api.THREE;
    if (!gsRenderer) {
      gsRenderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
      gsRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      if ('outputColorSpace' in gsRenderer && T.SRGBColorSpace) gsRenderer.outputColorSpace = T.SRGBColorSpace;
      if ('toneMapping' in gsRenderer && T.ACESFilmicToneMapping) {
        gsRenderer.toneMapping = T.ACESFilmicToneMapping;
        gsRenderer.toneMappingExposure = 1.28;
      }
      if (gsRenderer.shadowMap) {
        gsRenderer.shadowMap.enabled = true;
        if (T.PCFSoftShadowMap) gsRenderer.shadowMap.type = T.PCFSoftShadowMap;
      }
      gsScene = new T.Scene();
      const envTex = buildStudioEnv(T, gsRenderer);
      if (envTex) {
        gsScene.environment = envTex;
        if ('environmentIntensity' in gsScene) gsScene.environmentIntensity = 0.92;
      }
      gsCam = new T.PerspectiveCamera(42, 16 / 9, 0.02, 100);
      gsPivot = new T.Group();
      gsScene.add(gsPivot);
      gsBenchGroup = buildGunsmithWorkbench(T); gsScene.add(gsBenchGroup);
      const hemi = new T.HemisphereLight(0xc2dcf5, 0x182230, 0.9);
      const key = new T.DirectionalLight(0xfff5e6, 2.2); key.position.set(2.6, 4.6, 3.4);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 0.5; key.shadow.camera.far = 14;
      key.shadow.camera.left = -2.4; key.shadow.camera.right = 2.4;
      key.shadow.camera.top = 2.0; key.shadow.camera.bottom = -2.0;
      key.shadow.bias = -0.0004;
      const rim = new T.DirectionalLight(0x7dd3fc, 1.55); rim.position.set(-3.8, 2.5, -2.6);
      const fill = new T.DirectionalLight(0xdce8f8, 1.25); fill.position.set(-1.6, 1.4, 3.8);
      gsScene.add(hemi, key, rim, fill);
      gsRT = api.createBedrockRuntime(T);
      gsM0 = new T.Matrix4(); gsInv = new T.Matrix4();
      gsM1 = new T.Matrix4(); gsInv1 = new T.Matrix4();
      gsP0 = new T.Vector3(); gsQ0 = new T.Quaternion(); gsS0 = new T.Vector3();
      gsP1 = new T.Vector3(); gsQ1 = new T.Quaternion(); gsS1 = new T.Vector3();
    }
    return true;
  }

  function resizeCanvas() {
    if (!gsRenderer || !gsCam) return;
    const r = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(120, Math.floor(r.width)), h = Math.max(120, Math.floor(r.height));
    gsRenderer.setSize(w, h, false);
    gsCam.aspect = w / h;
    gsCam.updateProjectionMatrix();
  }

  function getWeaponList(tab) {
    const api = window.__gunsmith;
    if (!api) return [];
    const all = api.getAllWeapons();
    const pack = api.getPackData();
    if (tab === 'guns') return all.filter(w => w.kind !== 'melee' && pack[w.id]);
    return all.filter(w => w.kind === 'melee');
  }

  function renderWeaponChips() {
    const list = getWeaponList(gsTab);
    wlistEl.innerHTML = '';
    list.forEach(w => {
      const b = document.createElement('button');
      b.className = 'gs-wchip' + (w.id === gsCurId ? ' active' : '');
      b.textContent = w.short;
      b.addEventListener('click', () => loadWeapon(w.id));
      wlistEl.appendChild(b);
    });
  }

  function setHandsVisible(model, vis) {
    if (!model || !model.bones) return;
    ['lefthand_pos', 'righthand_pos'].forEach(bn => {
      if (model.bones[bn]) model.bones[bn].group.visible = vis;
    });
  }

  function updateSlotAvailability(model, isMelee) {
    attSection.style.display = isMelee ? 'none' : 'block';
    if (btnRandom) btnRandom.style.display = isMelee ? 'none' : '';
    if (isMelee || !model) return;
    const b = model.bones || {};
    const avail = {
      scope: !!b['scope_pos'],
      muzzle: !!b['muzzle_pos'],
      grip: !!b['grip_pos'],
      laser: !!b['laser_pos'],
      mag: !!(b['mag_extended_1'] || b['mag_extended_2'] || b['mag_extended_3'])
    };
    const cfg = window.__gunsmith.getConfig(gsCurId);
    Object.keys(avail).forEach(k => {
      const slotEl = document.getElementById('gs-slot-' + k);
      const stEl = document.getElementById('gs-st-' + k);
      slotEl.classList.toggle('disabled', !avail[k]);
      sels[k].disabled = !avail[k];
      stEl.textContent = avail[k] ? '支持改装' : '此枪无此槽位';
      sels[k].value = avail[k] ? (cfg[k] || (k === 'mag' ? 'std' : 'none')) : (k === 'mag' ? 'std' : 'none');
    });
  }

  function renderStats() {
    const api = window.__gunsmith;
    const rawBase = api.getAllWeapons().find(x => x.id === gsCurId);
    if (!rawBase) return;
    const base = rawBase.kind === 'melee' ? rawBase : api.computeStats(rawBase, gsCurId, { scope: 'none', muzzle: 'none', grip: 'none', laser: 'none', mag: 'std' });
    const mod = api.computeStats(rawBase, gsCurId);
    const rows = base.kind === 'melee' ? [
      ['轻击伤害', base.damage, mod.damage, 180, true],
      ['三段终结击', Math.round(base.damage * 1.35), Math.round(mod.damage * 1.35), 220, true],
      ['挥砍攻速 (RPM)', base.rpm, mod.rpm, 220, true],
      ['有效刀距 (m)', base.range, mod.range, 3.2, true]
    ] : [
      ['单发伤害', base.damage, mod.damage, 215, true],
      ['穿甲能力 (%)', Math.round((base.armorPen || 0.4) * 100), Math.round((mod.armorPen || 0.4) * 100), 100, true],
      ['射速 (RPM)', base.rpm, mod.rpm, 1100, true],
      ['后坐力控制', Math.round(100 / Math.max(0.4, base.recoil)), Math.round(100 / Math.max(0.4, mod.recoil)), 180, true],
      ['开镜速度 (%)', Math.round((base.adsSpeed || 1) * 100), Math.round((mod.adsSpeed || 1) * 100), 135, true],
      ['换弹耗时 (s)', base.reloadT, mod.reloadT, 4.8, false],
      ['弹匣容量', base.magSize, mod.magSize, 100, true],
      ['开镜倍率', +(72 / base.adsFov).toFixed(1), +(72 / mod.adsFov).toFixed(1), 4.2, true]
    ];
    statsEl.innerHTML = rows.map(([label, bv, mv, maxV, higherBetter]) => {
      const diff = +(mv - bv).toFixed(2);
      const pct = Math.max(6, Math.min(100, Math.round((mv / maxV) * 100)));
      const dHtml = diff !== 0
        ? `<span class="gs-stat-delta ${(diff > 0) === higherBetter ? 'good' : 'bad'}">${diff > 0 ? '+' : ''}${diff}</span>`
        : '';
      return `<div class="gs-stat-row"><div class="gs-stat-head"><span>${label}</span><span><b>${mv}</b>${dHtml}</span></div><div class="gs-bar"><i style="width:${pct}%"></i></div></div>`;
    }).join('');
  }

  function playPreviewAnim(kind) {
    if (!gsCurAnim) return;
    const api = window.__gunsmith;
    const pack = api.getPackData();
    const wMeta = api.getAllWeapons().find(x => x.id === gsCurId);
    const isMelee = !!(wMeta && wMeta.kind === 'melee') || !!(pack[gsCurId] && pack[gsCurId].isMelee);
    const clips = gsCurAnim.names || [];
    let target = kind;
    if (kind === 'action') {
      if (isMelee) { gsCombo = (gsCombo + 1) % 3; target = ['melee_1', 'melee_2', 'melee_3'][gsCombo]; }
      else target = 'shoot';
    } else if (kind === 'melee3') {
      target = clips.includes('melee_3') ? 'melee_3' : 'melee_1';
    } else if (kind === 'reload') {
      target = clips.includes('reload_tactical') ? 'reload_tactical' : (clips.includes('reload_empty') ? 'reload_empty' : 'reload_empty_all');
    }
    if (!clips.includes(target)) target = 'static_idle';
    const loop = (target === 'static_idle');
    gsCurAnim.play(target, {
      fullReset: true, loop, speed: 1.0,
      onFinish: loop ? null : () => {
        gsCurAnim.play('static_idle', { fullReset: true, loop: true });
        document.querySelectorAll('.gs-abtn[data-gsanim]').forEach(b => b.classList.toggle('active', b.dataset.gsanim === 'static_idle'));
      }
    });
    document.querySelectorAll('.gs-abtn[data-gsanim]').forEach(b => b.classList.toggle('active', b.dataset.gsanim === (loop ? 'static_idle' : kind)));
  }

  function fitModelToWorkbench(model) {
    if (!model || !model._scaleG) return;
    const T = window.__gunsmith.THREE;
    gsPivot.rotation.set(0, 0, 0);
    model._scaleG.position.set(0, 0, 0);
    model.group.position.set(0, 0, 0);
    model.group.quaternion.identity();
    model.group.scale.set(1, 1, 1);
    gsPivot.updateMatrixWorld(true);
    const box = new T.Box3();
    model.group.traverse(m => {
      if (!m.isMesh || !m.visible) return;
      if (m.userData && (m.userData.isLaserBeam || m.userData.boneName === 'lefthand_pos' || m.userData.boneName === 'righthand_pos')) return;
      let vis = true, p = m.parent;
      while (p) { if (!p.visible) { vis = false; break; } p = p.parent; }
      if (vis) box.expandByObject(m);
    });
    if (!box.isEmpty()) {
      const ctr = box.getCenter(new T.Vector3());
      const sz = box.getSize(new T.Vector3());
      model._baseCenter = ctr.clone();
      model._scaleG.position.set(-ctr.x, -ctr.y + 0.02, -ctr.z);
      const radius = Math.max(0.55, sz.length() * 0.5);
      const span = Math.max(sz.x, sz.z, sz.y * 1.4);
      gsDist = Math.max(1.85, Math.min(4.2, Math.max(radius * 2.95, span * 1.42)));
    }
  }

  function mountParsedWeapon(wid, cfgData, parsed) {
    const api = window.__gunsmith;
    const T = api.THREE;
    while (gsPivot.children.length) {
      const oldCh = gsPivot.children[0];
      gsPivot.remove(oldCh);
      oldCh.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach(mm => {
            if (mm.map && !(mm.map.userData && mm.map.userData.shared)) mm.map.dispose();
            mm.dispose();
          });
        }
      });
    }
    const tex = new T.TextureLoader().load(cfgData.tex || parsed.tex);
    tex.flipY = true;
    const model = gsRT.createModel(parsed.geo, { texture: tex, roughness: cfgData.isMelee ? 0.36 : 0.42, metalness: cfgData.isMelee ? 0.62 : 0.50 });
    model.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (cfgData.hideBones && cfgData.hideBones.length) {
      cfgData.hideBones.forEach(hb => { if (model.bones[hb]) model.bones[hb].group.visible = false; });
    }
    if (!cfgData.isMelee) api.applyToModel(gsRT, model, wid, api.getConfig(wid), null);
    const anim = gsRT.createAnimator(model, parsed.anim);
    anim.play('static_idle', { fullReset: true, loop: true });
    const scaleG = new T.Group();
    scaleG.scale.set(-1 / 16, 1 / 16, 1 / 16);
    scaleG.add(model.group);
    gsPivot.add(scaleG);
    gsCurModel = model;
    gsCurAnim = anim;
    gsCurModel._scaleG = scaleG;
    gsCurModel._isMelee = !!cfgData.isMelee;
    setHandsVisible(model, gsFpsMode);
    updateSlotAvailability(model, cfgData.isMelee);
    fitModelToWorkbench(model);
    renderStats();
    playPreviewAnim('static_idle');
  }

  function loadWeapon(wid) {
    if (!ensureRenderer()) return;
    const api = window.__gunsmith;
    const pack = api.getPackData();
    const cfgData = pack[wid];
    if (!cfgData) return;
    gsCurId = wid;
    const seq = ++gsLoadSeq;
    const wInfo = api.getAllWeapons().find(x => x.id === wid);
    wnameEl.textContent = wInfo ? wInfo.name : wid;
    wsubEl.textContent = cfgData.isMelee ? '' : '';
    btnAction.textContent = cfgData.isMelee ? '挥砍连击' : '射击预览';
    btnReload.style.display = cfgData.isMelee ? 'none' : '';
    btnAds.style.display = (!cfgData.isMelee && gsFpsMode) ? '' : 'none';
    renderWeaponChips();
    if (cfgData.gz) {
      api.gunzipJson(cfgData.gz).then(parsed => {
        if (seq !== gsLoadSeq) return;
        mountParsedWeapon(wid, cfgData, parsed);
      }).catch(err => {
        console.warn('[gunsmith] decompress failed', err);
        showToast('模型加载失败，请重试');
      });
    } else {
      mountParsedWeapon(wid, cfgData, { geo: cfgData.geo, anim: cfgData.anim });
    }
  }

  function updateTurntableCamera() {
    if (!gsCurModel) return;
    const g = gsCurModel.group;
    if (gsBenchGroup) gsBenchGroup.visible = !gsFpsMode;
    if (gsFpsMode) {
      gsCurModel._scaleG.position.set(0, 0, 0);
      const calcLocal = (node, stopAt, outM) => {
        outM.identity();
        const chain = [];
        let cur = node;
        while (cur && cur !== stopAt) { chain.push(cur); cur = cur.parent; }
        for (let ci = chain.length - 1; ci >= 0; ci--) { chain[ci].updateMatrix(); outM.multiply(chain[ci].matrix); }
        return outM;
      };
      const cb = gsCurModel.bones['idle_view'] || gsCurModel.bones['camera'];
      if (cb) {
        calcLocal(cb.group, g, gsM0);
        gsInv.copy(gsM0).invert();
        gsInv.decompose(gsP0, gsQ0, gsS0);
        const iv = (!gsCurModel._isMelee && gsAdsMode) ? (gsCurModel._scopeViewBone || gsCurModel.bones['iron_view']) : null;
        if (iv) {
          calcLocal(iv.group, g, gsM1);
          gsInv1.copy(gsM1).invert();
          gsInv1.decompose(gsP1, gsQ1, gsS1);
          gsP0.copy(gsP1);
          gsQ0.copy(gsQ1);
        }
        g.position.copy(gsP0);
        g.quaternion.copy(gsQ0);
        g.scale.copy(gsS0);
        g.updateMatrix();
        g.updateMatrixWorld(true);
      }
      gsPivot.rotation.set(0, 0, 0);
      const wantFov = (!gsCurModel._isMelee && gsAdsMode) ? 32 : 52;
      if (Math.abs(gsCam.fov - wantFov) > 0.001) { gsCam.fov = wantFov; gsCam.updateProjectionMatrix(); }
      gsCam.position.set(0, 0, 0.01);
      gsCam.lookAt(0, 0, -1);
    } else {
      g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.set(1, 1, 1);
      if (gsCurModel._baseCenter) {
        const c = gsCurModel._baseCenter;
        gsCurModel._scaleG.position.set(-c.x, -c.y + 0.02, -c.z);
      }
      if (Math.abs(gsCam.fov - 42) > 0.001) { gsCam.fov = 42; gsCam.updateProjectionMatrix(); }
      gsCam.position.set(0, 0.22, gsDist);
      gsCam.lookAt(0, -0.02, 0);
      gsPivot.rotation.set(gsPitch, gsYaw, 0, 'YXZ');
    }
  }

  function tick(now) {
    if (modal.hidden) { gsRaf = 0; return; }
    gsRaf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, gsLastT ? (now - gsLastT) / 1000 : 0.016);
    gsLastT = now;
    if (gsAutoRot && !gsDrag && !gsFpsMode) gsYaw += dt * 0.42;
    if (gsCurAnim) gsCurAnim.update(dt);
    if (gsCurModel) updateTurntableCamera();
    if (gsRenderer && gsScene && gsCam) gsRenderer.render(gsScene, gsCam);
  }

  function openGunsmith() {
    if (gsCloseTimer) { clearTimeout(gsCloseTimer); gsCloseTimer = 0; }
    modal.classList.remove('is-closing');
    modal.hidden = false;
    if (!ensureRenderer()) {
      showToast('渲染器正在初始化，请稍后再点一次');
      setTimeout(() => { if (!modal.hidden && ensureRenderer()) { resizeCanvas(); loadWeapon(gsCurId); if (!gsRaf) gsRaf = requestAnimationFrame(tick); } }, 350);
      return;
    }
    resizeCanvas();
    loadWeapon(gsCurId);
    gsLastT = 0;
    if (!gsRaf) gsRaf = requestAnimationFrame(tick);
  }
  function closeGunsmith() {
    if (modal.hidden) return;
    if (gsRaf) { cancelAnimationFrame(gsRaf); gsRaf = 0; }
    if (gsCloseTimer) { clearTimeout(gsCloseTimer); gsCloseTimer = 0; }
    modal.classList.add('is-closing');
    gsCloseTimer = setTimeout(() => {
      gsCloseTimer = 0;
      modal.classList.remove('is-closing');
      modal.hidden = true;
      window.dispatchEvent(new CustomEvent('saltline:gunsmith-updated'));
    }, 180);
  }

  document.addEventListener('click', ev => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('[data-act="open-gunsmith"]') : null;
    if (btn) { ev.preventDefault(); ev.stopPropagation(); openGunsmith(); }
  }, true);
  document.getElementById('gs-close-btn').addEventListener('click', closeGunsmith);
  document.querySelectorAll('.gs-tab[data-gstab]').forEach(btn => {
    btn.addEventListener('click', () => {
      gsTab = btn.dataset.gstab;
      document.querySelectorAll('.gs-tab[data-gstab]').forEach(b => {
        const on = (b === btn);
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      const list = getWeaponList(gsTab);
      if (list.length) loadWeapon(list[0].id); else renderWeaponChips();
    });
  });

  document.querySelectorAll('.gs-abtn[data-gsanim]').forEach(b => {
    b.addEventListener('click', () => playPreviewAnim(b.dataset.gsanim));
  });
  btnView.addEventListener('click', () => {
    gsFpsMode = !gsFpsMode;
    btnView.textContent = gsFpsMode ? '视角：第一人称预览' : '视角：360° 改枪台';
    btnView.classList.toggle('active', gsFpsMode);
    if (!gsFpsMode) { gsAdsMode = false; btnAds.textContent = '机瞄预览：关'; btnAds.classList.remove('active'); }
    btnAds.style.display = (gsFpsMode && gsCurModel && !gsCurModel._isMelee) ? '' : 'none';
    if (gsCurModel) setHandsVisible(gsCurModel, gsFpsMode);
  });
  btnAds.addEventListener('click', () => {
    gsAdsMode = !gsAdsMode;
    btnAds.textContent = gsAdsMode ? '机瞄预览：开' : '机瞄预览：关';
    btnAds.classList.toggle('active', gsAdsMode);
  });
  btnAutoRot.addEventListener('click', () => {
    gsAutoRot = !gsAutoRot;
    btnAutoRot.textContent = gsAutoRot ? '自动旋转：开' : '自动旋转：关';
  });
  Object.keys(sels).forEach(k => {
    sels[k].addEventListener('change', () => {
      const api = window.__gunsmith;
      const cfg = api.getConfig(gsCurId);
      cfg[k] = sels[k].value;
      api.save();
      if (gsCurModel && !gsCurModel._isMelee) {
        api.applyToModel(gsRT, gsCurModel, gsCurId, cfg, null);
      }
      api.refreshInGame(gsCurId);
      renderStats();
      showToast('配件已实时挂载并同步局内');
    });
  });
  btnRandom.addEventListener('click', () => {
    const api = window.__gunsmith;
    if (!gsCurModel || gsCurModel._isMelee) return;
    const cfg = api.getConfig(gsCurId);
    Object.keys(sels).forEach(k => {
      if (sels[k].disabled) return;
      const opts = Array.from(sels[k].options).map(o => o.value).filter(v => v !== 'none' && v !== 'std');
      if (opts.length) {
        const pick = opts[Math.floor(Math.random() * opts.length)];
        cfg[k] = pick;
        sels[k].value = pick;
      }
    });
    api.save();
    api.applyToModel(gsRT, gsCurModel, gsCurId, cfg, null);
    api.refreshInGame(gsCurId);
    renderStats();
    showToast('已一键装配随机满配方案！');
  });
  document.getElementById('gs-reset-btn').addEventListener('click', () => {
    const api = window.__gunsmith;
    const cfg = api.getConfig(gsCurId);
    cfg.scope = 'none'; cfg.muzzle = 'none'; cfg.grip = 'none'; cfg.laser = 'none'; cfg.mag = 'std';
    api.save();
    if (gsCurModel && !gsCurModel._isMelee) {
      api.applyToModel(gsRT, gsCurModel, gsCurId, cfg, null);
    }
    api.refreshInGame(gsCurId);
    updateSlotAvailability(gsCurModel, gsCurModel && gsCurModel._isMelee);
    renderStats();
    showToast('已还原原厂配置');
  });
  document.getElementById('gs-equip-btn').addEventListener('click', () => {
    const api = window.__gunsmith;
    const w = api.getAllWeapons().find(x => x.id === gsCurId);
    if (!w) return;
    if (w.kind === 'melee') {
      if (typeof api.equipMelee === 'function') api.equipMelee(gsCurId);
      else api.refreshInGame(gsCurId);
      window.dispatchEvent(new CustomEvent('saltline:gunsmith-updated'));
      showToast('已装备近战「' + w.short + '」');
      return;
    }
    const pairs = (w.cat === 'pistol' ? ['sl-gun3', 'ld-pistol'] : (w.cat === 'sniper' ? ['sl-gun2', 'ld-sniper'] : ['sl-gun1', 'ld-rifle']));
    pairs.forEach(selId => {
      const selEl = document.getElementById(selId);
      if (selEl && Array.from(selEl.options).some(o => o.value === gsCurId)) {
        selEl.value = gsCurId;
        selEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    api.refreshInGame(gsCurId);
    window.dispatchEvent(new CustomEvent('saltline:gunsmith-updated'));
    showToast('已装备「' + w.short + '」');
  });
  canvas.addEventListener('pointerdown', e => { gsDrag = true; gsPx = e.clientX; gsPy = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!gsDrag || gsFpsMode) return;
    gsYaw += (e.clientX - gsPx) * 0.01;
    gsPitch = Math.max(-1.05, Math.min(1.05, gsPitch + (e.clientY - gsPy) * 0.01));
    gsPx = e.clientX; gsPy = e.clientY;
  });
  canvas.addEventListener('pointerup', () => { gsDrag = false; });
  canvas.addEventListener('pointercancel', () => { gsDrag = false; });
  canvas.addEventListener('lostpointercapture', () => { gsDrag = false; });
  canvas.addEventListener('wheel', e => {
    if (gsFpsMode) return;
    e.preventDefault();
    gsDist = Math.max(0.85, Math.min(4.2, gsDist + e.deltaY * 0.002));
  }, { passive: false });
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('keydown', e => { if (e.code === 'Escape' && !modal.hidden) { e.stopPropagation(); closeGunsmith(); } }, true);
})();
