/* StudyBuddy AI — 100% client-side logic. No server, no API key, data in localStorage. */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem("sb_" + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("sb_" + k, JSON.stringify(v)); } catch {} }
};
const todayStr = () => new Date().toISOString().slice(0, 10);

/* ---------- Tema gelap/terang ---------- */
const themeBtn = $("#themeToggle");
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  themeBtn.textContent = t === "dark" ? "☀️ Mode Terang" : "🌙 Mode Gelap";
  store.set("theme", t);
}
themeBtn.addEventListener("click", () =>
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"));
applyTheme(store.get("theme",
  matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

/* ---------- Tab ---------- */
$$(".tab").forEach(btn => btn.addEventListener("click", () => {
  $$(".tab").forEach(b => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
  btn.classList.add("active"); btn.setAttribute("aria-selected", "true");
  $$(".panel").forEach(p => p.classList.remove("active"));
  $("#tab-" + btn.dataset.tab).classList.add("active");
}));

/* ================= AI STUDY PLANNER ================= */
const plannerForm = $("#plannerForm");
const planOutput = $("#planOutput"), planSummary = $("#planSummary");

function buildPlan(subject, deadline, hoursPerDay, topics, level) {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(deadline + "T00:00:00");
  let days = Math.max(1, Math.round((end - start) / 86400000) + 1);
  const perDay = Math.max(1, Math.ceil(topics.length / days));
  const levelNote = {
    pemula: "Setiap topik diawali contoh sederhana + video/ringkasan, lalu latihan dasar.",
    menengah: "Setiap topik: baca ringkasan 20 mnt → kerjakan 5–8 soal → catat kesalahan.",
    lanjutan: "Fokus pada soal sulit & try-out; review hanya topik yang skornya < 80%."
  }[level];
  const daysPlan = [];
  let ti = 0, dayIdx = 0;
  while (ti < topics.length || dayIdx < days) {
    const date = new Date(start); date.setDate(start.getDate() + dayIdx);
    const isLast = dayIdx === days - 1;
    const chunk = isLast ? topics.slice(ti) : topics.slice(ti, ti + perDay);
    ti += chunk.length;
    const isReviewDay = (dayIdx + 1) % 3 === 0 && !isLast;
    daysPlan.push({
      n: dayIdx + 1,
      date: date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }),
      topics: chunk,
      review: isReviewDay,
      exam: isLast,
      minutes: Math.round(hoursPerDay * 60)
    });
    dayIdx++;
    if (dayIdx >= days && ti >= topics.length) break;
    if (dayIdx > 60) break; // safety cap
  }
  return { subject, deadline, days: daysPlan.length, hoursPerDay, levelNote, daysPlan };
}

function renderPlan(plan) {
  const saved = store.get("plan_done", {});
  const key = plan.subject + "|" + plan.deadline;
  const doneSet = new Set(saved[key] || []);
  const total = plan.daysPlan.length;
  const doneCount = plan.daysPlan.filter(d => doneSet.has(d.n)).length;
  planSummary.classList.remove("hidden");
  planSummary.innerHTML = `
    <h3>📋 Rencana: ${esc(plan.subject)}</h3>
    <p><strong>${total} hari</strong> sampai ${new Date(plan.deadline + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
    · ${plan.hoursPerDay} jam/hari · Progres: <strong>${doneCount}/${total} hari (${total ? Math.round(doneCount / total * 100) : 0}%)</strong></p>
    <div class="progress"><div style="width:${total ? doneCount / total * 100 : 0}%"></div></div>
    <p class="muted">${esc(plan.levelNote)}</p>`;
  planOutput.innerHTML = plan.daysPlan.map(d => `
    <div class="card plan-day ${doneSet.has(d.n) ? "done" : ""}">
      <label class="check"><input type="checkbox" data-day="${d.n}" ${doneSet.has(d.n) ? "checked" : ""}>
      <span><strong>Hari ${d.n} — ${esc(d.date)}</strong> · ${d.minutes} menit
      ${d.exam ? " · 🎯 <strong>HARI UJIAN / REVIEW AKHIR</strong>" : ""}${d.review ? " · 🔁 Hari review" : ""}</span></label>
      ${d.topics.length ? `<ul>${d.topics.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="muted">Tidak ada topik baru — gunakan hari ini untuk review &amp; latihan soal.</p>`}
      ${d.review ? `<p class="muted">🔁 Ulangi topik 3 hari terakhir dengan flashcard / soal cepat 15 menit.</p>` : ""}
      ${d.exam ? `<p class="muted">🎯 Kerjakan try-out penuh, tidur cukup, siapkan alat tulis &amp; kartu ujian.</p>` : ""}
    </div>`).join("");
  $$("input[data-day]", planOutput).forEach(cb => cb.addEventListener("change", () => {
    const s = store.get("plan_done", {}); s[key] = s[key] || [];
    if (cb.checked) s[key].push(+cb.dataset.day); else s[key] = s[key].filter(n => n !== +cb.dataset.day);
    store.set("plan_done", s); renderPlan(plan);
  }));
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

plannerForm.addEventListener("submit", e => {
  e.preventDefault();
  const subject = $("#plSubject").value.trim();
  const deadline = $("#plDeadline").value;
  const hours = parseFloat($("#plHours").value) || 2;
  const topics = $("#plTopics").value.split("\n").map(t => t.trim()).filter(Boolean);
  if (!subject || !deadline || !topics.length) return;
  if (new Date(deadline) < new Date(todayStr())) { alert("Tanggal deadline sudah lewat. Pilih tanggal hari ini atau setelahnya."); return; }
  const plan = buildPlan(subject, deadline, hours, topics, $("#plLevel").value);
  store.set("plan", plan);
  renderPlan(plan);
  planSummary.scrollIntoView({ behavior: "smooth" });
});
/* Muat rencana tersimpan */
const savedPlan = store.get("plan", null);
if (savedPlan) { $("#plSubject").value = savedPlan.subject; $("#plDeadline").value = savedPlan.deadline; renderPlan(savedPlan); }
$("#plDeadline").min = todayStr();

/* ================= QUIZ GENERATOR ================= */
const BANK = {
  matematika: [
    ["Hasil dari 7 × 8 adalah…", ["54", "56", "48", "64"], 1],
    ["Akar kuadrat dari 144 adalah…", ["11", "12", "14", "16"], 1],
    ["Jika x + 5 = 12, maka x = …", ["5", "6", "7", "17"], 2],
    ["Luas persegi dengan sisi 9 cm adalah…", ["18 cm²", "36 cm²", "81 cm²", "72 cm²"], 2],
    ["Bentuk sederhana dari 3/6 adalah…", ["1/2", "2/3", "1/3", "3/4"], 0],
    ["Gradien garis y = 3x + 2 adalah…", ["2", "3", "5", "x"], 1],
    ["Volume kubus dengan rusuk 4 cm adalah…", ["16 cm³", "48 cm³", "64 cm³", "24 cm³"], 2],
    ["15% dari 200 adalah…", ["20", "25", "30", "35"], 2],
    ["Bilangan prima berikut yang benar adalah…", ["21", "27", "29", "33"], 2],
    ["Hasil dari 2³ × 2² adalah…", ["32", "16", "64", "8"], 0]
  ],
  biologi: [
    ["Organel sel tempat fotosintesis terjadi adalah…", ["Mitokondria", "Kloroplas", "Nukleus", "Ribosom"], 1],
    ["Proses tumbuhan membuat makanan dengan bantuan cahaya disebut…", ["Respirasi", "Fotosintesis", "Fermentasi", "Transpirasi"], 1],
    ["Bagian darah yang membawa oksigen adalah…", ["Plasma", "Trombosit", "Sel darah merah", "Sel darah putih"], 2],
    ["Organ manusia untuk memompa darah ke seluruh tubuh adalah…", ["Hati", "Paru-paru", "Jantung", "Ginjal"], 2],
    ["Molekul pembawa informasi genetik adalah…", ["ATP", "DNA", "Glukosa", "Protein"], 1],
    ["Hewan yang berkembang biak dengan bertelur disebut…", ["Vivipar", "Ovipar", "Ovovivipar", "Mamalia"], 1],
    ["Bagian tumbuhan yang menyerap air dari tanah adalah…", ["Daun", "Batang", "Akar", "Bunga"], 2],
    ["Proses pernapasan pada manusia terjadi di…", ["Jantung", "Hati", "Paru-paru", "Lambung"], 2],
    ["Rantai makanan diawali oleh…", ["Konsumen", "Produsen", "Pengurai", "Predator"], 1],
    ["Vitamin yang dihasilkan kulit dari sinar matahari adalah vitamin…", ["A", "B", "C", "D"], 3]
  ],
  sejarah: [
    ["Proklamasi Kemerdekaan Indonesia dibacakan pada…", ["17 Agustus 1945", "20 Mei 1908", "28 Oktober 1928", "1 Juni 1945"], 0],
    ["Tokoh yang membacakan teks Proklamasi adalah…", ["Mohammad Hatta", "Soekarno", "Sutan Sjahrir", "Tan Malaka"], 1],
    ["Sumpah Pemuda diikrarkan pada tahun…", ["1908", "1928", "1945", "1950"], 1],
    ["Organisasi Budi Utomo didirikan pada…", ["20 Mei 1908", "17 Agustus 1945", "28 Oktober 1928", "1 Juni 1945"], 0],
    ["Perang Dunia II berakhir pada tahun…", ["1943", "1944", "1945", "1947"], 2],
    ["Candi Borobudur terletak di provinsi…", ["Jawa Timur", "Jawa Tengah", "Yogyakarta", "Bali"], 1],
    ["Kerajaan Majapahit mencapai puncak kejayaan di bawah…", ["Hayam Wuruk", "Gajah Mada", "Ken Arok", "Raden Wijaya"], 0],
    ["Konferensi Asia-Afrika pertama diadakan di…", ["Jakarta", "Bandung", "Surabaya", "Yogyakarta"], 1],
    ["Penulis naskah Proklamasi yang diketik oleh Sayuti Melik adalah…", ["Soekarno", "Hatta", "Ahmad Soebardjo", "Soekarno-Hatta"], 3],
    ["BPUPKI dibentuk oleh Jepang pada tahun…", ["1943", "1944", "1945", "1942"], 2]
  ],
  inggris: [
    ["Choose the correct sentence:", ["She go to school.", "She goes to school.", "She going to school.", "She gone to school."], 1],
    ["Past tense of 'write' is…", ["Writed", "Written", "Wrote", "Writing"], 2],
    ["Synonym of 'happy' is…", ["Sad", "Joyful", "Angry", "Tired"], 1],
    ["'Library' dalam Bahasa Indonesia adalah…", ["Laboratorium", "Perpustakaan", "Kantin", "Lapangan"], 1],
    ["Choose the correct article: ___ apple", ["A", "An", "The", "No article"], 1],
    ["Plural of 'child' is…", ["Childs", "Childes", "Children", "Childrens"], 2],
    ["'I ___ studying now.' (present continuous)", ["am", "is", "are", "was"], 0],
    ["Antonym of 'brave' is…", ["Bold", "Cowardly", "Strong", "Smart"], 1],
    ["Which is a verb?", ["Beautiful", "Quickly", "Run", "Happiness"], 2],
    ["'They ___ to Jakarta yesterday.'", ["go", "goes", "went", "going"], 2]
  ],
  pemrograman: [
    ["Dalam Python, tipe data untuk bilangan desimal adalah…", ["int", "str", "float", "bool"], 2],
    ["Struktur data FIFO (masuk pertama keluar pertama) adalah…", ["Stack", "Queue", "Tree", "Graph"], 1],
    ["HTML digunakan untuk…", ["Styling halaman", "Struktur halaman web", "Logika server", "Database"], 1],
    ["Loop yang mengulang selama kondisi benar adalah…", ["for", "while", "if", "switch"], 1],
    ["Fungsi dalam JavaScript dideklarasikan dengan kata kunci…", ["func", "def", "function", "method"], 2],
    ["Git digunakan untuk…", ["Desain UI", "Version control", "Hosting gambar", "Testing otomatis"], 1],
    ["Nilai boolean yang benar adalah…", ["0 dan 1", "true dan false", "ya dan tidak", "on dan off"], 1],
    ["CSS digunakan untuk…", ["Struktur konten", "Tampilan & gaya halaman", "Koneksi database", "Keamanan server"], 1],
    ["Algoritma pencarian pada array terurut yang paling cepat umumnya…", ["Linear search", "Binary search", "Bubble sort", "Random search"], 1],
    ["SQL digunakan untuk…", ["Membuat animasi", "Mengelola database relasional", "Mengedit foto", "Membuat game"], 1]
  ],
  fisika: [
    ["Satuan SI untuk gaya adalah…", ["Joule", "Watt", "Newton", "Pascal"], 2],
    ["Hukum Newton I dikenal sebagai hukum…", ["Aksi-reaksi", "Kelembaman", "Gravitasi", "Energi"], 1],
    ["Kecepatan cahaya di ruang hampa ≈ …", ["300.000 km/s", "150.000 km/s", "30.000 km/s", "3.000 km/s"], 0],
    ["Energi kinetik benda bermassa m dan kecepatan v adalah…", ["mgh", "½mv²", "mv", "m/v"], 1],
    ["Alat ukur arus listrik adalah…", ["Voltmeter", "Amperemeter", "Ohmmeter", "Barometer"], 1],
    ["Frekuensi diukur dalam satuan…", ["Hertz", "Desibel", "Tesla", "Lumen"], 0],
    ["Gaya yang menarik benda ke pusat Bumi disebut…", ["Gaya gesek", "Gaya normal", "Gravitasi", "Gaya magnet"], 2],
    ["Benda yang memantulkan cahaya paling baik umumnya…", ["Hitam kasar", "Putih mengkilap", "Transparan", "Berpori"], 1],
    ["Perpindahan kalor tanpa medium disebut…", ["Konduksi", "Konveksi", "Radiasi", "Evaporasi"], 2],
    ["Daya listrik P = …", ["V × I", "V / I", "I / V", "V + I"], 0]
  ],
  kimia: [
    ["Simbol kimia untuk emas adalah…", ["Ag", "Au", "Fe", "Pb"], 1],
    ["Rumus kimia air adalah…", ["CO₂", "H₂O", "O₂", "NaCl"], 1],
    ["pH larutan asam adalah…", ["7", "> 7", "< 7", "14"], 2],
    ["Gas yang dibutuhkan tumbuhan untuk fotosintesis adalah…", ["Oksigen", "Nitrogen", "Karbon dioksida", "Hidrogen"], 2],
    ["Unsur dengan nomor atom 1 adalah…", ["Helium", "Hidrogen", "Oksigen", "Karbon"], 1],
    ["Garam dapur memiliki rumus…", ["KCl", "NaCl", "CaCO₃", "HCl"], 1],
    ["Proses perubahan zat cair menjadi gas disebut…", ["Membeku", "Menguap", "Mencair", "Mengembun"], 1],
    ["Asam cuka mengandung…", ["Asam sulfat", "Asam asetat", "Asam sitrat", "Asam klorida"], 1],
    ["Partikel bermuatan negatif dalam atom adalah…", ["Proton", "Neutron", "Elektron", "Ion"], 2],
    ["Logam yang cair pada suhu ruang adalah…", ["Besi", "Aluminium", "Raksa", "Tembaga"], 2]
  ],
  geografi: [
    ["Ibu kota provinsi Riau adalah…", ["Medan", "Pekanbaru", "Padang", "Palembang"], 1],
    ["Sungai terpanjang di dunia adalah…", ["Amazon", "Nil", "Yangtze", "Mississippi"], 1],
    ["Benua terbesar di dunia adalah…", ["Afrika", "Eropa", "Asia", "Amerika"], 2],
    ["Garis khatulistiwa melewati Indonesia di pulau…", ["Jawa", "Sumatra", "Kalimantan", "Semua jawaban benar"], 3],
    ["Gunung tertinggi di Indonesia adalah…", ["Semeru", "Rinjani", "Jayawijaya", "Kerinci"], 2],
    ["Samudra terluas di dunia adalah…", ["Atlantik", "Hindia", "Pasifik", "Arktik"], 2],
    ["Iklim Indonesia secara umum adalah…", ["Subtropis", "Tropis", "Gurun", "Dingin"], 1],
    ["Danau terbesar di Indonesia adalah…", ["Toba", "Sentani", "Poso", "Maninjau"], 0],
    ["Negara dengan penduduk terbanyak di dunia (2024) adalah…", ["Tiongkok", "India", "Amerika Serikat", "Indonesia"], 1],
    ["Pulau terbesar di Indonesia adalah…", ["Sumatra", "Kalimantan", "Papua", "Sulawesi"], 2]
  ]
};

function pickBank(topic) {
  const t = topic.toLowerCase();
  if (/matemat|aljabar|kuadrat|geometri|hitung|angka/.test(t)) return BANK.matematika;
  if (/bio|fotosint|sel |tumbuhan|hewan|tubuh|darah/.test(t)) return BANK.biologi;
  if (/sejarah|kemerdekaan|proklamasi|perang|kerajaan/.test(t)) return BANK.sejarah;
  if (/inggris|english|grammar|vocab/.test(t)) return BANK.inggris;
  if (/program|python|javascript|java |coding|html|css|algoritma/.test(t)) return BANK.pemrograman;
  if (/fisika|gaya|energi|listrik|gerak/.test(t)) return BANK.fisika;
  if (/kimia|asam|unsur|atom|molekul/.test(t)) return BANK.kimia;
  if (/geografi|peta|benua|sungai|gunung|ibu kota/.test(t)) return BANK.geografi;
  return null;
}
function genericQuestions(topic, n) {
  const T = topic.trim();
  const qs = [
    [`Apa definisi paling tepat dari "${T}"?`, [`Konsep dasar tentang ${T}`, `Alat ukur untuk ${T}`, `Sejarah singkat ${T}`, `Contoh penerapan ${T} dalam kehidupan sehari-hari`], 0],
    [`Manakah berikut ini yang paling berkaitan dengan "${T}"?`, [`Istilah kunci dalam ${T}`, `Kebalikan dari ${T}`, `Warna dari ${T}`, `Harga dari ${T}`], 0],
    [`Langkah pertama yang baik saat mempelajari "${T}" adalah…`, [`Memahami konsep dasarnya`, `Menghafal tanpa memahami`, `Melewati semua contoh`, `Langsung ujian`], 0],
    [`Kesalahan umum saat belajar "${T}" adalah…`, [`Tidak berlatih soal`, `Membuat ringkasan`, `Bertanya pada guru`, `Mengulang materi`], 0],
    [`Cara terbaik menguji pemahaman tentang "${T}" adalah…`, [`Mengerjakan soal latihan`, `Membaca sekali saja`, `Menghafal judul bab`, `Menyalin catatan teman`], 0],
    [`Manakah contoh penerapan "${T}" dalam kehidupan sehari-hari?`, [`Menggunakannya untuk memecahkan masalah nyata`, `Menyimpannya tanpa dipakai`, `Mengabaikannya`, `Menghafal tanpa praktik`], 0],
    [`Jika kamu menjelaskan "${T}" ke teman, hal terpenting adalah…`, [`Menjelaskan dengan bahasamu sendiri`, `Membaca teks mentah-mentah`, `Melewati bagian sulit`, `Berbicara secepat mungkin`], 0],
    [`Sumber belajar paling tepercaya untuk "${T}" adalah…`, [`Buku teks / materi resmi`, `Rumor tanpa sumber`, `Satu meme`, `Tebakan acak`], 0],
    [`Setelah memahami dasar "${T}", langkah berikutnya adalah…`, [`Latihan soal bertahap`, `Berhenti belajar`, `Melupakan materi`, `Menunggu ujian`], 0],
    [`Tanda kamu sudah menguasai "${T}" adalah…`, [`Bisa menjelaskan & mengerjakan soal tanpa bantuan`, `Hanya hafal judulnya`, `Pernah mendengar namanya`, `Punya bukunya saja`], 0]
  ];
  return qs.slice(0, n);
}
function shuffle(a) { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }

let currentQuiz = null;
$("#quizForm").addEventListener("submit", e => {
  e.preventDefault();
  const topic = $("#qzTopic").value.trim();
  const count = parseInt($("#qzCount").value, 10);
  const bank = pickBank(topic);
  const pool = bank ? shuffle(bank) : genericQuestions(topic, 10);
  currentQuiz = { topic, questions: pool.slice(0, count), banked: !!bank };
  const meta = $("#quizMeta"); meta.classList.remove("hidden");
  meta.innerHTML = `<h3>🧠 Kuis: ${esc(topic)}</h3>
    <p class="muted">${currentQuiz.questions.length} soal · ${bank ? "Bank soal kurasi StudyBuddy" : "Soal adaptif (topik belum ada di bank soal — dibuat dari template pemahaman konsep)"} · Pilih satu jawaban tiap soal, lalu klik <strong>Periksa &amp; Lihat Skor</strong>.</p>`;
  const area = $("#quizArea");
  area.innerHTML = currentQuiz.questions.map((q, i) => `
    <div class="card quiz-q" data-i="${i}">
      <p>${i + 1}. ${esc(q[0])}</p>
      ${q[1].map((opt, j) => `<label><input type="radio" name="q${i}" value="${j}" required> ${esc(opt)}</label>`).join("")}
      <p class="q-feedback muted"></p>
    </div>`).join("") +
    `<button class="btn primary" type="submit">✅ Periksa &amp; Lihat Skor</button>
     <button class="btn ghost" type="button" id="quizRetry">🔄 Acak Ulang Soal</button>`;
  $("#quizResult").classList.add("hidden");
  area.scrollIntoView({ behavior: "smooth" });
  $("#quizRetry").addEventListener("click", () => $("#quizForm").requestSubmit());
});
$("#quizArea").addEventListener("submit", e => {
  e.preventDefault();
  if (!currentQuiz) return;
  let score = 0;
  currentQuiz.questions.forEach((q, i) => {
    const chosen = $(`input[name="q${i}"]:checked`, e.target);
    const box = $(`.quiz-q[data-i="${i}"]`);
    const fb = $(".q-feedback", box);
    if (chosen && +chosen.value === q[2]) { score++; box.classList.add("correct"); fb.textContent = "✅ Benar!"; }
    else {
      box.classList.add("wrong");
      fb.textContent = `❌ Kurang tepat. Jawaban benar: ${esc(q[1][q[2]])}`;
    }
    $$(`input[name="q${i}"]`, e.target).forEach(r => r.disabled = true);
  });
  const pct = Math.round(score / currentQuiz.questions.length * 100);
  const msg = pct === 100 ? "🎉 Sempurna! Kamu menguasai topik ini." :
    pct >= 80 ? "👏 Hebat! Sedikit lagi sempurna." :
    pct >= 60 ? "💪 Lumayan! Review soal yang salah, lalu coba lagi." :
    "📖 Jangan menyerah — pelajari lagi materinya, lalu ulangi kuis ini.";
  const res = $("#quizResult"); res.classList.remove("hidden");
  res.innerHTML = `<h3>Hasil Kuis: ${esc(currentQuiz.topic)}</h3>
    <div class="score-big">${score} / ${currentQuiz.questions.length} (${pct}%)</div>
    <p>${msg}</p>
    <p class="muted">Kunci jawaban ditampilkan di bawah setiap soal. Klik "Acak Ulang Soal" untuk latihan baru.</p>`;
  const best = store.get("quiz_best", {});
  best[currentQuiz.topic.toLowerCase()] = Math.max(best[currentQuiz.topic.toLowerCase()] || 0, pct);
  store.set("quiz_best", best);
  res.scrollIntoView({ behavior: "smooth" });
});

/* ================= POMODORO + HABIT TRACKER ================= */
const MODES = { focus: { min: 25, label: "Fokus" }, short: { min: 5, label: "Istirahat pendek" }, long: { min: 15, label: "Istirahat panjang" } };
let mode = "focus", remaining = MODES.focus.min * 60, timerId = null, running = false;
const timerDisplay = $("#timerDisplay"), timerStatus = $("#timerStatus"), startBtn = $("#timerStart");

function fmt(s) { return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
function renderTimer() { timerDisplay.textContent = fmt(remaining); }
$$(".pill").forEach(p => p.addEventListener("click", () => {
  stopTimer(); mode = p.dataset.mode; remaining = MODES[mode].min * 60;
  $$(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active");
  timerStatus.textContent = `Mode ${MODES[mode].label} (${MODES[mode].min} menit). Tekan mulai.`;
  renderTimer();
}));
function tick() {
  remaining--;
  if (remaining <= 0) {
    stopTimer();
    if (mode === "focus") {
      const s = store.get("focus", { sessions: 0, minutes: 0, days: {} });
      s.sessions++; s.minutes += MODES.focus.min; s.days[todayStr()] = true;
      store.set("focus", s); renderStats();
      timerStatus.textContent = "🎉 Sesi fokus selesai! Ambil istirahat 5 menit — kamu hebat.";
      try { new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=").play().catch(() => {}); } catch {}
    } else {
      timerStatus.textContent = "Istirahat selesai. Siap fokus lagi?";
    }
    remaining = MODES[mode].min * 60; renderTimer(); return;
  }
  renderTimer();
}
function stopTimer() { clearInterval(timerId); timerId = null; running = false; startBtn.textContent = "▶ Mulai"; }
startBtn.addEventListener("click", () => {
  if (running) { stopTimer(); timerStatus.textContent = "⏸ Dijeda. Tekan mulai untuk lanjut."; return; }
  running = true; startBtn.textContent = "⏸ Jeda";
  timerStatus.textContent = `⏳ ${MODES[mode].label} berjalan… tetap fokus!`;
  timerId = setInterval(tick, 1000);
});
$("#timerReset").addEventListener("click", () => { stopTimer(); remaining = MODES[mode].min * 60; timerStatus.textContent = "Timer direset. Siap fokus? Tekan mulai."; renderTimer(); });
function renderStats() {
  const s = store.get("focus", { sessions: 0, minutes: 0, days: {} });
  $("#statSessions").textContent = s.sessions || 0;
  $("#statMinutes").textContent = s.minutes || 0;
  const days = Object.keys(s.days || {}).sort();
  let streak = 0; const d = new Date();
  while (s.days && s.days[d.toISOString().slice(0, 10)]) { streak++; d.setDate(d.getDate() - 1); }
  if (!streak && days.length) { /* streak 0 bila hari ini belum ada sesi */ }
  $("#statStreak").textContent = streak + " 🔥";
}
renderTimer(); renderStats();

/* Habit tracker */
function loadHabits() { return store.get("habits", []); }
function renderHabits() {
  const habits = loadHabits();
  const list = $("#habitList");
  $("#habitEmpty").style.display = habits.length ? "none" : "block";
  list.innerHTML = habits.map((h, i) => {
    const checked = h.doneDates && h.doneDates.includes(todayStr());
    return `<li>
      <input type="checkbox" data-i="${i}" ${checked ? "checked" : ""} aria-label="Tandai ${esc(h.name)} hari ini">
      <span class="name" style="${checked ? "text-decoration:line-through;opacity:.6" : ""}">${esc(h.name)}</span>
      <span class="streak">🔥 ${streakOf(h)} hari</span>
      <button class="del" data-del="${i}" type="button" aria-label="Hapus ${esc(h.name)}">✕</button>
    </li>`;
  }).join("");
  $$("input[type=checkbox]", list).forEach(cb => cb.addEventListener("change", () => {
    const hs = loadHabits(); const h = hs[+cb.dataset.i];
    h.doneDates = h.doneDates || [];
    if (cb.checked && !h.doneDates.includes(todayStr())) h.doneDates.push(todayStr());
    if (!cb.checked) h.doneDates = h.doneDates.filter(x => x !== todayStr());
    store.set("habits", hs); renderHabits(); renderStats();
  }));
  $$("[data-del]", list).forEach(b => b.addEventListener("click", () => {
    const hs = loadHabits(); hs.splice(+b.dataset.del, 1); store.set("habits", hs); renderHabits();
  }));
}
function streakOf(h) {
  const set = new Set(h.doneDates || []); let s = 0; const d = new Date();
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) { s++; d.setDate(d.getDate() - 1); }
  return s;
}
$("#habitForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#habitInput").value.trim(); if (!name) return;
  const hs = loadHabits(); hs.push({ name, doneDates: [] }); store.set("habits", hs);
  $("#habitInput").value = ""; renderHabits();
});
renderHabits();
