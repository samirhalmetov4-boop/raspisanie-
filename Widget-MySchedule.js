// Виджет для бесплатного приложения Scriptable на iPhone.
// В приложении «Моё расписание» нажмите «Скопировать для виджета».
// Затем запустите этот скрипт один раз: он возьмёт текст из буфера обмена.
// Позже скрипт читает сохранённые данные и работает без интернета.

const fm = FileManager.local();
const dataPath = fm.joinPath(fm.documentsDirectory(), "moe-raspisanie-widget.json");
let data = null;

try {
  if (Pasteboard.pasteString()) {
    const copied = Pasteboard.pasteString();
    const parsed = JSON.parse(copied);
    if (parsed && (parsed.current || parsed.next || parsed.following || parsed.message)) {
      data = parsed;
      fm.writeString(dataPath, JSON.stringify(data));
    }
  }
} catch (error) {}

if (!data && fm.fileExists(dataPath)) {
  try { data = JSON.parse(fm.readString(dataPath)); } catch (error) {}
}

const widget = new ListWidget();
widget.backgroundColor = new Color("315ee8");
widget.setPadding(14, 16, 14, 16);

function addText(parent, text, size, color, bold = false) {
  const line = parent.addText(text || "");
  line.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  line.textColor = new Color(color);
  line.lineLimit = 1;
  return line;
}

if (!data) {
  addText(widget, "Моё расписание", 16, "ffffff", true);
  widget.addSpacer(6);
  addText(widget, "Откройте приложение и нажмите", 11, "e5ebff");
  addText(widget, "«Скопировать для виджета»", 11, "e5ebff");
} else if (config.widgetFamily === "small") {
  addText(widget, "СЛЕДУЮЩИЙ УРОК", 10, "dce5ff", true);
  widget.addSpacer(8);
  const lesson = data.next || data.following?.[0] || data.current;
  if (lesson) {
    addText(widget, lesson.name, 18, "ffffff", true);
    widget.addSpacer(5);
    addText(widget, `${lesson.start} · каб. ${lesson.room || "—"}`, 12, "e5ebff");
  } else {
    addText(widget, data.message || "Уроков нет", 16, "ffffff", true);
  }
} else {
  if (data.current) {
    addText(widget, "СЕЙЧАС", 9, "dce5ff", true);
    addText(widget, data.current.name, 16, "ffffff", true);
    addText(widget, `${data.current.start}–${data.current.end} · каб. ${data.current.room || "—"}`, 10, "e5ebff");
  } else {
    addText(widget, data.message || "Сейчас перемена", 15, "ffffff", true);
  }
  widget.addSpacer(7);
  widget.addText("──────────────").textColor = new Color("a9baff");
  widget.addSpacer(5);
  const items = data.next ? [data.next, ...(data.following || [])].slice(0, 3) : (data.following || []).slice(0, 3);
  if (!items.length && data.next) items.push(data.next);
  if (items.length) {
    for (const item of items) {
      const row = widget.addStack();
      row.spacing = 7;
      addText(row, item.start, 10, "dce5ff", true);
      addText(row, `${item.name} · ${item.room || "—"}`, 10, "ffffff");
      widget.addSpacer(3);
    }
  } else {
    addText(widget, "Больше уроков нет", 11, "e5ebff");
  }
}

widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
Script.setWidget(widget);
if (config.runsInApp) await widget.presentSmall();
Script.complete();
