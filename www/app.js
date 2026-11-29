
const $ = id => document.getElementById(id);

const KEY = "studyflow_complete_v1";

const defaults = {
  subjects: [
    "Programming", "Math 0", "Physics",
    "Discrete", "English", "Qadaia"
  ],
  tasks: [],
  schedule: [],
  notes: [],
  focusMinutes: 0,
  sessions: 0,
  theme: "dark"
};

let data;

try {
  data = {
    ...defaults,
    ...JSON.parse(localStorage.getItem(KEY) || "{}")
  };
} catch {
  data = { ...defaults };
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(data));
}

let taskFilter = "all";
let timerSeconds = 25 * 60;
let selectedMinutes = 25;
let timerInterval = null;
let timerRunning = false;
let timerMode = "focus";
let sessionStart = null;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

// التنقل بين الصفحات
function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === pageId);
  });

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === pageId);
  });

  if (pageId === "homePage") renderHome();
  if (pageId === "tasksPage") renderTasks();
  if (pageId === "subjectsPage") renderSubjects();
  if (pageId === "schedulePage") renderSchedule();
  if (pageId === "statsPage") renderStats();
  if (pageId === "notesPage") renderNotes();

  window.scrollTo(0, 0);
}

document.addEventListener("click", e => {
  const pageButton = e.target.closest("[data-page]");
  if (pageButton) showPage(pageButton.dataset.page);
});

// تاريخ اليوم
$("todayDate").textContent =
  new Date().toLocaleDateString("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

// قائمة المواد
function renderSubjectOptions() {
  $("taskSubject").innerHTML =
    '<option value="">بدون مادة</option>' +
    data.subjects.map(s =>
      `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`
    ).join("");
}

// المهام
$("taskForm").addEventListener("submit", e => {
  e.preventDefault();

  data.tasks.push({
    id: Date.now() + Math.random(),
    title: $("taskInput").value.trim(),
    subject: $("taskSubject").value,
    date: $("taskDate").value,
    priority: $("taskPriority").value,
    done: false
  });

  $("taskForm").reset();
  save();
  renderTasks();
  renderHome();
});

function renderTasks() {
  const filtered = data.tasks.filter(task => {
    if (taskFilter === "done") return task.done;
    if (taskFilter === "pending") return !task.done;
    return true;
  });

  $("taskList").innerHTML = filtered.length
    ? filtered.map(task => `
      <div class="task-item ${task.done ? "done" : ""}">
        <input type="checkbox"
          data-toggle-task="${task.id}"
          ${task.done ? "checked" : ""}>
        <div class="task-info">
          <strong>${escapeHTML(task.title)}</strong>
          <p class="task-meta">
            ${escapeHTML(task.subject || "عام")}
            · ${escapeHTML(task.date || "بدون موعد")}
          </p>
          <span class="priority">${escapeHTML(task.priority)}</span>
        </div>
        <button class="delete-btn"
          data-delete-task="${task.id}">×</button>
      </div>
    `).join("")
    : '<div class="panel muted">لا توجد مهام هنا. ابدأ بإضافة مهمة جديدة!</div>';

  renderSubjectOptions();
}

document.querySelectorAll(".filter").forEach(btn => {
  if (btn.dataset.filter) {
    btn.addEventListener("click", () => {
      taskFilter = btn.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach(b =>
        b.classList.toggle("active", b === btn)
      );
      renderTasks();
    });
  }
});

document.addEventListener("change", e => {
  const id = e.target.dataset.toggleTask;
  if (!id) return;

  const task = data.tasks.find(t => String(t.id) === id);
  if (task) {
    task.done = e.target.checked;
    save();
    renderTasks();
    renderHome();
    renderStats();
  }
});

document.addEventListener("click", e => {
  const id = e.target.dataset.deleteTask;
  if (!id) return;

  data.tasks = data.tasks.filter(t => String(t.id) !== id);
  save();
  renderTasks();
  renderHome();
  renderStats();
});

// الصفحة الرئيسية
function renderHome() {
  const total = data.tasks.length;
  const done = data.tasks.filter(t => t.done).length;
  const percent = total ? Math.round(done / total * 100) : 0;

  $("homeTasks").textContent = total;
  $("homeDone").textContent = done;
  $("homePercent").textContent = percent + "%";
  $("homeProgress").style.width = percent + "%";
  $("homeHours").textContent =
    (data.focusMinutes / 60).toFixed(1);
  $("homeSubjects").textContent = data.subjects.length;

  const upcoming = data.tasks.filter(t => !t.done).slice(0, 4);

  $("homeTaskList").innerHTML = upcoming.length
    ? upcoming.map(t => `
      <div class="task-item">
        <div class="task-info">
          <strong>${escapeHTML(t.title)}</strong>
          <p class="task-meta">${escapeHTML(t.subject || "عام")}</p>
        </div>
      </div>
    `).join("")
    : '<div class="panel muted">مفيش مهام معلقة، ممتاز! 🎉</div>';
}

// المواد
$("subjectForm").addEventListener("submit", e => {
  e.preventDefault();

  const name = $("subjectInput").value.trim();
  if (!name) return;

  if (data.subjects.some(s => s.toLowerCase() === name.toLowerCase())) {
    alert("المادة موجودة بالفعل");
    return;
  }

  data.subjects.push(name);
  $("subjectInput").value = "";
  save();
  renderSubjects();
  renderSubjectOptions();
  renderHome();
});

function renderSubjects() {
  $("subjectList").innerHTML = data.subjects.map((subject, index) => {
    const related = data.tasks.filter(t => t.subject === subject);
    const done = related.filter(t => t.done).length;
    const percent = related.length
      ? Math.round(done / related.length * 100) : 0;

    return `
      <div class="subject-card">
        <h3>📘 ${escapeHTML(subject)}</h3>
        <div class="progress">
          <div style="width:${percent}%"></div>
        </div>
        <small>${done} من ${related.length} مهام مكتملة</small>
        <button class="delete-btn"
          data-delete-subject="${index}"
          aria-label="حذف المادة">حذف المادة ×</button>
      </div>
    `;
  }).join("");
}

document.addEventListener("click", e => {
  const index = e.target.dataset.deleteSubject;
  if (index === undefined) return;

  if (!confirm("حذف المادة؟ ستظل المهام القديمة موجودة بدون مادة.")) return;

  data.subjects.splice(Number(index), 1);
  save();
  renderSubjects();
  renderSubjectOptions();
  renderHome();
});

// الجدول الأسبوعي
$("scheduleForm").addEventListener("submit", e => {
  e.preventDefault();

  data.schedule.push({
    id: Date.now(),
    title: $("scheduleTitle").value.trim(),
    day: $("scheduleDay").value,
    time: $("scheduleTime").value
  });

  $("scheduleForm").reset();
  save();
  renderSchedule();
});

function renderSchedule() {
  const days = [
    "السبت", "الأحد", "الإثنين", "الثلاثاء",
    "الأربعاء", "الخميس", "الجمعة"
  ];

  $("scheduleList").innerHTML = days.map(day => {
    const items = data.schedule
      .filter(item => item.day === day)
      .sort((a, b) => a.time.localeCompare(b.time));

    return `
      <div class="panel">
        <h3>${day}</h3>
        ${items.length ? items.map(item => `
          <div class="schedule-item">
            <div class="task-info">
              <strong>${escapeHTML(item.title)}</strong>
              <p class="task-meta">${escapeHTML(item.time)}</p>
            </div>
            <button class="delete-btn"
              data-delete-schedule="${item.id}">×</button>
          </div>
        `).join("") : '<p class="muted">لا توجد جلسات لهذا اليوم.</p>'}
      </div>
    `;
  }).join("");
}

document.addEventListener("click", e => {
  const id = e.target.dataset.deleteSchedule;
  if (!id) return;

  data.schedule = data.schedule.filter(x => String(x.id) !== id);
  save();
  renderSchedule();
});

// مؤقت التركيز
function updateTimerDisplay() {
  const mins = Math.floor(timerSeconds / 60);
  const secs = timerSeconds % 60;

  $("timerDisplay").textContent =
    String(mins).padStart(2, "0") + ":" +
    String(secs).padStart(2, "0");
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerRunning = false;
  $("timerStart").textContent = "ابدأ";
}

function startTimer() {
  if (timerRunning) {
    stopTimer();
    return;
  }

  timerRunning = true;
  sessionStart = Date.now();
  $("timerStart").textContent = "إيقاف مؤقت";

  timerInterval = setInterval(() => {
    timerSeconds--;
    updateTimerDisplay();

    if (timerSeconds <= 0) {
      stopTimer();

      if (timerMode === "focus") {
        data.focusMinutes += selectedMinutes;
        data.sessions++;
        save();
        alert("أحسنت! انتهت جلسة التركيز 🎉");
      } else {
        alert("انتهت الاستراحة. حان وقت التركيز!");
      }

      renderHome();
      renderStats();
      $("focusSessions").textContent =
        "جلسات مكتملة: " + data.sessions;
      timerSeconds = selectedMinutes * 60;
      updateTimerDisplay();
    }
  }, 1000);
}

$("timerStart").addEventListener("click", startTimer);

$("timerReset").addEventListener("click", () => {
  stopTimer();
  timerSeconds = selectedMinutes * 60;
  updateTimerDisplay();
});

document.querySelectorAll("[data-minutes]").forEach(btn => {
  btn.addEventListener("click", () => {
    stopTimer();
    selectedMinutes = Number(btn.dataset.minutes);
    timerMode = selectedMinutes === 5 ? "break" : "focus";
    timerSeconds = selectedMinutes * 60;

    $("timerMode").textContent =
      timerMode === "break" ? "وقت الاستراحة" : "وقت التركيز";

    document.querySelectorAll("[data-minutes]").forEach(b =>
      b.classList.toggle("active", b === btn)
    );

    updateTimerDisplay();
  });
});

$("focusSessions").textContent =
  "جلسات مكتملة: " + data.sessions;

// الإحصائيات
function renderStats() {
  const total = data.tasks.length;
  const done = data.tasks.filter(t => t.done).length;
  const percent = total ? Math.round(done / total * 100) : 0;

  $("statsPercent").textContent = percent + "%";
  $("statsProgress").style.width = percent + "%";
  $("statsTotal").textContent = total;
  $("statsDone").textContent = done;
  $("statsMinutes").textContent = data.focusMinutes;
  $("statsSessions").textContent = data.sessions;

  $("subjectStats").innerHTML = data.subjects.map(subject => {
    const related = data.tasks.filter(t => t.subject === subject);
    const completed = related.filter(t => t.done).length;
    const value = related.length
      ? Math.round(completed / related.length * 100) : 0;

    return `
      <div style="margin:18px 0">
        <div class="progress-info">
          <span>${escapeHTML(subject)}</span>
          <strong>${value}%</strong>
        </div>
        <div class="progress"><div style="width:${value}%"></div></div>
      </div>
    `;
  }).join("") || '<p class="muted">أضف موادك لعرض تقدمك.</p>';
}

// الملاحظات
$("noteForm").addEventListener("submit", e => {
  e.preventDefault();

  data.notes.unshift({
    id: Date.now(),
    title: $("noteTitle").value.trim(),
    content: $("noteContent").value.trim()
  });

  $("noteForm").reset();
  save();
  renderNotes();
});

function renderNotes() {
  $("notesList").innerHTML = data.notes.length
    ? data.notes.map(note => `
      <div class="note-item">
        <div class="note-info">
          <strong>${escapeHTML(note.title)}</strong>
          <p class="task-meta">${escapeHTML(note.content)}</p>
        </div>
        <button class="delete-btn"
          data-delete-note="${note.id}">×</button>
      </div>
    `).join("")
    : '<div class="panel muted">لم تحفظ أي ملاحظات حتى الآن.</div>';
}

document.addEventListener("click", e => {
  const id = e.target.dataset.deleteNote;
  if (!id) return;

  data.notes = data.notes.filter(n => String(n.id) !== id);
  save();
  renderNotes();
});

// الإعدادات
function applyTheme() {
  document.body.classList.toggle("light", data.theme === "light");
}

$("settingsBtn").addEventListener("click", () => {
  showPage("settingsPage");
});

$("themeBtn").addEventListener("click", () => {
  data.theme = data.theme === "dark" ? "light" : "dark";
  save();
  applyTheme();
});

$("exportBtn").addEventListener("click", () => {
  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "StudyFlow-backup.json";
  link.click();
  URL.revokeObjectURL(url);
});

$("importBtn").addEventListener("click", () => {
  $("importFile").click();
});

$("importFile").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const imported = JSON.parse(await file.text());

    if (!imported || !Array.isArray(imported.tasks) ||
        !Array.isArray(imported.subjects) ||
        !Array.isArray(imported.schedule) ||
        !Array.isArray(imported.notes)) {
      throw new Error("Invalid backup");
    }

    if (!confirm("استيراد النسخة سيستبدل البيانات الحالية. هل تريد المتابعة؟")) return;

    data = { ...defaults, ...imported };
    save();
    location.reload();
  } catch {
    alert("ملف النسخة الاحتياطية غير صالح.");
  } finally {
    e.target.value = "";
  }
});

$("clearBtn").addEventListener("click", () => {
  if (!confirm("هل أنت متأكد؟ سيتم حذف جميع بياناتك نهائياً.")) return;

  data = {
    ...defaults,
    subjects: [...defaults.subjects]
  };

  save();
  stopTimer();
  location.reload();
});

// تشغيل التطبيق
applyTheme();
renderSubjectOptions();
renderHome();
renderTasks();
renderSubjects();
renderSchedule();
renderStats();
renderNotes();
updateTimerDisplay();

/* =================================
   STUDYFLOW AI - PDF READER
================================= */

const aiFile = $("chapterFile");
const aiText = $("chapterText");
const aiButton = $("generateSummary");
const aiResult = $("aiResult");

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}


async function extractPDFText(file) {
  if (!window.pdfjsLib) {
    throw new Error("مكتبة PDF.js غير محملة.");
  }

  if (!window.Tesseract) {
    throw new Error("مكتبة OCR غير محملة. تحقق من الإنترنت.");
  }

  const buffer = await file.arrayBuffer();

  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(buffer)
  }).promise;

  let fullText = "";
  let ocrWorker = null;

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      let pageText = content.items
        .map(item => item.str)
        .join(" ")
        .trim();

      if (pageText.length < 60) {
        if (!ocrWorker) {
          aiButton.textContent = "⏳ تجهيز قارئ الصور...";
          ocrWorker = await Tesseract.createWorker("eng+ara");
        }

        aiButton.textContent =
          `📖 قراءة الصفحة ${pageNumber} من ${pdf.numPages}...`;

        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const context = canvas.getContext("2d");

        await page.render({
          canvasContext: context,
          viewport
        }).promise;

        const result = await ocrWorker.recognize(canvas);
        pageText = result.data.text.trim();

        canvas.width = 0;
        canvas.height = 0;
      }

      fullText += `\n\n--- الصفحة ${pageNumber} ---\n${pageText}`;
    }
  } finally {
    if (ocrWorker) {
      await ocrWorker.terminate();
    }
  }

  return fullText.trim();
}


function organizeStudyText(rawText) {
  const lines = rawText.split("\n");
  let html = "";
  let section = "";
  let content = [];

  function saveSection() {
    if (!section && !content.length) return;

    html += `
      <details class="study-section" open>
        <summary>${escapeHTML(section || "محتوى الشرح")}</summary>
        <div class="study-section-content">
          ${content.map(line => {
            const value = escapeHTML(line);

            if (/^[-•*]\s/.test(line)) {
              return `<p class="study-point">🔹 ${value.replace(/^[-•*]\s*/, "")}</p>`;
            }

            if (!line.trim()) return "<br>";

            return `<p>${value}</p>`;
          }).join("")}
        </div>
      </details>
    `;

    section = "";
    content = [];
  }

  lines.forEach(line => {
    const isHeading =
      /^(#{1,3}\s|(\d+[.)-]\s)|عنوان:|الجزء\s)/.test(line.trim());

    if (isHeading) {
      saveSection();
      section = line.replace(/^#{1,3}\s*/, "").trim();
    } else {
      content.push(line);
    }
  });

  saveSection();

  return html;
}

aiButton.addEventListener("click", async () => {
  try {
    aiButton.disabled = true;
    aiButton.textContent = "⏳ الأستاذ الذكي يعمل...";

    let text = aiText.value.trim();
    const file = aiFile.files[0];

    if (file) {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("اختر ملف PDF صحيح.");
      }
      text = await extractPDFText(file);
      aiText.value = text;
    }

    if (!text) {
      throw new Error("ارفع ملف PDF أو الصق نص الشابتر أولاً.");
    }

    if (text.length < 100) {
      throw new Error("النص قصير جدًا للتحليل.");
    }

    if (text.length > 30000) {
      throw new Error("الشابتر طويل جدًا. قسّمه إلى أجزاء أصغر.");
    }

    const subject =
      $("chapterSubject").value.trim() || "غير محددة";

    const chapter =
      $("chapterName").value.trim() || "شابتر جديد";

    const level =
      $("chapterLevel").value || "جامعي";

    aiResult.innerHTML =
      "<div class='panel'>⏳ جاري التواصل مع الأستاذ الذكي...</div>";

    
const response = await fetch(
  "https://studyflow-ai.alshabrawy339.workers.dev",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: $("aiModel").value,
      prompt: `
أنت StudyFlow AI، أستاذ جامعي ذكي وخبير في علوم الحاسب والبرمجة.

معلومات الدرس:
المادة: ${subject}
الشابتر: ${chapter}
المستوى: ${level}

مهمتك:
اقرأ محتوى الشابتر بالكامل، وافهم موضوعه أولاً، ثم أنشئ درساً تعليمياً احترافياً يناسب مستوى الطالب.

لا تستخدم قالباً جامداً؛ اختر طريقة الشرح والأمثلة المناسبة لطبيعة الموضوع.

## أولاً: فهم الشابتر
- حدد موضوع الشابتر الرئيسي.
- استخرج الأفكار والمفاهيم الأساسية.
- حدد العلاقة بين أجزاء الشابتر.
- وضح ما الذي يجب أن يتعلمه الطالب.

## ثانياً: الملخص الذكي
- قدم ملخصاً شاملاً دون إهمال المعلومات المهمة.
- رتب الأفكار من الأسهل إلى الأصعب.
- حدد أهم النقاط التي يجب حفظها وفهمها.

## ثالثاً: الشرح التفصيلي
- اشرح كل مفهوم بلغة عربية واضحة وبسيطة.
- اشرح المصطلحات التقنية باللغة الإنجليزية ومعناها بالعربية.
- استخدم أمثلة من الحياة العملية لتقريب الأفكار.
- لا تفترض أن الطالب لديه معرفة مسبقة بالموضوع.
- وضح كيف ولماذا تعمل كل فكرة.

## رابعاً: التطبيق العملي
إذا كان الشابتر متعلقاً بالبرمجة أو علوم الحاسب:
- قدم أمثلة برمجية صحيحة.
- اشرح الكود خطوة بخطوة.
- وضح المدخلات والمخرجات.
- اذكر الاستخدامات العملية.
إذا كان الشابتر نظرياً:
- قدم أمثلة واقعية وتطبيقات مرتبطة بالموضوع.

## خامساً: التعريفات والمصطلحات
اعرض أهم المصطلحات في صورة:
- المصطلح الإنجليزي.
- الترجمة العربية.
- التعريف المبسط.
- مثال يساعد على فهمه.

## سادساً: المقارنات
- قارن بين المفاهيم المتشابهة.
- وضح أوجه التشابه والاختلاف.
- استخدم جداول نصية واضحة عند الحاجة.

## سابعاً: الأخطاء الشائعة
- اذكر الأخطاء التي قد يقع فيها الطالب.
- وضح سبب الخطأ وطريقة تصحيحه.

## ثامناً: الخريطة الذهنية
أنشئ خريطة ذهنية نصية تربط الموضوع الرئيسي بالأفكار الفرعية، باستخدام الأسهم والتفرعات.

## تاسعاً: اختبر فهمك
أنشئ:
- 10 أسئلة اختيار من متعدد.
- 5 أسئلة صح أو خطأ.
- 5 أسئلة قصيرة.
اجعل الأسئلة متنوعة وتقيس الفهم وليس الحفظ فقط.
ضع الإجابات الصحيحة والتفسيرات في قسم منفصل بعد الأسئلة.

## عاشراً: مراجعة الامتحان
- أهم الأفكار التي تستحق المراجعة.
- أهم التعريفات والمصطلحات.
- القوانين أو الأكواد المهمة إن وجدت.
- نقاط قد تسبب الخلط بين المفاهيم.

## قواعد الذكاء والجودة
- لا تخترع معلومات غير موجودة في الشابتر.
- إذا احتجت إلى معلومة إضافية لتوضيح مفهوم، وضح أنها معلومة مساعدة.
- لا تكرر نفس الشرح في أكثر من قسم.
- لا تحذف التفاصيل المهمة لمجرد الاختصار.
- اضبط مستوى الشرح حسب مستوى الطالب.
- استخدم العربية مع المصطلحات الإنجليزية.
- إذا كان جزء من المحتوى غير واضح، اذكر ذلك صراحة.
- لا تقدم أسئلة أو إجابات خارج موضوع الشابتر.
- استخدم عناوين تبدأ بعلامة ##.
- استخدم شرطة - للنقاط والقوائم، ولا تبدأ أسطر المحتوى بأرقام متسلسلة.

محتوى الشابتر المراد تحليله:

${text}
      `
    })
  }
);

const data = await response.json();

if (!response.ok) {
  throw new Error(
    data.error || "فشل الاتصال بالأستاذ الذكي."
  );
}

if (!data.text) {
  throw new Error("لم يصل رد من الأستاذ الذكي.");
}


        
    window.studyChapterText = data.text;
    window.studySubject = subject;
    window.studyChapter = chapter;

    aiResult.innerHTML = `
      <div class="panel study-result">

        <h2>🎓 شرح الشابتر - StudyFlow</h2>

        <p class="muted">
          النموذج المستخدم: ${escapeHTML(data.provider || "AI")}
        </p>

        <div class="study-toolbar">
          <button onclick="document.querySelectorAll('.study-section').forEach(x => x.open = true)">
            📖 فتح الكل
          </button>

          <button onclick="document.querySelectorAll('.study-section').forEach(x => x.open = false)">
            📕 إغلاق الكل
          </button>
        </div>

        ${organizeStudyText(data.text)}

        <div class="panel" id="quizPanel">
          <h2>🎯 اختبر نفسك</h2>
          <p>هل أنت مستعد لاختبار فهمك للشابتر؟</p>
          <button id="startQuizBtn">
            🚀 ابدأ الامتحان التفاعلي
          </button>
          <div id="quizResult"></div>
        </div>

      </div>
    `;


  } catch (error) {
    aiResult.innerHTML = `
      <div class="panel">
        <p style="color:#ff7070">
          ${escapeHTML(error.message)}
        </p>
      </div>
    `;
  } finally {
    aiButton.disabled = false;
    aiButton.textContent = "✨ إنشاء الملخص الذكي";
  }
});


let studyQuizQuestions = [];
let studyQuizIndex = 0;
let studyQuizScore = 0;
let studyQuizAnswered = false;

document.addEventListener("click", async (event) => {

  const target = event.target;
  if (!(target instanceof Element)) return;

  // بدء الامتحان
  if (target.closest("#startQuizBtn")) {

    const result = document.getElementById("quizResult");
    const startBtn = document.getElementById("startQuizBtn");

    if (!window.studyChapterText) {
      result.textContent = "ارفع الشابتر وحلله أولاً.";
      return;
    }

    startBtn.disabled = true;
    startBtn.textContent = "⏳ جاري إعداد الامتحان...";

    try {
      const response = await fetch(
        "https://studyflow-ai.alshabrawy339.workers.dev",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: $("aiModel").value,
            prompt: `
أنشئ امتحاناً تفاعلياً من محتوى الشابتر التالي.

المادة: ${window.studySubject}
الشابتر: ${window.studyChapter}

المطلوب:
- 10 أسئلة اختيار من متعدد.
- كل سؤال له 4 اختيارات.
- سؤال واحد فقط صحيح.
- اجعل الأسئلة متنوعة وتقيس الفهم والتطبيق.
- اكتب تفسيراً واضحاً للإجابة الصحيحة.
- لا تستخدم معلومات خارج محتوى الشابتر.

أعد النتيجة بصيغة JSON فقط، دون Markdown أو أي نص إضافي.

التنسيق المطلوب:
{
  "questions": [
    {
      "question": "نص السؤال",
      "options": [
        "الاختيار الأول",
        "الاختيار الثاني",
        "الاختيار الثالث",
        "الاختيار الرابع"
      ],
      "answer": 0,
      "explanation": "تفسير الإجابة الصحيحة"
    }
  ]
}

مهم: answer هو رقم الاختيار الصحيح ويبدأ من صفر.

محتوى الشابتر:
${window.studyChapterText}
            `
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "فشل إنشاء الامتحان.");
      }

      let quizText = data.text || "";

      quizText = quizText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      const firstBrace = quizText.indexOf("{");
      const lastBrace = quizText.lastIndexOf("}");

      if (firstBrace === -1 || lastBrace === -1) {
        throw new Error("لم يصل الامتحان بصيغة صحيحة.");
      }

      const quizData = JSON.parse(
        quizText.substring(firstBrace, lastBrace + 1)
      );

      if (
        !Array.isArray(quizData.questions) ||
        quizData.questions.length === 0
      ) {
        throw new Error("لم يتم إنشاء أسئلة.");
      }

      studyQuizQuestions = quizData.questions;

      studyQuizQuestions.forEach(q => {
        if (
          !q.question ||
          !Array.isArray(q.options) ||
          q.options.length !== 4 ||
          !Number.isInteger(q.answer) ||
          q.answer < 0 ||
          q.answer > 3
        ) {
          throw new Error("بعض الأسئلة غير مكتملة.");
        }
      });

      studyQuizIndex = 0;
      studyQuizScore = 0;
      studyQuizAnswered = false;

      startBtn.style.display = "none";

      showStudyQuizQuestion();

    } catch (error) {
      result.innerHTML = `
        <p style="color:#ff7070">
          ${escapeHTML(error.message)}
        </p>
      `;

      startBtn.disabled = false;
      startBtn.textContent = "🔄 حاول مرة أخرى";
    }
  }

  // اختيار إجابة
  const optionBtn = target.closest("[data-quiz-option]");

  if (optionBtn && !studyQuizAnswered) {

    const selected = Number(optionBtn.dataset.quizOption);
    const question = studyQuizQuestions[studyQuizIndex];

    studyQuizAnswered = true;

    const correct = selected === question.answer;

    if (correct) studyQuizScore++;

    document.querySelectorAll("[data-quiz-option]")
      .forEach(btn => {
        btn.disabled = true;

        if (Number(btn.dataset.quizOption) === question.answer) {
          btn.style.background = "#16834a";
          btn.style.color = "white";
        } else if (btn === optionBtn && !correct) {
          btn.style.background = "#b83232";
          btn.style.color = "white";
        }
      });

    const feedback = document.getElementById("quizFeedback");

    feedback.innerHTML = `
      <div class="panel">
        <h3 style="color:${correct ? "#16a34a" : "#ef4444"}">
          ${correct ? "✅ إجابة صحيحة!" : "❌ إجابة غير صحيحة"}
        </h3>

        <p>
          <strong>التفسير:</strong>
          ${escapeHTML(question.explanation || "لا يوجد تفسير إضافي.")}
        </p>

        <button id="nextQuizBtn">
          ${studyQuizIndex === studyQuizQuestions.length - 1
            ? "🏁 عرض النتيجة"
            : "السؤال التالي ←"}
        </button>
      </div>
    `;
  }

  // الانتقال للسؤال التالي
  if (target.closest("#nextQuizBtn")) {
    studyQuizIndex++;

    if (studyQuizIndex < studyQuizQuestions.length) {
      showStudyQuizQuestion();
    } else {
      showStudyQuizFinalResult();
    }
  }

  // إعادة الامتحان
  if (target.closest("#restartQuizBtn")) {
    studyQuizIndex = 0;
    studyQuizScore = 0;
    studyQuizAnswered = false;
    showStudyQuizQuestion();
  }

});

function showStudyQuizQuestion() {

  const result = document.getElementById("quizResult");
  const q = studyQuizQuestions[studyQuizIndex];

  studyQuizAnswered = false;

  result.innerHTML = `
    <div class="panel">

      <p>
        السؤال ${studyQuizIndex + 1}
        من ${studyQuizQuestions.length}
      </p>

      <h3>${escapeHTML(q.question)}</h3>

      <div style="display:grid;gap:10px;margin-top:15px">

        ${q.options.map((option, index) => `
          <button
            data-quiz-option="${index}"
            style="padding:13px;border-radius:10px;text-align:right"
          >
            ${index + 1}. ${escapeHTML(option)}
          </button>
        `).join("")}

      </div>

      <div id="quizFeedback"></div>

    </div>
  `;
}

function showStudyQuizFinalResult() {

  const result = document.getElementById("quizResult");

  const percentage = Math.round(
    (studyQuizScore / studyQuizQuestions.length) * 100
  );

  result.innerHTML = `
    <div class="panel" style="text-align:center">

      <h2>🏆 انتهى الامتحان!</h2>

      <h1>${studyQuizScore} / ${studyQuizQuestions.length}</h1>

      <h2>${percentage}%</h2>

      <p>
        ${
          percentage >= 80
            ? "🌟 ممتاز! فهمك للشابتر رائع."
            : percentage >= 50
              ? "👏 جيد! راجع بعض النقاط وحاول مرة أخرى."
              : "💪 محتاج مراجعة أكثر، لا تستسلم!"
        }
      </p>

      <button id="restartQuizBtn">
        🔄 أعد الامتحان
      </button>

    </div>
  `;
}
