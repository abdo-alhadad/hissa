/* حِصّة — إدارة الدروس والطلاب
   كل البيانات بتتخزن في المتصفح (localStorage)، من غير سيرفر. */

const STORE_KEY = "hissa.state.v1";

const seed = {
  groups: ["مجموعة السبت", "مجموعة الاثنين", "مجموعة الأربع"],
  students: [
    { id: 1, name: "أحمد سامي", phone: "01012345678", group: "مجموعة السبت", fee: 400, paid: true, present: 9, total: 10 },
    { id: 2, name: "مريم خالد", phone: "01198765432", group: "مجموعة السبت", fee: 400, paid: true, present: 10, total: 10 },
    { id: 3, name: "يوسف عادل", phone: "01234567891", group: "مجموعة السبت", fee: 400, paid: false, present: 7, total: 10 },
    { id: 4, name: "نور الدين", phone: "01099887766", group: "مجموعة الاثنين", fee: 450, paid: true, present: 8, total: 9 },
    { id: 5, name: "سلمى محمود", phone: "01144556677", group: "مجموعة الاثنين", fee: 450, paid: false, present: 6, total: 9 },
    { id: 6, name: "كريم فتحي", phone: "01277889900", group: "مجموعة الأربع", fee: 350, paid: true, present: 9, total: 9 }
  ],
  weeks: [
    { label: "أسبوع 1", present: 12, total: 18 },
    { label: "أسبوع 2", present: 15, total: 18 },
    { label: "أسبوع 3", present: 14, total: 18 },
    { label: "أسبوع 4", present: 16, total: 18 },
    { label: "أسبوع 5", present: 13, total: 18 },
    { label: "أسبوع 6", present: 15, total: 18 }
  ],
  today: {
    group: "مجموعة السبت",
    marked: {}
  },
  log: [
    { group: "مجموعة الأربع", date: "3 ديسمبر", present: 3, total: 3 },
    { group: "مجموعة الاثنين", date: "1 ديسمبر", present: 2, total: 2 },
    { group: "مجموعة السبت", date: "29 نوفمبر", present: 3, total: 3 }
  ]
};

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return structuredClone(seed);
    const data = JSON.parse(raw);
    return data && data.students ? data : structuredClone(seed);
  } catch (err) {
    return structuredClone(seed);
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    /* التخزين ممكن يكون مقفول في وضع التصفح المتخفي */
  }
}

/* ---------- helpers ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const money = (n) => n.toLocaleString("en-US");

function initials(name) {
  return name.trim().split(" ").slice(0, 2).map((w) => w[0]).join("");
}

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ---------- navigation ---------- */
const TITLES = {
  dashboard: ["لوحة التحكم", "نظرة سريعة على شغل النهاردة"],
  students: ["الطلاب", "كل طالب وبياناته في مكان واحد"],
  attendance: ["الحضور", "علّم اللي حاضر في ثانية"],
  payments: ["المدفوعات", "مين دفع الشهر ده ومين لسه"]
};

function go(page) {
  $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  $$(".page").forEach((p) => p.classList.toggle("active", p.id === "page-" + page));
  const [title, sub] = TITLES[page];
  $("#pageTitle").textContent = title;
  $("#pageSub").textContent = sub;
  if (page === "dashboard") drawChart();
}

$$(".nav-btn").forEach((btn) => btn.addEventListener("click", () => go(btn.dataset.page)));

/* ---------- dashboard ---------- */
function renderStats() {
  const paidTotal = state.students.filter((s) => s.paid).reduce((sum, s) => sum + s.fee, 0);
  const late = state.students.filter((s) => !s.paid).length;
  const attendance = Math.round(
    (state.students.reduce((sum, s) => sum + s.present, 0) /
      Math.max(1, state.students.reduce((sum, s) => sum + s.total, 0))) * 100
  );

  $("#stats").innerHTML = `
    <div class="stat">
      <div class="label">عدد الطلاب</div>
      <div class="value">${state.students.length}</div>
      <div class="trend">+2 الشهر ده</div>
    </div>
    <div class="stat">
      <div class="label">المجموعات</div>
      <div class="value">${state.groups.length}</div>
      <div class="trend">3 حصص في الأسبوع</div>
    </div>
    <div class="stat">
      <div class="label">إيراد الشهر</div>
      <div class="value">${money(paidTotal)}<span>ج.م</span></div>
      <div class="trend ${late ? "warn" : ""}">${late} لسه ما دفعوش</div>
    </div>
    <div class="stat">
      <div class="label">نسبة الحضور</div>
      <div class="value">${attendance}<span>%</span></div>
      <div class="trend">أعلى من الشهر اللي فات</div>
    </div>`;
}

function renderToday() {
  const sessions = [
    { group: "مجموعة السبت", time: "4:00 م", place: "سنتر النور" },
    { group: "مجموعة الاثنين", time: "6:30 م", place: "أونلاين" },
    { group: "مجموعة الأربع", time: "8:00 م", place: "سنتر النور" }
  ];
  $("#todayList").innerHTML = sessions
    .map(
      (s) => `
      <li>
        <div class="t-main"><b>${s.group}</b><small>${s.time} · ${s.place}</small></div>
        <span class="dot"></span>
      </li>`
    )
    .join("");
}

function drawChart() {
  const canvas = $("#chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const pad = { top: 16, bottom: 28, left: 8, right: 8 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = 20;
  const barW = 62;
  const gap = (innerW - barW * state.weeks.length) / (state.weeks.length - 1 || 1);

  // grid lines
  ctx.strokeStyle = "#eef1f8";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (innerH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  state.weeks.forEach((week, i) => {
    const x = pad.left + i * (barW + gap);
    const h = (week.present / max) * innerH;
    const y = pad.top + innerH - h;

    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, "#6366f1");
    grad.addColorStop(1, "#a5b4fc");
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, barW, h, 10);
    ctx.fill();

    ctx.fillStyle = "#6b7a90";
    ctx.font = "13px Segoe UI, Tahoma, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(week.label, x + barW / 2, H - 8);

    ctx.fillStyle = "#0e1729";
    ctx.font = "bold 12.5px Segoe UI, Tahoma, sans-serif";
    ctx.fillText(String(week.present), x + barW / 2, y - 7);
  });

  const avg = Math.round(
    (state.weeks.reduce((s, w) => s + w.present, 0) /
      state.weeks.reduce((s, w) => s + w.total, 0)) * 100
  );
  $("#avgPill").textContent = "متوسط " + avg + "%";
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/* ---------- students ---------- */
function renderStudents(filter = "") {
  const term = filter.trim();
  const rows = state.students.filter(
    (s) => !term || s.name.includes(term) || s.phone.includes(term)
  );

  $("#studentsBody").innerHTML = rows
    .map((s) => {
      const pct = Math.round((s.present / Math.max(1, s.total)) * 100);
      return `
      <tr>
        <td>
          <div class="who">
            <span class="avatar">${initials(s.name)}</span>
            <div><div>${s.name}</div><div class="muted" style="font-size:12px">حضر ${s.present} من ${s.total}</div></div>
          </div>
        </td>
        <td>${s.group}</td>
        <td dir="ltr" style="text-align:right">${s.phone}</td>
        <td>
          <div class="att-cell">
            <div class="bar"><i style="width:${pct}%"></i></div>
            <span>${pct}%</span>
          </div>
        </td>
        <td><span class="pill ${s.paid ? "ok" : "late"}">${s.paid ? "مدفوع" : "متأخر"}</span></td>
      </tr>`;
    })
    .join("");

  $("#studentsEmpty").classList.toggle("hidden", rows.length > 0);
}

$("#search").addEventListener("input", (e) => renderStudents(e.target.value));

/* ---------- attendance ---------- */
function renderGroups() {
  const options = state.groups.map((g) => `<option value="${g}">${g}</option>`).join("");
  $("#groupSelect").innerHTML = options;
  $("#fGroup").innerHTML = options;
  $("#groupSelect").value = state.today.group;
  if (!state.groups.includes(state.today.group)) state.today.group = state.groups[0];
}

function renderAttendance() {
  const group = state.today.group;
  const list = state.students.filter((s) => s.group === group);

  $("#attList").innerHTML = list
    .map((s) => {
      const on = !!state.today.marked[s.id];
      return `
      <div class="att-row ${on ? "on" : ""}" data-id="${s.id}">
        <div class="who">
          <span class="avatar">${initials(s.name)}</span>
          <div>${s.name}</div>
        </div>
        <button class="toggle" data-id="${s.id}">${on ? "حاضر" : "غايب"}</button>
      </div>`;
    })
    .join("");

  updateAttSummary();
}

function updateAttSummary() {
  const group = state.today.group;
  const list = state.students.filter((s) => s.group === group);
  const present = list.filter((s) => state.today.marked[s.id]).length;
  $("#attSummary").textContent = `${present} حاضر · ${list.length - present} غايب`;
  $("#attTotal").textContent = list.length;
  $("#attPresent").textContent = present;
  $("#attAbsent").textContent = list.length - present;
}

$("#allPresent").addEventListener("click", () => {
  state.students
    .filter((s) => s.group === state.today.group)
    .forEach((s) => (state.today.marked[s.id] = true));
  renderAttendance();
  save();
});

$("#attList").addEventListener("click", (e) => {
  const btn = e.target.closest(".toggle");
  const row = e.target.closest(".att-row");
  if (!btn || !row) return;
  const id = Number(btn.dataset.id);
  state.today.marked[id] = !state.today.marked[id];
  row.classList.toggle("on", state.today.marked[id]);
  btn.textContent = state.today.marked[id] ? "حاضر" : "غايب";
  updateAttSummary();
  save();
});

$("#groupSelect").addEventListener("change", (e) => {
  state.today.group = e.target.value;
  state.today.marked = {};
  renderAttendance();
  save();
});

$("#saveAtt").addEventListener("click", () => {
  const group = state.today.group;
  const list = state.students.filter((s) => s.group === group);
  const present = list.filter((s) => state.today.marked[s.id]);

  if (!present.length) {
    toast("علّم الطلاب اللي حضروا الأول");
    return;
  }

  present.forEach((s) => {
    s.present += 1;
    s.total += 1;
  });
  list.filter((s) => !state.today.marked[s.id]).forEach((s) => {
    s.total += 1;
  });

  const last = state.weeks[state.weeks.length - 1];
  last.present = Math.min(last.total, last.present + present.length);

  const todayLabel = new Date().toLocaleDateString("ar-EG", { day: "numeric", month: "long" });
  state.log.unshift({ group, date: todayLabel, present: present.length, total: list.length });
  state.log = state.log.slice(0, 5);

  save();
  renderStudents($("#search").value);
  renderStats();
  renderAttendance();
  renderLog();
  toast(`تم تسجيل حضور ${present.length} طالب`);
});

/* ---------- sessions log ---------- */
function renderLog() {
  const rows = state.log || [];
  $("#logList").innerHTML = rows
    .map(
      (r) => `
      <div class="log-row">
        <div>
          <div class="lg-group">${r.group}</div>
          <div class="lg-date">${r.date}</div>
        </div>
        <div class="lg-count">${r.present} من ${r.total} حاضر</div>
        <span class="pill ${r.present === r.total ? "ok" : "late"}">${r.present === r.total ? "حضور كامل" : "غياب"}</span>
      </div>`
    )
    .join("");
}

/* ---------- payments ---------- */function renderPayments() {
  const paid = state.students.filter((s) => s.paid).length;
  $("#paidPill").textContent = `${paid} من ${state.students.length} مدفوع`;

  $("#payList").innerHTML = state.students
    .map(
      (s) => `
      <div class="pay-row">
        <div class="who">
          <span class="avatar">${initials(s.name)}</span>
          <div>
            <div>${s.name}</div>
            <div class="muted" style="font-size:12px">${s.group}</div>
          </div>
        </div>
        <div class="amount">${money(s.fee)}<small>ج.م</small></div>
        <span class="pill ${s.paid ? "ok" : "late"}">${s.paid ? "مدفوع" : "متأخر"}</span>
        <button class="btn small ${s.paid ? "ghost" : "primary"}" data-id="${s.id}" ${s.paid ? "disabled" : ""}>
          ${s.paid ? "تم" : "تحصيل"}
        </button>
      </div>`
    )
    .join("");
}

$("#payList").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-id]");
  if (!btn || btn.disabled) return;
  const student = state.students.find((s) => s.id === Number(btn.dataset.id));
  if (!student) return;
  student.paid = true;
  save();
  renderPayments();
  renderStats();
  toast(`تم تحصيل ${money(student.fee)} ج.م من ${student.name}`);
});

/* ---------- add student ---------- */
function openModal() {
  $("#fName").value = "";
  $("#fPhone").value = "";
  $("#fFee").value = "400";
  $("#fGroup").value = state.groups[0];
  $("#modalBack").classList.remove("hidden");
  setTimeout(() => $("#fName").focus(), 60);
}

function closeModal() {
  $("#modalBack").classList.add("hidden");
}

$("#addBtn").addEventListener("click", openModal);
$("#closeModal").addEventListener("click", closeModal);
$("#cancelModal").addEventListener("click", closeModal);
$("#modalBack").addEventListener("click", (e) => {
  if (e.target.id === "modalBack") closeModal();
});

$("#saveStudent").addEventListener("click", () => {
  const name = $("#fName").value.trim();
  const phone = $("#fPhone").value.trim();
  const group = $("#fGroup").value;
  const fee = Number($("#fFee").value) || 400;

  if (!name) {
    toast("اكتب اسم الطالب الأول");
    $("#fName").focus();
    return;
  }

  state.students.push({
    id: Date.now(),
    name,
    phone: phone || "—",
    group,
    fee,
    paid: false,
    present: 0,
    total: 0
  });

  save();
  closeModal();
  renderStudents($("#search").value);
  renderStats();
  renderPayments();
  if (state.today.group === group) renderAttendance();
  toast(`تم إضافة ${name}`);
});

/* ---------- boot ---------- */
function boot() {
  renderGroups();
  renderStats();
  renderToday();
  renderStudents();
  renderAttendance();
  renderPayments();
  renderLog();
  drawChart();

  const today = new Date();
  $("#dateChip").textContent = today.toLocaleDateString("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
}

boot();

/* أدوات صغيرة للتجربة والاختبار */
window.Hissa = { state, save, renderStats, renderStudents, renderPayments, renderAttendance, go };
