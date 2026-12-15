const lettersResponse = await fetch("/api/letters");
if (!lettersResponse.ok) throw new Error("Could not load Braille letters from server: " + lettersResponse.status);
const letters = await lettersResponse.json();
const letterForDots = Object.fromEntries(Object.entries(letters).map(([letter, dots]) => [dots, letter]));
const letterNames = Object.keys(letters);
const words = ["cat", "dog", "sun", "hat", "map", "bed", "pig", "cup"];
const keyboardDots = { "7": "1", "4": "2", "1": "3", "8": "4", "5": "5", "2": "6" };
const dotPositions = ["top left", "middle left", "bottom left", "top right", "middle right", "bottom right"];
const $ = (id) => document.getElementById(id);
const practiceModes = {
  letter: { dots: new Set(), cell: $("practice-dots"), buttons: $("dot-buttons"), feedback: $("feedback"), label: "Your Braille pattern" },
  word: { dots: new Set(), cell: $("word-dots"), buttons: $("word-dot-buttons"), feedback: $("word-feedback"), label: "Dots for the current letter" }
};
let learnIndex = 0, practiceLetter = "a", practiceWord = words[0], wordIndex = 0;
let speechSpeed = Number($("speech-rate").value);

function speak(message) {
  if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") {
    $("voice-status").textContent = "Voice playback is not supported in this browser.";
    return;
  }
  window.speechSynthesis.cancel();
  const voice = new SpeechSynthesisUtterance(message);
  voice.rate = speechSpeed;
  window.speechSynthesis.speak(voice);
}

function announce(target, message) {
  target.textContent = message;
  speak(message);
}

const sortedDots = (dots) => [...dots].sort().join("");
const randomItem = (items) => items[Math.floor(Math.random() * items.length)];

function moveLearnLetter(amount) {
  learnIndex = (learnIndex + amount + letterNames.length) % letterNames.length;
  showLearnLetter(true);
}

function renderCell(container, activeDots, label) {
  container.setAttribute("aria-label", label);
  container.replaceChildren(...Array.from({ length: 6 }, (_, index) => {
    const dot = String(index + 1);
    const node = document.createElement("span");
    node.className = `braille-dot${activeDots.has(dot) ? " active" : ""}`;
    node.textContent = dot;
    return node;
  }));
}

function updateDots(mode = "letter") {
  const state = practiceModes[mode];
  renderCell(state.cell, state.dots, state.label);
  state.buttons.querySelectorAll(".dot-button").forEach((button) =>
    button.setAttribute("aria-pressed", String(state.dots.has(button.dataset.dot))));
}

function showLearnLetter(announceLetter = false) {
  const letter = letterNames[learnIndex];
  const dots = letters[letter];
  const name = letter.toUpperCase();
  const numbers = [...dots].join(", ");
  $("learn-letter").textContent = name;
  $("learn-position").textContent = `LETTER ${learnIndex + 1} OF ${letterNames.length}`;
  $("learn-dots-text").textContent = `Dots ${numbers}`;
  $("learn-description").textContent = `${name} is made with ${dots.length} raised ${dots.length === 1 ? "dot" : "dots"}. The raised dots are ${numbers}.`;
  renderCell($("learn-dots"), new Set(dots), `Letter ${name}, Braille dots ${numbers}`);
  if (announceLetter) speak(`Letter ${name}. Braille dots ${numbers}.`);
}

function setPracticeLetter(letter, announceLetter = false) {
  const { dots, feedback } = practiceModes.letter;
  practiceLetter = letter;
  dots.clear();
  $("practice-target").textContent = letter.toUpperCase();
  updateDots();
  feedback.textContent = "";
  if (announceLetter) speak(`Make the letter ${letter.toUpperCase()}. Choose the raised dots.`);
}

function setPracticeWord(word, announceWord = false) {
  const { dots, feedback } = practiceModes.word;
  practiceWord = word;
  wordIndex = 0;
  dots.clear();
  $("word-target").textContent = word.toUpperCase();
  $("word-progress").textContent = `0 of ${word.length} letters`;
  updateDots("word");
  feedback.textContent = "";
  if (announceWord) speak(`New word: ${[...word.toUpperCase()].join(", ")}. Enter the Braille for each letter in order.`);
}

function toggleDot(dot, mode = "letter") {
  const { dots, feedback } = practiceModes[mode];
  const active = dots.has(dot);
  if (active) dots.delete(dot);
  else dots.add(dot);
  speak(`Dot ${dot}, ${dotPositions[Number(dot) - 1]}, ${active ? "off" : "on"}.`);
  feedback.textContent = `${mode === "word" ? "Current letter dots" : "Dots selected"}: ${sortedDots(dots) || "none"}.`;
  updateDots(mode);
}

function clearDots(mode = "letter") {
  const { dots, feedback } = practiceModes[mode];
  dots.clear();
  updateDots(mode);
  announce(feedback, mode === "word" ? "Current letter cleared." : "Dots cleared.");
}

function checkPracticeAnswer() {
  const actual = sortedDots(practiceModes.letter.dots);
  const feedback = practiceModes.letter.feedback;
  const entered = letterForDots[actual];
  if (!actual) return announce(feedback, "Choose one or more dots first.");
  if (!entered) return announce(feedback, `Those dots do not make a letter. ${practiceLetter.toUpperCase()} uses dots ${[...letters[practiceLetter]].join(", ")}.`);
  if (entered === practiceLetter) return announce(feedback, `You entered ${entered.toUpperCase()}. That is correct!`);
  announce(feedback, `You entered ${entered.toUpperCase()}. The practice letter is ${practiceLetter.toUpperCase()}. Try again.`);
}

function checkWordLetter() {
  const { dots, feedback } = practiceModes.word;
  if (wordIndex >= practiceWord.length) return announce(feedback, "Word complete. Choose a new word to keep practicing.");
  const actual = sortedDots(dots);
  if (!actual) return announce(feedback, "Choose dots for this letter first.");
  const entered = letterForDots[actual];
  if (!entered) return announce(feedback, "Those dots do not make a letter. Try again.");

  const expected = practiceWord[wordIndex];
  if (entered !== expected) return announce(feedback, `You entered ${entered.toUpperCase()}. The next letter is ${expected.toUpperCase()}, made with dots ${[...letters[expected]].join(", ")}.`);

  wordIndex += 1;
  dots.clear();
  updateDots("word");
  $("word-progress").textContent = `${wordIndex} of ${practiceWord.length} letters`;
  if (wordIndex === practiceWord.length) return announce(feedback, `You spelled ${practiceWord.toUpperCase()}! Great work.`);
  announce(feedback, `${entered.toUpperCase()} is correct. Enter the next letter, ${practiceWord[wordIndex].toUpperCase()}.`);
}

function addDotButtons(mode) {
  const container = practiceModes[mode].buttons;
  for (let dot = 1; dot <= 6; dot += 1) {
    const button = document.createElement("button");
    Object.assign(button, { type: "button", className: "dot-button", textContent: `Dot ${dot}` });
    button.dataset.dot = dot;
    button.setAttribute("aria-pressed", "false");
    container.append(button);
  }
  container.addEventListener("click", event => {
    const button = event.target.closest(".dot-button");
    if (button) toggleDot(button.dataset.dot, mode);
  });
}

addDotButtons("letter");
addDotButtons("word");

$("previous-letter").addEventListener("click", () => moveLearnLetter(-1));
$("next-letter").addEventListener("click", () => moveLearnLetter(1));
$("speak-letter").addEventListener("click", () => {
  const letter = letterNames[learnIndex];
  const dots = [...letters[letter]];
  speak(`Letter ${letter.toUpperCase()}. It is made with ${dots.length} raised ${dots.length === 1 ? "dot" : "dots"}: ${dots.join(", ")}.`);
});
$("check-answer").addEventListener("click", checkPracticeAnswer);
$("repeat-instructions").addEventListener("click", () => speak("Braille keypad practice. Make the letter " + practiceLetter.toUpperCase() + ". Dots 1, 2, 3 are left top to bottom; dots 4, 5, 6 are right top to bottom. Use keys 7, 4, 1 for the left and 8, 5, 2 for the right. Enter checks; Backspace clears."));
$("speech-rate").addEventListener("change", (event) => speechSpeed = Number(event.currentTarget.value));
$("clear-dots").addEventListener("click", () => clearDots());
$("new-question").addEventListener("click", () => setPracticeLetter(randomItem(letterNames), true));
$("submit-word-letter").addEventListener("click", checkWordLetter);
$("clear-word-dots").addEventListener("click", () => clearDots("word"));
$("new-word").addEventListener("click", () => setPracticeWord(randomItem(words.filter((word) => word !== practiceWord)), true));
$("hear-word").addEventListener("click", () => {
  const remaining = practiceWord.slice(wordIndex);
  speak(`The word is ${practiceWord}. ${wordIndex} of ${practiceWord.length} letters complete.${remaining ? ` The next letter is ${remaining[0].toUpperCase()}.` : ""}`);
});
$("repeat-word-instructions").addEventListener("click", () => speak("Build the word shown by entering the Braille for each letter in order. Dots 1, 2, 3 are the left column from top to bottom; dots 4, 5, 6 are the right column from top to bottom. Use keys 7, 4, 1 for the left column and 8, 5, 2 for the right. Enter submits a letter; Backspace clears the dots."));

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
  const activePanel = document.activeElement.closest('[role="tabpanel"]');
  if (!activePanel || activePanel.hidden) return;
  const mode = activePanel.id === "word-panel" ? "word"
    : activePanel.id === "practice-panel" ? "letter" : null;
  const dot = keyboardDots[event.key];
  if (dot && mode && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    toggleDot(dot, mode);
  } else if (mode && event.key === "Enter" && document.activeElement.tagName !== "BUTTON") {
    event.preventDefault();
    if (mode === "word") checkWordLetter();
    else checkPracticeAnswer();
  } else if (mode && event.key === "Backspace") {
    event.preventDefault();
    clearDots(mode);
  }
});

showLearnLetter();
setPracticeLetter("a");
setPracticeWord(practiceWord);
if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") {
  $("voice-status").textContent = "Voice playback is not supported in this browser.";
} else {
  $("voice-status").textContent = "Voice playback ready";
}
