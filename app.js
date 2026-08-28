const wordInput = document.getElementById("wordInput");
const searchBtn = document.getElementById("searchBtn");
const resultBox = document.getElementById("result");
const errorBox = document.getElementById("errorBox");
const wordText = document.getElementById("wordText");
const phoneticText = document.getElementById("phoneticText");
const meaningBox = document.getElementById("meaningBox");
const audioPlayer = document.getElementById("audioPlayer");
const audioStatus = document.getElementById("audioStatus");
const historySection = document.getElementById("historySection");
const historyList = document.getElementById("historyList");

const STORAGE_KEY = "eng_dict_history";

// ---------- 유틸리티 ----------

function showLoading() {
  resultBox.innerHTML = `<div class="loading">검색 중</div>`;
  resultBox.classList.remove("hidden");
  errorBox.classList.add("hidden");
  audioStatus.textContent = "";
}

function showError(msg) {
  resultBox.classList.add("hidden");
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
  audioStatus.textContent = "";
}

function getHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addHistory(word) {
  let hist = getHistory().filter((h) => h !== word);
  hist.unshift(word);
  if (hist.length > 20) hist = hist.slice(0, 20);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(hist));
  renderHistory();
}

function renderHistory() {
  const hist = getHistory();
  if (hist.length === 0) {
    historySection.classList.add("hidden");
    return;
  }
  historySection.classList.remove("hidden");
  historyList.innerHTML = hist
    .map(
      (w) =>
        `<li data-word="${w.replace(/"/g, "&quot;")}">${w}</li>`
    )
    .join("");
}

// ---------- 검색 ----------

async function searchWord(word) {
  showLoading();
  searchBtn.disabled = true;

  try {
    const res = await fetch("/.netlify/functions/get_word", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`서버 오류 (${res.status}): ${text}`);
    }

    const data = await res.json();

    // 결과 렌더링
    wordText.textContent = data.word || word;
    phoneticText.textContent = data.phonetic || "";

    meaningBox.innerHTML = "";
    if (data.meanings && data.meanings.length > 0) {
      data.meanings.forEach((m) => {
        const part = m.part || "";
        const mean = m.mean || "";
        const example = (m.example || "").trim();
        const div = document.createElement("div");
        div.className = "meaning-item";
        div.innerHTML = `
          ${part ? `<div class="part">${part}</div>` : ""}
          <div class="mean">${mean}</div>
          ${example ? `<div class="example">“${example}”</div>` : ""}
        `;
        meaningBox.appendChild(div);
      });
    } else {
      meaningBox.innerHTML =
        '<div class="meaning-item" style="border-left-color:#aaa"><div class="mean">뜻 정보가 없습니다.</div></div>';
    }

    // 오디오
    if (data.audioUrl) {
      audioPlayer.src = data.audioUrl;
      audioPlayer.style.display = "";
      audioStatus.textContent = "오디오 준비됨 — 재생 버튼을 누르세요";
    } else {
      audioPlayer.style.display = "none";
      audioStatus.textContent = "오디오를 생성할 수 없습니다";
    }

    resultBox.classList.remove("hidden");
    addHistory(word);
  } catch (err) {
    showError(`오류: ${err.message}`);
  } finally {
    searchBtn.disabled = false;
  }
}

// ---------- 이벤트 ----------

searchBtn.addEventListener("click", () => {
  const w = wordInput.value.trim();
  if (!w) {
    showError("단어를 입력해주세요.");
    return;
  }
  searchWord(w);
});

wordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    searchBtn.click();
  }
});

historyList.addEventListener("click", (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  wordInput.value = li.dataset.word;
  searchBtn.click();
});

// 초기 렌더링
renderHistory();
