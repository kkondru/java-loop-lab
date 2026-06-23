const loopTypeEl = document.getElementById("loopType");
const forInputsEl = document.getElementById("forInputs");
const whileInputsEl = document.getElementById("whileInputs");
const forStartEl = document.getElementById("forStart");
const forEndEl = document.getElementById("forEnd");
const forStepEl = document.getElementById("forStep");
const whileStartEl = document.getElementById("whileStart");
const whileDecEl = document.getElementById("whileDec");
const speedEl = document.getElementById("speed");
const speedLabelEl = document.getElementById("speedLabel");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const stepBtn = document.getElementById("stepBtn");
const resetBtn = document.getElementById("resetBtn");

const codeBlockEl = document.getElementById("codeBlock");
const phaseTagEl = document.getElementById("phaseTag");
const messageEl = document.getElementById("message");
const varsEl = document.getElementById("vars");
const timelineEl = document.getElementById("timeline");

let steps = [];
let stepIndex = 0;
let timer = null;

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function buildForSteps(start, end, step) {
  const out = [];
  let i = start;
  let guard = 0;
  const maxSteps = 120;

  out.push({
    phase: "init",
    line: 1,
    message: `Initialize i = ${i}`,
    vars: { i },
    marks: []
  });

  while (guard < maxSteps) {
    guard++;

    const condition = step > 0 ? i <= end : i >= end;
    out.push({
      phase: "check",
      line: 1,
      message: `Check condition: ${step > 0 ? "i <= " + end : "i >= " + end} -> ${condition}`,
      vars: { i },
      marks: []
    });

    if (!condition) {
      out.push({
        phase: "stop",
        line: 4,
        message: "Condition is false. Loop terminates.",
        vars: { i },
        marks: []
      });
      break;
    }

    out.push({
      phase: "body",
      line: 2,
      message: `Run body: System.out.println(i); prints ${i}`,
      vars: { i },
      marks: [i]
    });

    i += step;
    out.push({
      phase: "update",
      line: 1,
      message: `Update: i += ${step} -> i = ${i}`,
      vars: { i },
      marks: []
    });
  }

  if (guard === maxSteps) {
    out.push({
      phase: "stop",
      line: 4,
      message: "Safety stop reached (possible infinite loop).",
      vars: { i },
      marks: []
    });
  }

  return out;
}

function buildWhileSteps(start, dec) {
  const out = [];
  let count = start;
  let guard = 0;
  const maxSteps = 120;

  out.push({
    phase: "init",
    line: 1,
    message: `Initialize count = ${count}`,
    vars: { count },
    marks: []
  });

  while (guard < maxSteps) {
    guard++;

    const condition = count > 0;
    out.push({
      phase: "check",
      line: 2,
      message: `Check condition: count > 0 -> ${condition}`,
      vars: { count },
      marks: []
    });

    if (!condition) {
      out.push({
        phase: "stop",
        line: 5,
        message: "Condition is false. Loop terminates.",
        vars: { count },
        marks: []
      });
      break;
    }

    out.push({
      phase: "body",
      line: 3,
      message: `Run body: System.out.println(count); prints ${count}`,
      vars: { count },
      marks: [count]
    });

    count -= dec;
    out.push({
      phase: "update",
      line: 4,
      message: `Update: count -= ${dec} -> count = ${count}`,
      vars: { count },
      marks: []
    });
  }

  if (guard === maxSteps) {
    out.push({
      phase: "stop",
      line: 5,
      message: "Safety stop reached (possible infinite loop).",
      vars: { count },
      marks: []
    });
  }

  return out;
}

function getJavaCode(type, cfg) {
  if (type === "for") {
    return [
      `for (int i = ${cfg.start}; ${cfg.step > 0 ? "i <= " + cfg.end : "i >= " + cfg.end}; i += ${cfg.step}) {`,
      "    System.out.println(i);",
      "}",
      "// loop ends when condition is false"
    ];
  }

  return [
    `int count = ${cfg.start};`,
    "while (count > 0) {",
    "    System.out.println(count);",
    `    count -= ${cfg.dec};`,
    "}",
    "// loop ends when condition is false"
  ];
}

function renderCode(type, cfg, activeLine) {
  const lines = getJavaCode(type, cfg);
  const html = lines
    .map((line, idx) => {
      const lineNo = idx + 1;
      const className = lineNo === activeLine ? "code-line active" : "code-line";
      return `<span class="${className}">${String(lineNo).padStart(2, " ")} | ${escapeHtml(line)}</span>`;
    })
    .join("");
  codeBlockEl.innerHTML = html;
}

function renderVars(vars) {
  const entries = Object.entries(vars || {});
  if (!entries.length) {
    varsEl.innerHTML = "";
    return;
  }

  varsEl.innerHTML = entries
    .map(([key, value]) => `<span class="badge">${escapeHtml(key)} = ${escapeHtml(value)}</span>`)
    .join("");
}

function renderTimeline() {
  const bodySteps = steps.filter((s) => s.phase === "body");
  if (!bodySteps.length) {
    timelineEl.innerHTML = "<div class=\"tick\">no iterations</div>";
    return;
  }

  let bodyCountBeforeCurrent = 0;
  for (let i = 0; i < stepIndex; i++) {
    if (steps[i] && steps[i].phase === "body") {
      bodyCountBeforeCurrent++;
    }
  }

  const currentIsBody = steps[stepIndex] && steps[stepIndex].phase === "body";

  timelineEl.innerHTML = bodySteps
    .map((s, idx) => {
      const label = s.phase === "body" ? `${s.marks[0]}` : `${idx + 1}`;
      let cls = "tick";
      if (idx < bodyCountBeforeCurrent) {
        cls += " done";
      } else if (idx === bodyCountBeforeCurrent && currentIsBody) {
        cls += " current";
      }
      return `<div class="${cls}">iter ${idx + 1}<br>${escapeHtml(label)}</div>`;
    })
    .join("");
}

function getConfig() {
  if (loopTypeEl.value === "for") {
    return {
      type: "for",
      start: Number(forStartEl.value),
      end: Number(forEndEl.value),
      step: Number(forStepEl.value)
    };
  }

  return {
    type: "while",
    start: Number(whileStartEl.value),
    dec: Number(whileDecEl.value)
  };
}

function rebuildSteps() {
  const cfg = getConfig();

  if (cfg.type === "for") {
    if (cfg.step === 0) {
      steps = [{
        phase: "error",
        line: 1,
        message: "for loop step cannot be 0 in this visualizer.",
        vars: {},
        marks: []
      }];
      stepIndex = 0;
      render();
      return;
    }
    steps = buildForSteps(cfg.start, cfg.end, cfg.step);
  } else {
    const dec = Math.max(1, cfg.dec);
    whileDecEl.value = String(dec);
    steps = buildWhileSteps(cfg.start, dec);
  }

  stepIndex = 0;
  render();
}

function render() {
  const cfg = getConfig();
  const current = steps[stepIndex] || {
    phase: "idle",
    line: 1,
    message: "Choose a loop and press Start.",
    vars: {}
  };

  phaseTagEl.textContent = `phase: ${current.phase}`;
  messageEl.textContent = current.message;
  renderVars(current.vars);
  renderCode(cfg.type, cfg, current.line);
  renderTimeline();
}

function stopAutoPlay() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function advanceOneStep() {
  if (stepIndex < steps.length - 1) {
    stepIndex++;
    render();
    return true;
  }
  stopAutoPlay();
  return false;
}

function startAutoPlay() {
  stopAutoPlay();
  const delay = Number(speedEl.value);
  timer = setInterval(() => {
    const moved = advanceOneStep();
    if (!moved) {
      stopAutoPlay();
    }
  }, delay);
}

loopTypeEl.addEventListener("change", () => {
  const isFor = loopTypeEl.value === "for";
  forInputsEl.classList.toggle("hidden", !isFor);
  whileInputsEl.classList.toggle("hidden", isFor);
  stopAutoPlay();
  rebuildSteps();
});

[forStartEl, forEndEl, forStepEl, whileStartEl, whileDecEl].forEach((el) => {
  el.addEventListener("input", () => {
    stopAutoPlay();
    rebuildSteps();
  });
});

speedEl.addEventListener("input", () => {
  speedLabelEl.textContent = `${speedEl.value}ms`;
  if (timer) {
    startAutoPlay();
  }
});

startBtn.addEventListener("click", () => {
  if (!steps.length) {
    rebuildSteps();
  }
  startAutoPlay();
});

pauseBtn.addEventListener("click", () => {
  stopAutoPlay();
});

stepBtn.addEventListener("click", () => {
  stopAutoPlay();
  advanceOneStep();
});

resetBtn.addEventListener("click", () => {
  stopAutoPlay();
  rebuildSteps();
});

speedLabelEl.textContent = `${speedEl.value}ms`;
rebuildSteps();
