const STORAGE_KEY = "dankbarkeit.entries.v1";
const todayKey = new Date().toISOString().slice(0, 10);

const form = document.querySelector("#gratitudeForm");
const fields = [
  document.querySelector("#gratitude-1"),
  document.querySelector("#gratitude-2"),
  document.querySelector("#gratitude-3"),
];
const saveStatus = document.querySelector("#saveStatus");
const historyList = document.querySelector("#historyList");
const clearTodayButton = document.querySelector("#clearToday");
const exportButton = document.querySelector("#exportEntries");
const weekday = document.querySelector("#weekday");
const dateLabel = document.querySelector("#dateLabel");

const dateFormatter = new Intl.DateTimeFormat("de-DE", {
  weekday: "long",
  day: "2-digit",
  month: "long",
});

const historyDateFormatter = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

let saveTimer;

function readEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function writeEntries(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function setSaveStatus(text) {
  saveStatus.textContent = text;
}

function getFieldValues() {
  return fields.map((field) => field.value.trim());
}

function saveToday(showConfirmation = true) {
  const entries = readEntries();
  const values = getFieldValues();

  if (values.every((value) => value === "")) {
    delete entries[todayKey];
  } else {
    entries[todayKey] = {
      items: values,
      updatedAt: new Date().toISOString(),
    };
  }

  writeEntries(entries);
  renderHistory();

  if (showConfirmation) {
    setSaveStatus("Gespeichert");
  }
}

function scheduleSave() {
  setSaveStatus("Speichert...");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveToday(), 350);
}

function loadToday() {
  const entries = readEntries();
  const todaysEntry = entries[todayKey]?.items || ["", "", ""];

  fields.forEach((field, index) => {
    field.value = todaysEntry[index] || "";
  });
}

function renderHistory() {
  const entries = readEntries();
  const sortedEntries = Object.entries(entries)
    .sort(([firstDate], [secondDate]) => secondDate.localeCompare(firstDate))
    .slice(0, 14);

  historyList.innerHTML = "";

  if (sortedEntries.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent =
      "Noch keine Einträge. Sobald du etwas speicherst, erscheint hier dein Rückblick.";
    historyList.append(emptyState);
    return;
  }

  sortedEntries.forEach(([date, entry]) => {
    const article = document.createElement("article");
    article.className = "history-item";

    const title = document.createElement("div");
    title.className = "history-date";
    title.textContent = historyDateFormatter.format(new Date(`${date}T12:00:00`));

    const list = document.createElement("ol");
    entry.items
      .filter((item) => item.trim() !== "")
      .forEach((item) => {
        const listItem = document.createElement("li");
        listItem.textContent = item;
        list.append(listItem);
      });

    article.append(title, list);
    historyList.append(article);
  });
}

function clearToday() {
  fields.forEach((field) => {
    field.value = "";
  });
  saveToday();
  fields[0].focus();
}

function exportEntries() {
  const entries = readEntries();
  const content = Object.entries(entries)
    .sort(([firstDate], [secondDate]) => secondDate.localeCompare(firstDate))
    .map(([date, entry]) => {
      const items = entry.items
        .filter(Boolean)
        .map((item, index) => `${index + 1}. ${item}`)
        .join("\n");
      return `${historyDateFormatter.format(new Date(`${date}T12:00:00`))}\n${items}`;
    })
    .join("\n\n");

  const blob = new Blob([content || "Noch keine Einträge."], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "dankbarkeit.txt";
  link.click();
  URL.revokeObjectURL(url);
}

function setupDate() {
  const [weekdayText, dateText] = dateFormatter.format(new Date()).split(", ");
  weekday.textContent = weekdayText;
  dateLabel.textContent = dateText;
}

fields.forEach((field) => {
  field.addEventListener("input", scheduleSave);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  saveToday();
});

clearTodayButton.addEventListener("click", clearToday);
exportButton.addEventListener("click", exportEntries);

setupDate();
loadToday();
renderHistory();
