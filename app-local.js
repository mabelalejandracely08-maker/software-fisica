(() => {
  'use strict';

  /* ---------------- 1. Theme toggle & iframe sync ---------------- */
  const root = document.documentElement;
  const themeBtn = document.querySelector('header button[aria-label*="modo"]');
  const SUN_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun h-4 w-4" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
  const MOON_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon h-4 w-4" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>';

  function syncIframesTheme(isDark) {
    const theme = isDark ? 'dark' : 'light';
    document.querySelectorAll('iframe[data-sync-theme]').forEach((el) => {
      try {
        el.contentDocument?.documentElement.setAttribute('data-theme', theme);
      } catch {
        // Ignore cross-origin / file:// restrictions if applicable
      }
      try {
        el.contentWindow?.postMessage({ type: 'onda-theme', theme }, '*');
      } catch {}
    });
  }

  function applyTheme(isDark) {
    root.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('tema', isDark ? 'dark' : 'light');
    } catch {}
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', isDark ? 'Cambiar a modo día' : 'Cambiar a modo noche');
      const thumb = themeBtn.querySelector('span');
      if (thumb) {
        thumb.classList.toggle('translate-x-7', isDark);
        thumb.innerHTML = isDark ? MOON_SVG : SUN_SVG;
      }
    }
    syncIframesTheme(isDark);
  }

  let initialDark = false;
  try {
    const saved = localStorage.getItem('tema');
    initialDark = saved
      ? saved === 'dark'
      : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {}
  applyTheme(initialDark);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      applyTheme(!root.classList.contains('dark'));
    });
  }

  document.querySelectorAll('iframe[data-sync-theme]').forEach((el) => {
    el.addEventListener('load', () => {
      syncIframesTheme(root.classList.contains('dark'));
    });
  });

  /* ---------------- Helpers ---------------- */
  const I0 = 1e-12;
  function fmt(x, dec = 3) {
    return Math.abs(x) < 0.01 || Math.abs(x) >= 1e4 ? x.toExponential(2) : x.toFixed(dec);
  }

  function findHeadingCard(sectionId, prefix) {
    const sec = document.getElementById(sectionId);
    if (!sec) return null;
    for (const h3 of sec.querySelectorAll('h3')) {
      if (h3.textContent.trim().startsWith(prefix)) {
        return h3.closest('.rounded-3xl');
      }
    }
    return null;
  }

  /* ---------------- 2. Laboratorio 1: Ley del inverso del cuadrado ---------------- */
  const lab1Card = findHeadingCard('laboratorios', 'Laboratorio 1');
  if (lab1Card) {
    const svg = lab1Card.querySelector('svg');
    const ranges = lab1Card.querySelectorAll('input[type="range"]');
    const powerSlider = ranges[0];
    const distSlider = ranges[1];
    const labelSpans = lab1Card.querySelectorAll('label > span');
    const powerLabel = labelSpans[0];
    const distLabel = labelSpans[1];
    const readouts = lab1Card.querySelectorAll('.font-display.text-xl.font-bold');
    const intensityOut = readouts[0];
    const levelOut = readouts[1];
    const buttons = lab1Card.querySelectorAll('button');
    const addBtn = buttons[0];
    const clearBtn = buttons[1];
    const tbody = lab1Card.querySelector('tbody');

    const distLine = svg?.querySelector('line');
    const svgTexts = svg ? Array.from(svg.querySelectorAll('text')) : [];
    const distText = svgTexts[1];
    const micGroup = svg?.querySelector('g');
    const micCircle = micGroup?.querySelector('circle');
    const micText = micGroup?.querySelector('text');

    let P = 0.5;
    let r = 2.0;
    let rows = [];
    let dragging = false;

    function renderLab1() {
      const I = P / (4 * Math.PI * r * r);
      const beta = 10 * Math.log10(I / I0);
      const micX = 60 + (r / 10) * 620;

      if (powerLabel) powerLabel.textContent = `Potencia de la fuente: ${P.toFixed(2)} W`;
      if (distLabel) distLabel.textContent = `Distancia: ${r.toFixed(2)} m`;
      if (powerSlider) powerSlider.value = String(P);
      if (distSlider) distSlider.value = String(r);
      if (intensityOut) intensityOut.textContent = `${fmt(I)} W/m²`;
      if (levelOut) levelOut.textContent = `${beta.toFixed(1)} dB`;

      if (distLine) distLine.setAttribute('x2', String(micX));
      if (distText) {
        distText.setAttribute('x', String((60 + micX) / 2));
        distText.textContent = `r = ${r.toFixed(2)} m`;
      }
      if (micCircle) micCircle.setAttribute('cx', String(micX));
      if (micText) micText.setAttribute('x', String(micX));
    }

    function renderLab1Table() {
      if (!tbody) return;
      if (rows.length === 0) {
        tbody.innerHTML =
          '<tr><td colspan="6" class="p-3 text-center text-muted-foreground">Sin mediciones todavía.</td></tr>';
        return;
      }
      tbody.innerHTML = rows
        .map(
          (row, idx) =>
            `<tr class="border-t border-border">` +
            `<td class="p-2">${idx + 1}</td>` +
            `<td class="p-2">${row.r.toFixed(2)}</td>` +
            `<td class="p-2">${(1 / (row.r * row.r)).toFixed(3)}</td>` +
            `<td class="p-2">${fmt(row.I)}</td>` +
            `<td class="p-2">${row.b.toFixed(1)}</td>` +
            `<td class="p-2">${fmt(row.I * row.r * row.r)}</td>` +
            `</tr>`
        )
        .join('');
    }

    powerSlider?.addEventListener('input', (e) => {
      P = parseFloat(e.target.value);
      renderLab1();
    });

    distSlider?.addEventListener('input', (e) => {
      r = parseFloat(e.target.value);
      renderLab1();
    });

    micGroup?.addEventListener('pointerdown', (e) => {
      dragging = true;
      micGroup.style.cursor = 'grabbing';
      try {
        svg.setPointerCapture(e.pointerId);
      } catch {}
    });

    svg?.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      const svgX = ((e.clientX - rect.left) / rect.width) * 720;
      r = Math.min(10, Math.max(0.5, ((svgX - 60) / 620) * 10));
      renderLab1();
    });

    const stopLab1Drag = () => {
      if (!dragging) return;
      dragging = false;
      if (micGroup) micGroup.style.cursor = 'grab';
    };
    svg?.addEventListener('pointerup', stopLab1Drag);
    svg?.addEventListener('pointerleave', stopLab1Drag);
    svg?.addEventListener('pointercancel', stopLab1Drag);

    addBtn?.addEventListener('click', () => {
      const I = P / (4 * Math.PI * r * r);
      const b = 10 * Math.log10(I / I0);
      rows.push({ r, I, b });
      renderLab1Table();
    });

    clearBtn?.addEventListener('click', () => {
      rows = [];
      renderLab1Table();
    });

    renderLab1();
  }

  /* ---------------- 3. Laboratorio 2: Efecto Doppler y onda de choque ---------------- */
  const lab2Card = findHeadingCard('laboratorios', 'Laboratorio 2');
  if (lab2Card) {
    const canvas = lab2Card.querySelector('canvas');
    const ctx = canvas?.getContext('2d');
    const ranges = lab2Card.querySelectorAll('input[type="range"]');
    const freqSlider = ranges[0];
    const speedSlider = ranges[1];
    const labelSpans = lab2Card.querySelectorAll('label > span');
    const freqLabel = labelSpans[0];
    const speedLabel = labelSpans[1];
    const readouts = lab2Card.querySelectorAll('.font-display.text-xl.font-bold');
    const fpOut = readouts[0];
    const machOut = readouts[1];
    const regBtn = lab2Card.querySelector('button');
    const tbody = lab2Card.querySelector('tbody');

    const V_SOUND = 343;
    const SCALE = 0.25;
    let f = 500;
    let vS = 100;
    const obs = { x: 600, y: 150 };
    const sim = { sx: 80, waves: [], t: 0, last: 0 };
    let rows = [];
    let draggingObs = false;

    function computeFp() {
      const dx = obs.x - sim.sx;
      const dy = obs.y - 150;
      const dist = Math.hypot(dx, dy) || 1;
      const vRadial = vS * (dx / dist);
      return vRadial >= V_SOUND ? Infinity : (f * V_SOUND) / (V_SOUND - vRadial);
    }

    function updateLab2Labels() {
      const mach = vS / V_SOUND;
      if (freqLabel) freqLabel.textContent = `Frecuencia emitida f: ${f} Hz`;
      if (speedLabel) {
        speedLabel.innerHTML = `Rapidez de la fuente v<sub>S</sub>: ${vS} m/s (Mach ${mach.toFixed(2)})`;
      }
      if (machOut) {
        machOut.textContent =
          mach > 1 ? `${((Math.asin(1 / mach) * 180) / Math.PI).toFixed(1)}°` : '—';
      }
    }

    function renderLab2Table() {
      if (!tbody) return;
      if (rows.length === 0) {
        tbody.innerHTML =
          '<tr><td colspan="6" class="p-3 text-center text-muted-foreground">Sin mediciones todavía.</td></tr>';
        return;
      }
      tbody.innerHTML = rows
        .map(
          (row, idx) =>
            `<tr class="border-t border-border">` +
            `<td class="p-2">${idx + 1}</td>` +
            `<td class="p-2">${row.vs}</td>` +
            `<td class="p-2">${row.pos}</td>` +
            `<td class="p-2">${row.f}</td>` +
            `<td class="p-2">${Number.isFinite(row.fp) ? row.fp.toFixed(0) : '∞'}</td>` +
            `<td class="p-2">${Number.isFinite(row.fp) ? (row.fp / row.f).toFixed(3) : '—'}</td>` +
            `</tr>`
        )
        .join('');
    }

    function tickLab2(now) {
      if (!canvas || !ctx) return;
      const dt = sim.last ? Math.min(0.05, (now - sim.last) / 1000) : 0.016;
      sim.last = now;
      sim.t += dt;
      sim.sx += vS * SCALE * dt * 4;
      if (sim.sx > canvas.width + 40) {
        sim.sx = -40;
        sim.waves = [];
      }
      if (sim.t > 0.12) {
        sim.t = 0;
        sim.waves.push({ x: sim.sx, y: 150, t: 0 });
      }
      sim.waves = sim.waves.filter((w) => {
        w.t += dt;
        return w.t * V_SOUND * SCALE * 4 < 900;
      });

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const primary =
        getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#6d5bd0';
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2;

      for (const w of sim.waves) {
        ctx.globalAlpha = Math.max(0.1, 1 - w.t / 2.5);
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.t * V_SOUND * SCALE * 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.font = '36px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚑', sim.sx, 150);
      ctx.fillText('🧍', obs.x, obs.y);

      const fp = computeFp();
      if (fpOut) fpOut.textContent = Number.isFinite(fp) ? `${fp.toFixed(0)} Hz` : 'Choque';

      requestAnimationFrame(tickLab2);
    }

    function canvasPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
    }

    canvas?.addEventListener('pointerdown', (e) => {
      const pt = canvasPoint(e);
      if (Math.hypot(pt.x - obs.x, pt.y - obs.y) < 50) {
        draggingObs = true;
        canvas.style.cursor = 'grabbing';
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {}
      }
    });

    canvas?.addEventListener('pointermove', (e) => {
      if (!draggingObs) return;
      const pt = canvasPoint(e);
      obs.x = Math.min(canvas.width - 20, Math.max(20, pt.x));
      obs.y = Math.min(canvas.height - 20, Math.max(20, pt.y));
    });

    const stopObsDrag = () => {
      if (!draggingObs) return;
      draggingObs = false;
      if (canvas) canvas.style.cursor = 'grab';
    };
    canvas?.addEventListener('pointerup', stopObsDrag);
    canvas?.addEventListener('pointerleave', stopObsDrag);
    canvas?.addEventListener('pointercancel', stopObsDrag);

    freqSlider?.addEventListener('input', (e) => {
      f = parseInt(e.target.value, 10);
      updateLab2Labels();
    });

    speedSlider?.addEventListener('input', (e) => {
      vS = parseInt(e.target.value, 10);
      updateLab2Labels();
    });

    regBtn?.addEventListener('click', () => {
      const pos = obs.x > sim.sx ? 'Adelante' : 'Detrás';
      const fp = computeFp();
      rows.push({ vs: vS, f, fp, pos });
      renderLab2Table();
    });

    updateLab2Labels();
    requestAnimationFrame(tickLab2);
  }

  /* ---------------- 4. Ejercicios resueltos y propuestos ---------------- */
  const RESUELTOS = {
    'Resuelto 1': [
      'Datos: I = 1.00 W/m², ω = 2π(1000) = 6283 rad/s.',
      'De I = ΔP²/(2ρv): ΔP_máx = √(2ρvI) = √(2·1.20·343·1.00) = 28.7 Pa.',
      'De ΔP_máx = ρvωs_máx: s_máx = 28.7/(1.20·343·6283) = 1.11×10⁻⁵ m.',
      'Interpretación: ¡apenas 11 μm de desplazamiento producen dolor!',
    ],
    'Resuelto 2': [
      'I = 𝒫/(4πr²) = 0.80/(4π·9) = 7.07×10⁻³ W/m².',
      'β = 10 log(7.07×10⁻³/10⁻¹²) = 98.5 dB.',
      'Para 70 dB: I = 10⁻⁵ W/m². r = √(𝒫/(4πI)) = √(0.80/(4π·10⁻⁵)) = 79.8 m.',
    ],
    'Resuelto 3': [
      'Antes: ambos se acercan ⇒ v_O = +24.6, v_S = +33.5.',
      'f′ = 560·(343 + 24.6)/(343 − 33.5) = 665 Hz.',
      'Después: ambos se alejan ⇒ v_O = −24.6, v_S = −33.5.',
      'f′ = 560·(343 − 24.6)/(343 + 33.5) = 474 Hz.',
    ],
  };

  const PROPUESTOS = {
    'Propuesto 1': {
      pista: 'Suma intensidades, no decibelios: β = 80 + 10 log 2.',
      resp: '≈ 83.0 dB',
    },
    'Propuesto 2': {
      pista: 'La polilla es el observador que se aleja (v_O < 0); el murciélago es la fuente que se acerca (v_S > 0).',
      resp: '≈ 40.2 kHz',
    },
    'Propuesto 3': {
      pista: 'sen θ = 1/1.5; luego tan θ = h/x y t = x/v_S.',
      resp: 'θ ≈ 41.8°, t ≈ 17.4 s (con v = 343 m/s)',
    },
  };

  const ejSection = document.getElementById('ejercicios');
  if (ejSection) {
    ejSection.querySelectorAll('.rounded-3xl.bg-card').forEach((card) => {
      const tag = card.querySelector('p.text-sm.font-bold')?.textContent.replace(/\s+/g, ' ').trim();
      if (!tag) return;

      if (RESUELTOS[tag]) {
        const pasos = RESUELTOS[tag];
        const ol = card.querySelector('ol');
        const btn = card.querySelector('button');
        let shown = 0;

        if (ol && btn) {
          btn.addEventListener('click', () => {
            if (shown >= pasos.length) return;
            const li = document.createElement('li');
            li.className = 'rounded-xl bg-m5 p-2';
            li.textContent = pasos[shown];
            ol.appendChild(li);
            shown++;
            if (shown >= pasos.length) {
              btn.disabled = true;
              btn.textContent = '✔ Solución completa';
            } else {
              btn.textContent = `Mostrar paso ${shown + 1} de ${pasos.length}`;
            }
          });
        }
      } else if (PROPUESTOS[tag]) {
        const data = PROPUESTOS[tag];
        const btns = card.querySelectorAll('button');
        const pistaBtn = btns[0];
        const respBtn = btns[1];
        let pistaShown = false;
        let respShown = false;

        pistaBtn?.addEventListener('click', () => {
          if (pistaShown) return;
          pistaShown = true;
          const p = document.createElement('p');
          p.className = 'mt-3 rounded-2xl bg-m1 p-3 text-sm';
          p.innerHTML = `<b>💡 Pista:</b> ${data.pista}`;
          card.appendChild(p);
          pistaBtn.disabled = true;
          pistaBtn.classList.add('opacity-50');
        });

        respBtn?.addEventListener('click', () => {
          if (respShown) return;
          respShown = true;
          const p = document.createElement('p');
          p.className = 'mt-3 rounded-2xl bg-m4 p-3 text-sm';
          p.innerHTML = `<b>🔑 Respuesta:</b> ${data.resp}`;
          card.appendChild(p);
          respBtn.disabled = true;
          respBtn.classList.add('opacity-50');
        });
      }
    });
  }

  /* ---------------- 5. Banco evaluativo ---------------- */
  const QUESTIONS = [
    {
      tipo: 'Conceptual',
      pts: 10,
      ok: 1,
      q: 'Si te alejas al doble de distancia de una fuente puntual, la intensidad…',
      ops: ['Se reduce a la mitad', 'Se reduce a la cuarta parte', 'No cambia', 'Se reduce 6 veces'],
      pistas: ['Piensa en el área de la esfera.', 'A = 4πr²: ¿qué pasa con A si r se duplica?'],
      fb: [
        'Eso sería I ∝ 1/r, que vale para la amplitud, no para la intensidad.',
        '¡Correcto! I ∝ 1/r²: (1/2)² = 1/4.',
        'La potencia se reparte en más área; sí cambia.',
        'Confundes −6 dB con dividir entre 6.',
      ],
    },
    {
      tipo: 'Conceptual',
      pts: 10,
      ok: 1,
      q: 'Diez violines idénticos suenan a la vez. Respecto a uno solo, el nivel sonoro aumenta en…',
      ops: ['10 veces', '10 dB', '100 dB', '1 dB'],
      pistas: ['Las intensidades se suman.', 'β₂ − β₁ = 10 log(I₂/I₁).'],
      fb: [
        'La intensidad sí se multiplica por 10, pero el nivel no.',
        '¡Exacto! 10 log 10 = 10 dB.',
        'Sería multiplicar la intensidad por 10¹⁰.',
        '1 dB corresponde a un factor ≈ 1.26.',
      ],
    },
    {
      tipo: 'Conceptual',
      pts: 10,
      ok: 1,
      q: 'En una onda sonora, donde el desplazamiento de las partículas es máximo, la variación de presión es…',
      ops: ['Máxima', 'Cero', 'Igual a la atmosférica negativa', 'Igual al desplazamiento'],
      pistas: ['Recuerda el desfase entre s(x,t) y ΔP(x,t).', 'Coseno vs. seno: 90°.'],
      fb: [
        'Están desfasadas 90°, no en fase.',
        '¡Bien! Desfase de 90°: s máximo ↔ ΔP = 0.',
        'No tiene sentido físico.',
        'Tienen unidades distintas.',
      ],
    },
    {
      tipo: 'Conceptual',
      pts: 10,
      ok: 1,
      q: 'Un observador corre hacia una fuente en reposo. ¿Qué magnitud cambia para él?',
      ops: ['La longitud de onda', 'La rapidez relativa de la onda', 'La frecuencia emitida', 'La amplitud de la fuente'],
      pistas: ['La fuente está quieta: los frentes no se comprimen.', 'Él intercepta frentes más rápido.'],
      fb: [
        'λ solo cambia cuando la fuente se mueve.',
        '¡Correcto! v_rel = v + v_O, λ es la misma.',
        'f la fija la fuente.',
        'No influye en la frecuencia.',
      ],
    },
    {
      tipo: 'Conceptual',
      pts: 10,
      ok: 1,
      q: '¿Cuándo se forma una onda de choque?',
      ops: ['Cuando v_O > v', 'Cuando v_S > v', 'Cuando f > 20 kHz', 'Siempre que la fuente se mueve'],
      pistas: ['La fuente debe adelantar a sus frentes.', 'sen θ = v/v_S exige v_S ≥ v.'],
      fb: [
        'El observador no genera el cono.',
        '¡Sí! Fuente supersónica.',
        'Eso es ultrasonido, no choque.',
        'Solo si supera la rapidez del sonido.',
      ],
    },
    {
      tipo: 'Procedimental',
      pts: 15,
      ok: 1,
      q: 'Un sonido tiene I = 1.0×10⁻⁶ W/m². Su nivel es…',
      ops: ['6 dB', '60 dB', '−60 dB', '120 dB'],
      pistas: ['Divide entre I₀ = 10⁻¹².', 'log(10⁶) = 6.'],
      fb: [
        'Olvidaste multiplicar por 10.',
        '¡Correcto! 10·log(10⁶) = 60 dB.',
        'Invertiste el cociente.',
        'Eso es I = 1 W/m².',
      ],
    },
    {
      tipo: 'Procedimental',
      pts: 15,
      ok: 2,
      q: 'Fuente de 440 Hz se acerca a 34.3 m/s a un observador quieto (v = 343 m/s). f′ ≈',
      ops: ['396 Hz', '484 Hz', '489 Hz', '400 Hz'],
      pistas: ['v_S > 0 porque se acerca.', 'f′ = 440·343/(343 − 34.3).'],
      fb: [
        'Multiplicaste f por 0.9: la fuente que se acerca aumenta f′.',
        'Eso sería moviendo al observador: 440·1.1.',
        '¡Bien! 440/0.9 = 489 Hz.',
        'Es la fuente alejándose.',
    ],
    },
    {
      tipo: 'Procedimental',
      pts: 15,
      ok: 0,
      q: 'Con ΔP_máx = 0.20 Pa en aire (ρ = 1.2, v = 343), la intensidad es…',
      ops: ['4.9×10⁻⁵ W/m²', '9.7×10⁻⁵ W/m²', '2.4×10⁻⁴ W/m²', '0.20 W/m²'],
      pistas: ['I = ΔP²/(2ρv).', '0.04/(2·1.2·343).'],
      fb: [
        '¡Correcto! 0.04/823 = 4.9×10⁻⁵.',
        'Olvidaste el factor 2.',
        'Error de cálculo en el denominador.',
        'La presión no es intensidad.',
      ],
    },
  ];
  const TOTAL_PTS = QUESTIONS.reduce((sum, q) => sum + q.pts, 0);

  const evalSection = document.getElementById('evaluacion');
  if (evalSection) {
    const modeContainer = evalSection.querySelector('.inline-flex');
    const modeBtns = modeContainer ? modeContainer.querySelectorAll('button') : [];
    const learnModeBtn = modeBtns[0];
    const examModeBtn = modeBtns[1];
    const bodyContainer = modeContainer?.nextElementSibling;

    let timerId = null;

    function stopTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function setModeBtnStyles(mode) {
      if (!learnModeBtn || !examModeBtn) return;
      learnModeBtn.className =
        'rounded-full px-4 py-2 font-semibold ' +
        (mode === 'a' ? 'bg-primary text-primary-foreground' : '');
      examModeBtn.className =
        'rounded-full px-4 py-2 font-semibold ' +
        (mode === 'e' ? 'bg-primary text-primary-foreground' : '');
    }

    let evalWrapper = null;
    // Initialize single persistent wrapper below modeContainer
    if (bodyContainer) {
      evalWrapper = document.createElement('div');
      bodyContainer.parentNode.insertBefore(evalWrapper, bodyContainer);
      bodyContainer.remove();
    }

    function showAprendizaje() {
      stopTimer();
      setModeBtnStyles('a');
      if (!evalWrapper) return;
      let idx = 0;
      let selected = null;
      let hintsShown = 0;

      function render() {
        const q = QUESTIONS[idx];
        const card = document.createElement('div');
        card.className = 'rounded-3xl bg-card p-5 shadow-sm';

        const header = document.createElement('div');
        header.className = 'mb-2 flex items-center justify-between gap-2 text-sm';
        header.innerHTML = `<span class="rounded-full bg-m6 px-3 py-1 font-semibold">${q.tipo}</span><span>Pregunta ${idx + 1} / ${QUESTIONS.length}</span>`;
        card.appendChild(header);

        const h3 = document.createElement('h3');
        h3.className = 'mb-4 text-xl font-semibold';
        h3.textContent = q.q;
        card.appendChild(h3);

        const grid = document.createElement('div');
        grid.className = 'grid gap-2 sm:grid-cols-2';
        q.ops.forEach((optText, i) => {
          const btn = document.createElement('button');
          btn.className = 'rounded-2xl border-2 p-3 text-left transition ';
          if (selected === i) {
            btn.className += i === q.ok ? 'border-ok bg-m4' : 'border-bad bg-m3';
          } else {
            btn.className += 'border-border hover:bg-muted';
          }
          btn.textContent = optText;
          btn.addEventListener('click', () => {
            selected = i;
            render();
          });
          grid.appendChild(btn);
        });
        card.appendChild(grid);

        if (selected !== null) {
          const isOk = selected === q.ok;
          const fb = document.createElement('p');
          fb.className = `mt-3 rounded-2xl p-3 text-sm font-semibold ${isOk ? 'bg-m4' : 'bg-m3'}`;
          fb.textContent = `${isOk ? '✔' : '✘'} ${q.fb[selected]}`;
          card.appendChild(fb);
        }

        for (let t = 0; t < hintsShown; t++) {
          const hint = document.createElement('p');
          hint.className = 'mt-2 rounded-2xl bg-m1 p-3 text-sm';
          hint.textContent = `💡 Pista ${t + 1}: ${q.pistas[t]}`;
          card.appendChild(hint);
        }

        const nav = document.createElement('div');
        nav.className = 'mt-4 flex flex-wrap gap-2';

        const hintBtn = document.createElement('button');
        hintBtn.className = 'rounded-full border border-border px-4 py-2 disabled:opacity-40';
        hintBtn.textContent = `Pedir pista (${hintsShown}/2)`;
        hintBtn.disabled = hintsShown >= 2;
        hintBtn.addEventListener('click', () => {
          if (hintsShown < 2) {
            hintsShown++;
            render();
          }
        });

        const prevBtn = document.createElement('button');
        prevBtn.className = 'rounded-full border border-border px-4 py-2 disabled:opacity-40';
        prevBtn.textContent = '◀ Anterior';
        prevBtn.disabled = idx === 0;
        prevBtn.addEventListener('click', () => {
          if (idx > 0) {
            idx--;
            selected = null;
            hintsShown = 0;
            render();
          }
        });

        const nextBtn = document.createElement('button');
        nextBtn.className =
          'rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-40';
        nextBtn.textContent = 'Siguiente ▶';
        nextBtn.disabled = idx === QUESTIONS.length - 1;
        nextBtn.addEventListener('click', () => {
          if (idx < QUESTIONS.length - 1) {
            idx++;
            selected = null;
            hintsShown = 0;
            render();
          }
        });

        nav.append(hintBtn, prevBtn, nextBtn);
        card.appendChild(nav);

        evalWrapper.replaceChildren(card);
      }

      render();
    }

    function showEvaluacion() {
      stopTimer();
      setModeBtnStyles('e');
      if (!evalWrapper) return;

      let started = false;
      let submitted = false;
      let timeLeft = 600;
      let answers = Array(QUESTIONS.length).fill(null);

      function formatTime(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        return `${m}:${s}`;
      }

      function computeScore() {
        return QUESTIONS.reduce((sum, q, i) => sum + (answers[i] === q.ok ? q.pts : 0), 0);
      }

      function startCountdown() {
        stopTimer();
        timerId = setInterval(() => {
          if (submitted) {
            stopTimer();
            return;
          }
          if (timeLeft <= 1) {
            timeLeft = 0;
            submitted = true;
            stopTimer();
            render();
          } else {
            timeLeft--;
            const clockEl = evalWrapper.querySelector('[data-exam-clock]');
            if (clockEl) clockEl.textContent = `⏱ ${formatTime(timeLeft)}`;
          }
        }, 1000);
      }

      function render() {
        if (!started) {
          const card = document.createElement('div');
          card.className = 'rounded-3xl bg-card p-6 text-center shadow-sm';
          card.innerHTML =
            `<h3 class="text-2xl font-semibold">Examen cronometrado</h3>` +
            `<p class="my-2 text-muted-foreground">${QUESTIONS.length} preguntas · ${TOTAL_PTS} puntos · 10 minutos. Sin pistas; la clave aparece al final.</p>`;
          const startBtn = document.createElement('button');
          startBtn.className =
            'mt-3 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground';
          startBtn.textContent = 'Comenzar examen';
          startBtn.addEventListener('click', () => {
            started = true;
            submitted = false;
            timeLeft = 600;
            answers = Array(QUESTIONS.length).fill(null);
            startCountdown();
            render();
          });
          card.appendChild(startBtn);
          evalWrapper.replaceChildren(card);
          return;
        }

        const score = computeScore();
        const answeredCount = answers.filter((a) => a !== null).length;

        const container = document.createElement('div');
        container.className = 'space-y-5';

        const bar = document.createElement('div');
        bar.className =
          'sticky top-20 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-md border border-border';
        bar.innerHTML =
          `<span class="font-display text-xl font-bold" data-exam-clock>⏱ ${formatTime(timeLeft)}</span>` +
          `<span class="font-semibold">${submitted ? `Puntaje: ${score} / ${TOTAL_PTS}` : `${answeredCount} / ${QUESTIONS.length} respondidas`}</span>`;
        container.appendChild(bar);

        const ol = document.createElement('ol');
        ol.className = 'space-y-4';
        QUESTIONS.forEach((q, qi) => {
          const li = document.createElement('li');
          li.className = 'rounded-3xl bg-card p-5 shadow-sm';

          const title = document.createElement('p');
          title.className = 'mb-3 font-semibold';
          title.textContent = `${qi + 1}. ${q.q} (${q.pts} pts)`;
          li.appendChild(title);

          const grid = document.createElement('div');
          grid.className = 'grid gap-2 sm:grid-cols-2';
          q.ops.forEach((optText, oi) => {
            const btn = document.createElement('button');
            let cls = 'rounded-2xl border-2 p-3 text-left transition ';
            if (submitted) {
              if (oi === q.ok) cls += 'border-ok bg-m4';
              else if (answers[qi] === oi) cls += 'border-bad bg-m3';
              else cls += 'border-border';
            } else {
              cls += answers[qi] === oi ? 'border-primary bg-m5' : 'border-border hover:bg-muted';
            }
            btn.className = cls;
            btn.disabled = submitted;
            btn.textContent = optText;
            btn.addEventListener('click', () => {
              if (submitted) return;
              answers[qi] = oi;
              render();
            });
            grid.appendChild(btn);
          });
          li.appendChild(grid);

          if (submitted) {
            const key = document.createElement('p');
            key.className = 'mt-3 text-sm text-muted-foreground';
            key.textContent = `🔑 Clave: ${String.fromCharCode(65 + q.ok)} — ${q.fb[q.ok]}`;
            li.appendChild(key);
          }

          ol.appendChild(li);
        });
        container.appendChild(ol);

        if (!submitted) {
          const submitBtn = document.createElement('button');
          submitBtn.className =
            'rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-md';
          submitBtn.textContent = 'Entregar examen';
          submitBtn.addEventListener('click', () => {
            submitted = true;
            stopTimer();
            render();
          });
          container.appendChild(submitBtn);
        } else {
          const ratio = score / TOTAL_PTS;
          const msg =
            ratio >= 0.8
              ? '🏆 ¡Excelente dominio!'
              : ratio >= 0.6
                ? '👍 Vas bien, repasa los fallos.'
                : '📚 Vuelve a los módulos 1 y 2 en Modo Aprendizaje.';
          const summary = document.createElement('div');
          summary.className = 'rounded-3xl bg-m4 p-6 text-center shadow-sm';
          summary.innerHTML = `<p class="font-display text-3xl font-bold">${score} / ${TOTAL_PTS}</p><p class="mt-1 text-lg font-semibold">${msg}</p>`;

          const retryBtn = document.createElement('button');
          retryBtn.className =
            'mt-4 rounded-full bg-primary px-6 py-2 font-semibold text-primary-foreground';
          retryBtn.textContent = 'Reintentar';
          retryBtn.addEventListener('click', () => {
            answers = Array(QUESTIONS.length).fill(null);
            timeLeft = 600;
            submitted = false;
            startCountdown();
            render();
          });
          summary.appendChild(retryBtn);
          container.appendChild(summary);
        }

        evalWrapper.replaceChildren(container);
      }

      render();
    }

    learnModeBtn?.addEventListener('click', showAprendizaje);
    examModeBtn?.addEventListener('click', showEvaluacion);
    showAprendizaje();
  }
})();
