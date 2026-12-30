const chapters = document.querySelectorAll(".chapter, .reveal, .hero, .closing-letter");
const progressBar = document.getElementById("progressBar");
const musicBtn = document.getElementById("musicBtn");
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const floaters = document.querySelector(".floaters");
const lockScreen = document.getElementById("lockScreen");
const lockForm = document.getElementById("lockForm");
const lockInput = document.getElementById("lockInput");
const lockError = document.getElementById("lockError");
const lockCard = document.querySelector(".lock-card");
const STORY_KEY = "0808";

function digitsOnly(value) {
  return value.replace(/\D/g, "").slice(0, 4);
}

function formatDateKey(value) {
  const digits = digitsOnly(value);
  if (digits.length <= 2) return digits;
  return digits.slice(0, 2) + "/" + digits.slice(2);
}

function unlockStory() {
  document.body.classList.remove("locked");
  lockScreen.classList.add("unlocked");
  sessionStorage.setItem("our2026Unlocked", "yes");
  window.setTimeout(() => {
    lockScreen.hidden = true;
    revealVisible();
  }, 700);
}

if (sessionStorage.getItem("our2026Unlocked") === "yes") {
  document.body.classList.remove("locked");
  lockScreen.hidden = true;
} else {
  lockInput.focus();
}

lockInput.addEventListener("input", () => {
  lockInput.value = formatDateKey(lockInput.value);
  lockError.hidden = true;
});

lockForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (digitsOnly(lockInput.value) === STORY_KEY) {
    unlockStory();
    return;
  }
  lockError.hidden = false;
  lockCard.classList.remove("shake");
  void lockCard.offsetWidth;
  lockCard.classList.add("shake");
  lockInput.select();
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("in");
    });
  },
  { threshold: 0.16 }
);

document.querySelectorAll(".chapter, .reveal").forEach((el) => observer.observe(el));

function revealVisible() {
  document.querySelectorAll(".chapter, .reveal").forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 80) {
      el.classList.add("in");
    }
  });
}

window.addEventListener("load", revealVisible);
window.addEventListener("hashchange", () => window.setTimeout(revealVisible, 50));
revealVisible();

const moodObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && entry.target.dataset.mood) {
        document.body.dataset.mood = entry.target.dataset.mood;
      }
    });
  },
  { threshold: 0.45 }
);

document.querySelectorAll("[data-mood]").forEach((el) => moodObserver.observe(el));

window.addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
  progressBar.style.width = pct + "%";
});

function spawnHearts() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 10; i += 1) {
    const heart = document.createElement("span");
    heart.className = "floater";
    heart.textContent = i % 3 === 0 ? "♡" : "❀";
    heart.style.left = Math.random() * 100 + "%";
    heart.style.animationDuration = 12 + Math.random() * 10 + "s";
    heart.style.animationDelay = Math.random() * 8 + "s";
    floaters.appendChild(heart);
  }
}
spawnHearts();

document.querySelectorAll(".memory-card img, .polaroid-wall img, .closing-photo img").forEach((img) => {
  img.addEventListener("click", () => {
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.hidden = false;
  });
});

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox || event.target.classList.contains("lightbox-close")) {
    lightbox.hidden = true;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") lightbox.hidden = true;
});

class SoftScore {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.timer = null;
    this.step = 0;
    this.notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 329.63];
  }

  ensure() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }

  playTone(freq, time, duration) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.045, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  tick() {
    if (!this.playing) return;
    const now = this.ctx.currentTime;
    const freq = this.notes[this.step % this.notes.length];
    this.playTone(freq, now, 1.4);
    this.playTone(freq / 2, now, 1.8);
    this.step += 1;
    this.timer = window.setTimeout(() => this.tick(), 900);
  }

  async start() {
    this.ensure();
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.playing = true;
    this.tick();
  }

  stop() {
    this.playing = false;
    window.clearTimeout(this.timer);
  }
}

const score = new SoftScore();

musicBtn.addEventListener("click", async () => {
  if (score.playing) {
    score.stop();
    musicBtn.setAttribute("aria-pressed", "false");
    musicBtn.querySelector(".music-label").textContent = "Play music";
  } else {
    await score.start();
    musicBtn.setAttribute("aria-pressed", "true");
    musicBtn.querySelector(".music-label").textContent = "Pause music";
  }
});
