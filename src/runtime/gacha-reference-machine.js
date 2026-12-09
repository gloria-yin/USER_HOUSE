import { GACHA_VIEW_HTML, GACHA_VIEW_CSS } from './gacha-reference-view.js?v=5.0.0';

// Canvas capsules, collisions, mechanical audio, gold leaf, and sequence timings
// are transplanted from code_artifact (2).html. Only the rewards and host controls differ.
export function mountGachaReference(host, options) {
  const window = host.ownerDocument.defaultView;
  const root = host.attachShadow({ mode:'open' });
  const style = host.ownerDocument.createElement('style');
  style.textContent = GACHA_VIEW_CSS;
  root.appendChild(style);
  const template = host.ownerDocument.createElement('template');
  template.innerHTML = GACHA_VIEW_HTML;
  root.appendChild(template.content.cloneNode(true));
  const find = id => root.getElementById(id);
  const requestAnimationFrame = callback => window.requestAnimationFrame(callback);
  const cancelAnimationFrame = id => window.cancelAnimationFrame(id);
  let destroyed = false, state = 'IDLE', results = [], resultIndex = 0;
  const timers = new Set();
  const later = (fn, ms) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!destroyed && host.isConnected) fn();
    }, ms);
    timers.add(id);
    return id;
  };
      class MechanicalAudio {
        constructor() {
          this.ctx = null;
          this.muted = false;
        }

        ensureContext() {
          if (this.muted) return null;
          if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
          }
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
          return this.ctx;
        }

        // 齿轮咔哒声（棘轮机械感）
        playRatchet(timeOffset = 0, pitch = 1) {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime + timeOffset;

          // 短促金属敲击
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(620 * pitch, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.14, now + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.055);
        }

        // 连续旋转齿轮序列
        playCrankSequence() {
          const times = [0.04, 0.16, 0.29, 0.43, 0.58, 0.74, 0.90];
          times.forEach((t, i) => {
            this.playRatchet(t, 0.92 + (i % 3) * 0.07);
          });
        }

        // 扭蛋滚落撞击金属挡板声
        playCapsuleDrop() {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const bounces = [
            { t: 0.05, freq: 210, amp: 0.16 },
            { t: 0.24, freq: 260, amp: 0.11 },
            { t: 0.39, freq: 300, amp: 0.07 }
          ];
          bounces.forEach(({ t, freq, amp }) => {
            const now = ctx.currentTime + t;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.09);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(amp, now + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.11);
          });
        }

        // 开蛋清脆弹开 + 典雅和弦提示
        playCapsulePop(isLegendary = false) {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;

          // 清脆“啵”弹开声
          const popOsc = ctx.createOscillator();
          const popGain = ctx.createGain();
          popOsc.type = 'sine';
          popOsc.frequency.setValueAtTime(240, now);
          popOsc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
          popGain.gain.setValueAtTime(0.001, now);
          popGain.gain.linearRampToValueAtTime(0.18, now + 0.01);
          popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          popOsc.connect(popGain);
          popGain.connect(ctx.destination);
          popOsc.start(now);
          popOsc.stop(now + 0.1);

          // 柔和八音盒/黄铜钟琴音
          const notes = isLegendary ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
          notes.forEach((freq, idx) => {
            const t = now + 0.08 + idx * 0.065;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.07, t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.78);
          });
        }
      }

      const audio = new MechanicalAudio();

      const domeCanvas = root.getElementById('domeCanvas');
      const domeCtx = domeCanvas.getContext('2d');

      const CAPSULE_PALETTE = [
        ['#B35C44', '#EDE5D5'], // 陶土红
        ['#C8A45D', '#F2EBD9'], // 复古金
        ['#647B8C', '#EDE5D5'], // 雾霾蓝
        ['#6E8473', '#EDE5D5'], // 鼠尾草绿
        ['#7D2E35', '#F0E9DC'], // 酒红
        ['#23201C', '#D6B46A']  // 典藏黑金
      ];

      let domeSize = 272;
      let capsules = [];
      let agitatorTimer = 0;

      function initDomePhysics() {
        const rect = { width:domeCanvas.clientWidth };
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        domeSize = rect.width || 272;
        domeCanvas.width = domeSize * dpr;
        domeCanvas.height = domeSize * dpr;
        domeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (capsules.length === 0) {
          const count = 16;
          const r = domeSize * 0.082;
          for (let i = 0; i < count; i++) {
            // 少量黑金典藏蛋
            const paletteIdx = i < 2 ? 5 : (i % 5);
            const angle = (Math.PI * 2 * i) / count;
            const dist = domeSize * (0.12 + (i % 3) * 0.08);
            capsules.push({
              x: domeSize / 2 + Math.cos(angle) * dist,
              y: domeSize * 0.52 + Math.sin(angle) * dist * 0.6,
              vx: (Math.random() - 0.5) * 1.2,
              vy: (Math.random() - 0.5) * 1.2,
              r,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 0.04,
              colors: CAPSULE_PALETTE[paletteIdx],
              isGold: paletteIdx === 5
            });
          }
        }
      }

      function agitateCapsules() {
        agitatorTimer = 68; // 约 1.1 秒持续搅拌
        capsules.forEach((c) => {
          c.vx += (Math.random() - 0.5) * 9;
          c.vy -= 4 + Math.random() * 6;
          c.vrot += (Math.random() - 0.5) * 0.35;
        });
      }

      function stepDomePhysics() {
        const cx = domeSize / 2;
        const cy = domeSize / 2;
        const maxR = domeSize / 2 - 4;
        const gravity = 0.28;

        if (agitatorTimer > 0) {
          agitatorTimer--;
          // 底部旋转搅拌力
          capsules.forEach((c) => {
            const dx = c.x - cx;
            const dy = c.y - cy;
            if (dy > 0) {
              c.vx += -dy * 0.008 + (Math.random() - 0.5) * 1.2;
              c.vy += dx * 0.006 - 0.55;
              c.vrot += (Math.random() - 0.5) * 0.05;
            }
          });
        }

        // 位置更新与球壁碰撞
        for (let i = 0; i < capsules.length; i++) {
          const c = capsules[i];
          c.vy += gravity;
          c.vx *= 0.985;
          c.vy *= 0.985;
          c.vrot *= 0.96;

          c.x += c.vx;
          c.y += c.vy;
          c.rot += c.vrot;

          const dx = c.x - cx;
          const dy = c.y - cy;
          const dist = Math.hypot(dx, dy);
          const limit = maxR - c.r;
          if (dist > limit && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            c.x = cx + nx * limit;
            c.y = cy + ny * limit;

            const dot = c.vx * nx + c.vy * ny;
            if (dot > 0) {
              c.vx -= 1.45 * dot * nx;
              c.vy -= 1.45 * dot * ny;
              c.vrot += (c.vx * -ny + c.vy * nx) * 0.015;
            }
          }
        }

        // 胶囊间弹性碰撞（迭代两次提升稳定性）
        for (let iter = 0; iter < 2; iter++) {
          for (let i = 0; i < capsules.length; i++) {
            for (let j = i + 1; j < capsules.length; j++) {
              const a = capsules[i];
              const b = capsules[j];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.hypot(dx, dy);
              const minDist = a.r + b.r;
              if (dist < minDist && dist > 0.001) {
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = (minDist - dist) * 0.5;
                a.x -= nx * overlap;
                a.y -= ny * overlap;
                b.x += nx * overlap;
                b.y += ny * overlap;

                const rvx = b.vx - a.vx;
                const rvy = b.vy - a.vy;
                const velAlongNormal = rvx * nx + rvy * ny;
                if (velAlongNormal < 0) {
                  const impulse = -velAlongNormal * 0.65;
                  a.vx -= impulse * nx;
                  a.vy -= impulse * ny;
                  b.vx += impulse * nx;
                  b.vy += impulse * ny;
                }
              }
            }
          }
        }
      }

      function drawDome() {
        domeCtx.clearRect(0, 0, domeSize, domeSize);

        // 底部柔和底影
        const bgGrad = domeCtx.createRadialGradient(
          domeSize * 0.5, domeSize * 0.88, 10,
          domeSize * 0.5, domeSize * 0.85, domeSize * 0.55
        );
        bgGrad.addColorStop(0, 'rgba(30, 26, 20, 0.22)');
        bgGrad.addColorStop(1, 'rgba(30, 26, 20, 0)');
        domeCtx.fillStyle = bgGrad;
        domeCtx.fillRect(0, 0, domeSize, domeSize);

        capsules.forEach((c) => {
          domeCtx.save();
          domeCtx.translate(c.x, c.y);
          domeCtx.rotate(c.rot);

          // 上半蛋壳
          domeCtx.beginPath();
          domeCtx.arc(0, 0, c.r, Math.PI, 0);
          domeCtx.closePath();
          domeCtx.fillStyle = c.colors[0];
          domeCtx.fill();

          // 下半蛋壳
          domeCtx.beginPath();
          domeCtx.arc(0, 0, c.r, 0, Math.PI);
          domeCtx.closePath();
          domeCtx.fillStyle = c.colors[1];
          domeCtx.fill();

          // 中缝细线
          domeCtx.beginPath();
          domeCtx.moveTo(-c.r, 0);
          domeCtx.lineTo(c.r, 0);
          domeCtx.strokeStyle = 'rgba(20, 16, 12, 0.28)';
          domeCtx.lineWidth = 1.1;
          domeCtx.stroke();

          // 球体立体高光与暗部
          const shade = domeCtx.createRadialGradient(-c.r * 0.35, -c.r * 0.35, c.r * 0.1, 0, 0, c.r);
          shade.addColorStop(0, c.isGold ? 'rgba(255, 245, 204, 0.55)' : 'rgba(255, 255, 255, 0.38)');
          shade.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
          shade.addColorStop(1, 'rgba(15, 12, 8, 0.34)');
          domeCtx.beginPath();
          domeCtx.arc(0, 0, c.r, 0, Math.PI * 2);
          domeCtx.fillStyle = shade;
          domeCtx.fill();

          domeCtx.restore();
        });
      }

      let domeFrames = 0, domeAnimationId = 0;
      function animateDome() {
        if (destroyed || !host.isConnected) return;
        stepDomePhysics(); drawDome();
        if (--domeFrames > 0) domeAnimationId = window.requestAnimationFrame(animateDome);
        else domeAnimationId = 0;
      }
      function runDome() {
        domeFrames = 150;
        if (!domeAnimationId) domeAnimationId = window.requestAnimationFrame(animateDome);
      }

      const particleCanvas = root.getElementById('particleCanvas');
      const pCtx = particleCanvas.getContext('2d');
      let goldParticles = [];
      let particleAnimId = null;

      function spawnGoldLeaf(isLegendary) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        particleCanvas.width = window.innerWidth * dpr;
        particleCanvas.height = window.innerHeight * dpr;
        pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const count = isLegendary ? 48 : 28;
        const colors = ['#E8CF96', '#C8A45D', '#F5E7C4', '#A6823C'];

        goldParticles = [];
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.6 + Math.random() * (isLegendary ? 5.2 : 3.8);
          goldParticles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            size: 2.5 + Math.random() * 4,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.16,
            alpha: 1,
            color: colors[i % colors.length]
          });
        }

        if (particleAnimId) cancelAnimationFrame(particleAnimId);
        renderParticles();
      }

      function renderParticles() {
        if (destroyed || !host.isConnected) return;
        pCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        let alive = 0;
        goldParticles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.06;
          p.vx *= 0.98;
          p.rot += p.vrot;
          p.alpha -= 0.015;

          if (p.alpha > 0) {
            alive++;
            pCtx.save();
            pCtx.globalAlpha = p.alpha;
            pCtx.translate(p.x, p.y);
            pCtx.rotate(p.rot);
            pCtx.fillStyle = p.color;
            // 菱形/金箔碎片
            pCtx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
            pCtx.restore();
          }
        });

        if (alive > 0) {
          particleAnimId = requestAnimationFrame(renderParticles);
        } else {
          pCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        }
      }


  const drawBtn=find('drawBtn'), drawFiveBtn=find('drawFiveBtn'), crankBtn=find('crankBtn');
  const crankHandle=find('crankHandle'), statusText=find('machineStatusText');
  const chuteFlap=find('chuteFlap'),trayCapsule=find('trayCapsule');
  const trayCapsuleTop=find('trayCapsuleTop'),trayCapsuleBottom=find('trayCapsuleBottom');
  const revealOverlay=find('revealOverlay'), openingStage=find('openingStage'),stageCapsule=find('stageCapsule');
  const stageShellTop=find('stageShellTop'),stageShellBottom=find('stageShellBottom');
  const cardWrapper=find('curioCardWrapper'),card=find('curioCard'),closeBtn=find('closeCardBtn');
  const setState = value => { state=value; host.dataset.gachaState=value; };
  const refreshPoints = () => { find('pointsValue').textContent=String(options.points()); };
  const setBusy = busy => {
    for(const id of ['drawBtn','drawFiveBtn','crankBtn','recordsBtn','shopBtn'])find(id).disabled=busy;
  };
  const capsuleColors = result => result.type==='prop'
    ? CAPSULE_PALETTE[resultIndex % 5]
    : CAPSULE_PALETTE[5];

  function fitLayout(){
    if(destroyed)return;
    const stage=root.querySelector('.gacha-stage'),layout=find('machineLayout');
    // The reference dimensions remain intact; scale the whole machine together
    // with a safety margin. The layout includes the base shadow and draw
    // buttons, so fitting against the raw stage edge can still clip on PC.
    const desktop=stage.clientWidth>=640;
    const maxScale=desktop?.84:.94;
    const margin=desktop?28:16;
    const scale=Math.min(maxScale,(stage.clientWidth-margin)/layout.offsetWidth,(stage.clientHeight-margin)/layout.offsetHeight);
    layout.style.setProperty('--machine-scale',String(Math.max(.1,scale)));
    const maxHeight=window.innerHeight-28;
    const cardHeight=card.offsetHeight;
    const opening=find('openingStage');
    const cardScale=cardHeight?Math.min(1,maxHeight/cardHeight):1;
    cardWrapper.style.zoom=String(cardScale);
    opening.style.zoom=String(Math.min(1,maxHeight/180));
  }

  function renderCard(result){
    const isProp=result.type==='prop', isAsset=!isProp;
    cardWrapper.classList.toggle('is-prop',isProp);
    card.classList.toggle('rare-sheen',isAsset);
    find('cardSerial').textContent=(resultIndex+1)+' / '+results.length;
    const rarity=find('cardRarity');
    rarity.textContent=isProp?'纸条':result.type==='duplicate'?'重复物品':'物品';
    rarity.className='rarity-stamp text-[11px] font-semibold tracking-[0.2em] px-2 py-0.5 rounded-sm '+(isAsset?'asset-stamp':'prop-stamp');
    // The adapter supplies Chinese names freshly resolved from the catalog,
    // including historical rewards that stored an English display label.
    find('cardName').textContent=result.title;
    find('cardLatin').textContent=isProp?'游戏：'+result.game:'';
    find('cardDesc').textContent=result.description;
    const illustration=find('cardIllustration');
    illustration.replaceChildren();
    if(result.image){
      const img=host.ownerDocument.createElement('img');
      img.src=result.image;img.alt=isProp?result.game:result.title;
      illustration.appendChild(img);
    }else{
      illustration.textContent=result.icon||'✉';
    }
    find('newBadge').classList.add('hidden');
    closeBtn.textContent=resultIndex<results.length-1?'继续':'完成';
  }

  function revealCurrent(){
    setState('OPENING');
    host.classList.add('gacha-reveal-open');
    const result=results[resultIndex], colors=capsuleColors(result);
    stageShellTop.style.background=colors[0];stageShellBottom.style.background=colors[1];
    stageCapsule.classList.remove('capsule-split','stage-capsule-shaking');
    openingStage.classList.remove('hidden');
    cardWrapper.classList.add('hidden');cardWrapper.classList.remove('card-reveal-anim');
    revealOverlay.classList.remove('hidden');revealOverlay.classList.add('flex');
    fitLayout();
    later(()=>stageCapsule.classList.add('stage-capsule-shaking'),120);
    later(()=>{
      stageCapsule.classList.remove('stage-capsule-shaking');
      stageCapsule.classList.add('capsule-split');
      audio.playCapsulePop(result.type!=='prop');
      spawnGoldLeaf(result.type!=='prop');
      later(()=>{
        setState('REVEALED');openingStage.classList.add('hidden');renderCard(result);
        cardWrapper.classList.remove('hidden');cardWrapper.classList.add('card-reveal-anim');fitLayout();
      },340);
    },680);
  }

  function startSequence(count){
    if(state!=='IDLE')return;
    const pulled=options.pull(count);
    if(!pulled?.length)return;
    results=pulled;resultIndex=0;refreshPoints();setBusy(true);setState('CRANKING');
    statusText.textContent='ROTATING · 齿轮咬合中...';
    crankHandle.classList.remove('cranking');void crankHandle.offsetWidth;crankHandle.classList.add('cranking');
    agitateCapsules();runDome();audio.playCrankSequence();
    later(()=>{
      setState('DROPPING');statusText.textContent='DISPENSING · 胶囊滚落';
      const colors=capsuleColors(results[0]);
      trayCapsuleTop.style.background=colors[0];trayCapsuleBottom.style.background=colors[1];
      chuteFlap.classList.add('open');trayCapsule.classList.remove('falling');
      void trayCapsule.offsetWidth;trayCapsule.classList.add('falling');
      audio.playCapsuleDrop();later(()=>chuteFlap.classList.remove('open'),420);
    },1150);
    later(revealCurrent,2050);
  }

  closeBtn.onclick=()=>{
    if(state!=='REVEALED')return;
    if(resultIndex<results.length-1){resultIndex++;revealCurrent();return;}
    revealOverlay.classList.add('hidden');revealOverlay.classList.remove('flex');
    host.classList.remove('gacha-reveal-open');
    trayCapsule.classList.remove('falling');crankHandle.classList.remove('cranking');
    statusText.textContent='CLICK CRANK · 轻旋启封';setBusy(false);setState('IDLE');refreshPoints();
  };
  drawBtn.onclick=()=>startSequence(1);drawFiveBtn.onclick=()=>startSequence(5);crankBtn.onclick=()=>startSequence(1);
  find('recordsBtn').onclick=()=>options.records();
  find('shopBtn').onclick=()=>options.shop();
  const resizeObserver = new window.ResizeObserver(()=>{fitLayout();});
  resizeObserver.observe(host);
  const mutationObserver = new window.MutationObserver(()=>{if(!host.isConnected)destroy();});
  mutationObserver.observe(host.ownerDocument.body,{childList:true,subtree:true});
  function onResize(){fitLayout();}
  window.addEventListener('resize',onResize);
  function destroy(){
    if(destroyed)return;destroyed=true;
    timers.forEach(id=>window.clearTimeout(id));timers.clear();
    cancelAnimationFrame(domeAnimationId);cancelAnimationFrame(particleAnimId);
    resizeObserver.disconnect();mutationObserver.disconnect();window.removeEventListener('resize',onResize);
    if(audio.ctx)audio.ctx.close().catch(()=>{});
    if(revealOverlay.parentNode)revealOverlay.classList.add('hidden');
    host.classList.remove('gacha-reveal-open');
  }
  initDomePhysics();
  // Settle the reference physics synchronously once; the machine stays still at rest.
  for(let i=0;i<240;i++)stepDomePhysics();
  drawDome();refreshPoints();setState('IDLE');fitLayout();
  return {destroy,root};
}
