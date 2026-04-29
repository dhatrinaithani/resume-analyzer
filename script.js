/* ==============================
   KaamKundli — Main Script
   ============================== */

/* ── WebGL Lightning Background ── */
(function initLightning() {
  const canvas = document.getElementById('lightning-bg');
  if (!canvas) return;

  const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
  if (!gl) { canvas.style.display = 'none'; return; }

  /* ── resize ── */
  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  window.addEventListener('resize', resize);

  /* ── shaders ── */
  const VERT = `
    attribute vec2 aPos;
    void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
  `;

  const FRAG = `
    precision mediump float;
    uniform vec2  iResolution;
    uniform float iTime;
    uniform float uHue;
    uniform float uXOffset;
    uniform float uSpeed;
    uniform float uIntensity;
    uniform float uSize;

    #define OCTAVES 10

    vec3 hsv2rgb(vec3 c){
      vec3 rgb = clamp(abs(mod(c.x*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0);
      return c.z * mix(vec3(1.0), rgb, c.y);
    }
    float hash11(float p){
      p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p);
    }
    float hash12(vec2 p){
      vec3 p3 = fract(vec3(p.xyx)*.1031);
      p3 += dot(p3, p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
    float noise(vec2 p){
      vec2 ip=floor(p), fp=fract(p);
      float a=hash12(ip), b=hash12(ip+vec2(1,0)),
            c=hash12(ip+vec2(0,1)), d=hash12(ip+vec2(1,1));
      vec2 t=smoothstep(0.0,1.0,fp);
      return mix(mix(a,b,t.x),mix(c,d,t.x),t.y);
    }
    float fbm(vec2 p){
      float v=0.0, a=0.5;
      for(int i=0;i<OCTAVES;i++){
        v += a*noise(p);
        p  = rot(0.45)*p*2.0;
        a *= 0.5;
      }
      return v;
    }
    void main(){
      vec2 uv = gl_FragCoord.xy / iResolution.xy;
      uv = 2.0*uv - 1.0;
      uv.x *= iResolution.x / iResolution.y;
      uv.x += uXOffset;

      float t = iTime * uSpeed;
      uv += 2.0*fbm(uv*uSize + 0.8*t) - 1.0;

      float dist  = abs(uv.x);
      vec3  base  = hsv2rgb(vec3(uHue/360.0, 0.75, 0.9));
      float flick = mix(0.0, 0.07, hash11(t));
      vec3  col   = base * (flick / max(dist, 0.001)) * uIntensity;
      col = pow(col, vec3(1.1));

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(src, type) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('Lightning shader error:', gl.getShaderInfoLog(s));
      gl.deleteShader(s); return null;
    }
    return s;
  }

  const vs = compile(VERT, gl.VERTEX_SHADER);
  const fs = compile(FRAG, gl.FRAGMENT_SHADER);
  if (!vs || !fs) return;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('Lightning link error:', gl.getProgramInfoLog(prog)); return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER,
    new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = {
    res  : gl.getUniformLocation(prog, 'iResolution'),
    time : gl.getUniformLocation(prog, 'iTime'),
    hue  : gl.getUniformLocation(prog, 'uHue'),
    xOff : gl.getUniformLocation(prog, 'uXOffset'),
    speed: gl.getUniformLocation(prog, 'uSpeed'),
    inten: gl.getUniformLocation(prog, 'uIntensity'),
    size : gl.getUniformLocation(prog, 'uSize'),
  };

  /* ── brand-matched params ── */
  const HUE       = 160;   /* emerald ~#10b981  */
  const SPEED     = 0.35;  /* slow atmospheric  */
  const INTENSITY = 0.08;  /* subtle glow        */
  const SIZE      = 1.0;
  const X_OFFSET  = 0.0;

  const t0 = performance.now();
  let raf;

  function render() {
    resize();
    gl.uniform2f(u.res,   canvas.width, canvas.height);
    gl.uniform1f(u.time,  (performance.now() - t0) / 1000);
    gl.uniform1f(u.hue,   HUE);
    gl.uniform1f(u.xOff,  X_OFFSET);
    gl.uniform1f(u.speed, SPEED);
    gl.uniform1f(u.inten, INTENSITY);
    gl.uniform1f(u.size,  SIZE);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    raf = requestAnimationFrame(render);
  }
  raf = requestAnimationFrame(render);

  /* pause when tab hidden to save GPU */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else raf = requestAnimationFrame(render);
  });
})();

/* ── Navbar scroll effect ── */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 40);
  updateActiveNav();
});

function updateActiveNav() {
  const sections = ['features','upload','dashboard','rewrite','team'];
  const links = document.querySelectorAll('.nav-links a');
  let current = '';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - 120) current = id;
  });
  links.forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === '#' + current);
  });
}

/* ── Scroll Reveal ── */
const reveals = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.12 });
reveals.forEach(r => observer.observe(r));

/* ── Spotlight cursor tracking ── */
document.querySelectorAll('.spotlight-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', (e.clientX - rect.left) + 'px');
    card.style.setProperty('--mouse-y', (e.clientY - rect.top) + 'px');
  });
});

/* ── Drag & Drop ── */
const dropZone = document.getElementById('dropZone');
let resumeLoaded = false;
const heroHints = [
  'Add TypeScript to strengthen your frontend profile.',
  'Show impact numbers for your last React project.',
  'Mention Docker & CI/CD to pass ATS filters.',
  'Use strong verbs like built, launched, reduced and scaled.'
];
let heroHintIndex = 0;

function cycleHeroHint() {
  const hintEl = document.getElementById('heroHint');
  if (!hintEl) return;
  heroHintIndex = (heroHintIndex + 1) % heroHints.length;
  hintEl.textContent = heroHints[heroHintIndex];
}

['dragenter','dragover'].forEach(ev => {
  dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
});
['dragleave','drop'].forEach(ev => {
  dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.classList.remove('drag-over'); });
});
dropZone.addEventListener('drop', e => {
  const file = e.dataTransfer.files[0];
  if (file) processFile(file);
});

function handleFile(input) {
  if (input.files[0]) processFile(input.files[0]);
}

function processFile(file) {
  const allowed = ['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!allowed.includes(file.type) && !file.name.match(/\.(pdf|docx)$/i)) {
    showStatus('❌ Please upload a PDF or DOCX file.', '#ef4444'); return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showStatus('❌ File too large. Max 5MB.', '#ef4444'); return;
  }
  resumeLoaded = true;
  showStatus('✅ ' + file.name + ' uploaded!', '#10b981');
  animateProgress();
}

function showStatus(msg, color) {
  const el = document.getElementById('fileStatus');
  el.textContent = msg;
  el.style.color = color;
  el.style.display = 'block';
}

function animateProgress() {
  const wrap = document.getElementById('progressWrap');
  const fill = document.getElementById('progressFill');
  wrap.style.display = 'block';
  fill.style.width = '0%';
  setTimeout(() => { fill.style.width = '100%'; }, 50);
  fill.style.transition = 'width 1.2s cubic-bezier(0.16,1,0.3,1)';
}

/* ── Analysis flow ── */
function runAnalysis() {
  const jd = document.getElementById('jdInput').value.trim();
  if (!resumeLoaded && !jd) {
    openModal('Heads up!', 'Please upload your resume and paste a job description first.'); return;
  }
  if (!resumeLoaded) {
    openModal('Missing Resume', 'Please upload your resume (PDF or DOCX) before analysing.'); return;
  }
  if (!jd) {
    openModal('Missing JD', 'Please paste the job description to analyse against.'); return;
  }
  openModal('Analysing your resume…', 'AI is scanning your resume against the job description.');
  animateModalProgress(() => {
    closeModal();
    const score = Math.floor(Math.random() * 30) + 55; // demo: 55–84
    animateScore(score);
    updateSkillMatrix(jd);
    document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
  });
}

function animateModalProgress(cb) {
  const fill = document.getElementById('modalProgress');
  fill.style.transition = 'none'; fill.style.width = '0%';
  setTimeout(() => {
    fill.style.transition = 'width 2.5s cubic-bezier(0.16,1,0.3,1)';
    fill.style.width = '100%';
    setTimeout(cb, 2600);
  }, 50);
}

/* ── Score gauge animation ── */
function animateScore(score) {
  const arc = document.getElementById('scoreArc');
  const numEl = document.getElementById('scoreNum');
  const descEl = document.getElementById('scoreDesc');
  const circum = 452;
  const offset = circum - (score / 100) * circum;
  arc.style.strokeDashoffset = offset;

  let current = 0;
  const interval = setInterval(() => {
    current = Math.min(current + 2, score);
    numEl.textContent = current;
    if (current >= score) clearInterval(interval);
  }, 30);

  let desc = '', color = '#10b981';
  if (score >= 80) { desc = 'Excellent match! Strong candidate for this role.'; }
  else if (score >= 60) { desc = 'Good match. A few improvements can push you to the top.'; color = '#f59e0b'; }
  else { desc = 'Needs work. Follow the skill gap recommendations below.'; color = '#ef4444'; }
  descEl.textContent = desc;
  arc.style.stroke = color;
}

/* ── Skill matrix (demo with JD keywords) ── */
function updateSkillMatrix(jd) {
  const jdLower = jd.toLowerCase();
  const allSkills = {
    matched: [], weak: [], missing: []
  };
  const skillMap = [
    { name:'React', kw:['react'] },
    { name:'JavaScript', kw:['javascript','js'] },
    { name:'TypeScript', kw:['typescript','ts'] },
    { name:'Node.js', kw:['node','nodejs'] },
    { name:'Python', kw:['python'] },
    { name:'Docker', kw:['docker','container'] },
    { name:'AWS', kw:['aws','amazon web'] },
    { name:'GraphQL', kw:['graphql'] },
    { name:'SQL', kw:['sql','mysql','postgres'] },
    { name:'Git', kw:['git','github'] },
    { name:'CSS', kw:['css','tailwind','scss'] },
    { name:'REST APIs', kw:['rest api','api','restful'] },
    { name:'CI/CD', kw:['ci/cd','github actions','jenkins'] },
    { name:'Machine Learning', kw:['machine learning','ml','ai'] },
  ];
  const mySkills = ['react','javascript','html','css','git']; // simulated resume skills

  skillMap.forEach(s => {
    const inJD = s.kw.some(k => jdLower.includes(k));
    if (!inJD) return;
    const inResume = mySkills.some(r => s.kw.some(k => r.includes(k) || k.includes(r)));
    if (inResume) allSkills.matched.push(s.name);
    else if (Math.random() > 0.6) allSkills.weak.push(s.name);
    else allSkills.missing.push(s.name);
  });

  if (!allSkills.matched.length) allSkills.matched = ['JavaScript','HTML/CSS','Git'];
  if (!allSkills.missing.length) allSkills.missing = ['TypeScript','Docker'];

  renderTags('matchedTags', allSkills.matched, 'matched');
  renderTags('weakTags', allSkills.weak, 'weak');
  renderTags('missingTags', allSkills.missing, 'missing');

  document.getElementById('insightMatch').textContent = allSkills.matched.length;
  document.getElementById('insightMiss').textContent = allSkills.missing.length;
  document.getElementById('insightBuzz').textContent = Math.floor(Math.random()*5)+5;
}

function renderTags(id, skills, cls) {
  const el = document.getElementById(id);
  el.innerHTML = skills.map(s => `<span class="skill-tag ${cls}">${s}</span>`).join('');
}

/* ── Count-up for table ── */
function countUp(el, target, suffix) {
  let val = 0;
  const step = Math.ceil(target / 40);
  const iv = setInterval(() => {
    val = Math.min(val + step, target);
    el.textContent = val + (suffix || '');
    if (val >= target) clearInterval(iv);
  }, 30);
}

const tableObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      document.querySelectorAll('.em-val[data-count]').forEach(el => {
        countUp(el, parseInt(el.dataset.count), el.textContent.includes('s') ? 's' : '');
      });
      tableObserver.disconnect();
    }
  });
}, { threshold: 0.3 });
const bench = document.getElementById('benchmark');
if (bench) tableObserver.observe(bench);

/* ── Feedback toggle ── */
let currentMode = 'friendly';
function setMode(mode) {
  currentMode = mode;
  document.getElementById('friendlyBtn').classList.toggle('active', mode === 'friendly');
  document.getElementById('brutalBtn').classList.toggle('active', mode === 'brutal');

  [1,2,3,4].forEach(i => {
    const f = document.getElementById(`fb${i}-friendly`);
    const b = document.getElementById(`fb${i}-brutal`);
    if (f) f.style.display = mode === 'friendly' ? '' : 'none';
    if (b) b.style.display = mode === 'brutal' ? '' : 'none';
  });

  // Update card styles
  document.querySelectorAll('.feedback-card').forEach(card => {
    card.classList.remove('friendly','brutal');
    card.classList.add(mode);
  });

  // Update emojis
  const emojis = mode === 'friendly' ? ['🌟','💡','✏️','🎯'] : ['💀','🔥','⚡','🗡️'];
  document.querySelectorAll('.fb-emoji').forEach((el, i) => { el.textContent = emojis[i] || ''; });
}

/* ── Demo mode ── */
function loadDemo() {
  resumeLoaded = true;
  document.getElementById('jdInput').value = `We are looking for a Frontend Developer with strong experience in React, TypeScript, and modern JavaScript. The ideal candidate will have exposure to Node.js, REST APIs, Git, Docker, and CI/CD pipelines. Experience with GraphQL and AWS is a plus.`;
  showStatus('✅ demo_resume.pdf loaded!', '#10b981');
  document.getElementById('progressWrap').style.display = 'block';
  const fill = document.getElementById('progressFill');
  fill.style.transition = 'none'; fill.style.width = '0%';
  setTimeout(() => {
    fill.style.transition = 'width 1.2s cubic-bezier(0.16,1,0.3,1)';
    fill.style.width = '100%';
  }, 50);
  document.getElementById('upload').scrollIntoView({ behavior: 'smooth' });
}

/* ── Modal helpers ── */
function openModal(title, sub) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalSub').textContent = sub;
  document.getElementById('modalProgress').style.width = '0%';
  document.getElementById('modal').classList.add('active');
}
function closeModal() {
  document.getElementById('modal').classList.remove('active');
}
document.getElementById('modal').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

/* ── Download stub ── */
function downloadResume() {
  const content = `OPTIMISED RESUME — KaamKundli AI Rewrite\n\nExperience\n----------\nFrontend Developer — XYZ Corp (2022–Present)\n• Architected and shipped 12+ responsive React components, reducing page load time by 34%\n• Led bug triage across 3 product cycles, resolving 60+ issues and improving user retention by 18%\n• Engineered reusable UI library adopted across 4 product teams\n• Automated CI/CD pipeline integration using GitHub Actions\n\nSkills\n------\nReact · TypeScript · JavaScript · HTML5 · CSS3 · Git · Node.js · REST APIs`;
  const blob = new Blob([content], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'KaamKundli_Optimised_Resume.txt';
  a.click();
}

/* ── Smooth scroll helper ── */
function scrollTo(selector) {
  const el = document.querySelector(selector);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

/* ── Keyboard nav ── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  // Stagger feature cards animation on page load
  setTimeout(() => {
    document.querySelectorAll('.reveal').forEach(el => {
      if (el.getBoundingClientRect().top < window.innerHeight) {
        el.classList.add('visible');
      }
    });
  }, 200);

  // Rotate hero suggestion hints to keep the right side interactive
  setInterval(cycleHeroHint, 4000);
});
