const letters = {
  a: "1", b: "12", c: "14", d: "145", e: "15", f: "124", g: "1245",
  h: "125", i: "24", j: "245", k: "13", l: "123", m: "134", n: "1345",
  o: "135", p: "1234", q: "12345", r: "1235", s: "234", t: "2345",
  u: "136", v: "1236", w: "2456", x: "1346", y: "13456", z: "1356"
};
const letterForDots = Object.fromEntries(Object.entries(letters).map(([letter, dots]) => [dots, letter]));
const letterNames = Object.keys(letters);
const words = ["cat", "dog", "sun", "hat", "map", "bed", "pig", "cup"];
const keyboardDots = { "7": "1", "4": "2", "1": "3", "8": "4", "5": "5", "2": "6" };
const dotPositions = ["top left", "middle left", "bottom left", "top right", "middle right", "bottom right"];
const $ = (id) => document.getElementById(id);
const feedback = $("feedback");
const wordFeedback = $("word-feedback");
const selectedDots = new Set();
const wordDots = new Set();
let learnIndex = 0;
let practiceLetter = "a";
let practiceWord = words[0];
let wordIndex = 0;
let speechSpeed = Number($("speech-rate").value);

function speak(message) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const voice = new SpeechSynthesisUtterance(message);
  voice.rate = speechSpeed;
  window.speechSynthesis.speak(voice);
}

function announce(target, message) {
  target.textContent = message;
  speak(message);
}

function sortedDots(dots) {
  return [...dots].sort().join("");
}

function renderCell(container, activeDots, label) {
  container.setAttribute("aria-label", label);
  container.replaceChildren(...Array.from({ length: 6 }, (_, index) => {
    const dot = String(index + 1);
    const node = document.createElement("span");
    node.className = "braille-dot" + (activeDots.has(dot) ? " active" : "");
    node.textContent = dot;
    return node;
  }));
}

function updateDots(wordMode = false) {
  const dots = wordMode ? wordDots : selectedDots;
  const cellId = wordMode ? "word-dots" : "practice-dots";
  const buttonsId = wordMode ? "word-dot-buttons" : "dot-buttons";
  renderCell($(cellId), dots, wordMode ? "Dots for the current letter" : "Your Braille pattern");
  document.querySelectorAll("#" + buttonsId + " .dot-button").forEach((button) => {
    button.setAttribute("aria-pressed", String(dots.has(button.dataset.dot)));
  });
}

function showLearnLetter(announceLetter = false) {
  const letter = letterNames[learnIndex];
  const dots = letters[letter];
  const name = letter.toUpperCase();
  const numbers = [...dots].join(", ");
  $("learn-letter").textContent = name;
  $("learn-dots-text").textContent = "Dots " + numbers;
  $("learn-description").textContent = name + " is made with " + dots.length + " raised " + (dots.length === 1 ? "dot." : "dots.") + " The raised dots are " + numbers + ".";
  renderCell($("learn-dots"), new Set(dots), "Letter " + name + ", Braille dots " + numbers);
  if (announceLetter) speak("Letter " + name + ". Braille dots " + numbers + ".");
}

function setPracticeLetter(letter, announceLetter = false) {
  practiceLetter = letter;
  selectedDots.clear();
  $("practice-target").textContent = letter.toUpperCase();
  feedback.textContent = "";
  updateDots();
  if (announceLetter) speak("Make the letter " + letter.toUpperCase() + ". Choose the raised dots.");
}

function setPracticeWord(word, announceWord = false) {
  practiceWord = word;
  wordIndex = 0;
  wordDots.clear();
  $("word-target").textContent = word.toUpperCase();
  $("word-progress").textContent = "0 of " + word.length + " letters";
  wordFeedback.textContent = "";
  updateDots(true);
  if (announceWord) speak("New word: " + [...word.toUpperCase()].join(", ") + ". Enter the Braille for each letter in order.");
}

function toggleDot(dot, wordMode = false) {
  const dots = wordMode ? wordDots : selectedDots;
  const result = wordMode ? wordFeedback : feedback;
  const active = dots.has(dot);
  if (active) dots.delete(dot);
  else dots.add(dot);
  speak("Dot " + dot + ", " + dotPositions[Number(dot) - 1] + ", " + (active ? "off." : "on."));
  result.textContent = (wordMode ? "Current letter dots: " : "Dots selected: ") + (sortedDots(dots) || "none") + ".";
  updateDots(wordMode);
}

function clearDots(wordMode = false) {
  const dots = wordMode ? wordDots : selectedDots;
  const result = wordMode ? wordFeedback : feedback;
  dots.clear();
  updateDots(wordMode);
  announce(result, wordMode ? "Current letter cleared." : "Dots cleared.");
}

function checkPracticeAnswer() {
  const actual = sortedDots(selectedDots);
  const entered = letterForDots[actual];
  if (!actual) return announce(feedback, "Choose one or more dots first.");
  if (!entered) return announce(feedback, "Those dots do not make a letter. " + practiceLetter.toUpperCase() + " uses dots " + [...letters[practiceLetter]].join(", ") + ".");
  if (entered === practiceLetter) return announce(feedback, "You entered " + entered.toUpperCase() + ". That is correct!");
  announce(feedback, "You entered " + entered.toUpperCase() + ". The practice letter is " + practiceLetter.toUpperCase() + ". Try again.");
}

function checkWordLetter() {
  if (wordIndex >= practiceWord.length) return announce(wordFeedback, "Word complete. Choose a new word to keep practicing.");
  const actual = sortedDots(wordDots);
  if (!actual) return announce(wordFeedback, "Choose dots for this letter first.");
  const entered = letterForDots[actual];
  if (!entered) return announce(wordFeedback, "Those dots do not make a letter. Try again.");

  const expected = practiceWord[wordIndex];
  if (entered !== expected) {
    return announce(wordFeedback, "You entered " + entered.toUpperCase() + ". The next letter is " + expected.toUpperCase() + ", made with dots " + [...letters[expected]].join(", ") + ".");
  }

  wordIndex += 1;
  wordDots.clear();
  updateDots(true);
  $("word-progress").textContent = wordIndex + " of " + practiceWord.length + " letters";
  if (wordIndex === practiceWord.length) return announce(wordFeedback, "You spelled " + practiceWord.toUpperCase() + "! Great work.");
  announce(wordFeedback, entered.toUpperCase() + " is correct. Enter the next letter, " + practiceWord[wordIndex].toUpperCase() + ".");
}

["dot-buttons", "word-dot-buttons"].forEach((id) => {
  const container = $(id);
  for (let dot = 1; dot <= 6; dot += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dot-button";
    button.dataset.dot = String(dot);
    button.setAttribute("aria-pressed", "false");
    button.textContent = "Dot " + dot;
    container.append(button);
  }
  container.addEventListener("click", (event) => {
    const button = event.target.closest(".dot-button");
    if (button) toggleDot(button.dataset.dot, id === "word-dot-buttons");
  });
});

$("previous-letter").addEventListener("click", () => {
  learnIndex = (learnIndex - 1 + letterNames.length) % letterNames.length;
  showLearnLetter(true);
});
$("next-letter").addEventListener("click", () => {
  learnIndex = (learnIndex + 1) % letterNames.length;
  showLearnLetter(true);
});
$("check-answer").addEventListener("click", checkPracticeAnswer);
$("repeat-instructions").addEventListener("click", () => speak("Braille keypad practice. Make the letter " + practiceLetter.toUpperCase() + ". Dots 1, 2, 3 are left top to bottom; dots 4, 5, 6 are right top to bottom. Use keys 7, 4, 1 for the left and 8, 5, 2 for the right. Enter checks; Backspace clears."));
$("speech-rate").addEventListener("change", (event) => speechSpeed = Number(event.currentTarget.value));
$("clear-dots").addEventListener("click", () => clearDots());
$("new-question").addEventListener("click", () => setPracticeLetter(letterNames[Math.floor(Math.random() * letterNames.length)], true));
$("submit-word-letter").addEventListener("click", checkWordLetter);
$("clear-word-dots").addEventListener("click", () => clearDots(true));
$("new-word").addEventListener("click", () => {
  const choices = words.filter((word) => word !== practiceWord);
  setPracticeWord(choices[Math.floor(Math.random() * choices.length)], true);
});

const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(selected) {
  tabs.forEach((tab) => {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    $(tab.getAttribute("aria-controls")).hidden = !active;
  });
}
tabs.forEach((tab) => tab.addEventListener("click", () => selectTab(tab)));
document.querySelector('[role="tablist"]').addEventListener("keydown", (event) => {
  const index = tabs.indexOf(document.activeElement);
  const next = event.key === "ArrowRight" ? (index + 1) % tabs.length
    : event.key === "ArrowLeft" ? (index - 1 + tabs.length) % tabs.length
    : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
  if (next < 0) return;
  event.preventDefault();
  tabs[next].focus();
  tabs[next].click();
});

document.addEventListener("keydown", (event) => {
  const wordPanel = $("word-panel");
  const letterPanel = $("practice-panel");
  const inWord = !wordPanel.hidden && wordPanel.contains(document.activeElement);
  const inLetter = !letterPanel.hidden && letterPanel.contains(document.activeElement);
  const dot = keyboardDots[event.key];
  if (dot && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) {
    if (!inWord && !inLetter) return;
    event.preventDefault();
    toggleDot(dot, inWord);
  } else if (event.key === "Enter" && (inWord || inLetter) && document.activeElement.tagName !== "BUTTON") {
    event.preventDefault();
    inWord ? checkWordLetter() : checkPracticeAnswer();
  } else if (event.key === "Backspace" && (inWord || inLetter)) {
    event.preventDefault();
    clearDots(inWord);
  }
});

showLearnLetter();
setPracticeLetter("a");
setPracticeWord(practiceWord);
