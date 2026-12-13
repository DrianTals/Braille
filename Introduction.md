# Introduction

Braille literacy remains inaccessible to many beginners because learning the six-dot patterns requires clear visual or tactile examples, immediate feedback, and practical practice. Traditional printed materials and in-person instruction are not always available, affordable, or convenient, while a learner may need to repeat exercises many times to recognize and construct letters confidently. This project addresses that problem by providing an interactive, browser-based Braille learning environment that presents the Grade 1 alphabet and guided practice exercises.

Several existing approaches support Braille learning. Printed Braille charts and embossers teach dot patterns through physical reference materials, while classroom instruction allows learners to receive direct guidance from qualified teachers. Digital resources include web and mobile Braille tutorials, text-to-speech applications, accessible keyboards, refreshable Braille displays, and assistive tools that translate text into or from Braille. The current project also includes a small Python keypad prototype, showing that entered dot-number combinations can be converted into letters.

Existing applications and materials may separate learning, practice, and word building into different resources, making progression difficult to follow. They may also depend on specialized tactile hardware, network access, or a formal instructor, and often provide limited immediate correction or customizable spoken guidance. The existing browser prototype needs a more cohesive user experience, stronger accessibility validation, persistent progress, wider Braille support, and a robust way to adapt feedback to the learner's needs.

The proposed solution is an integrated, responsive web application with three connected modules: letter learning, letter practice, and simple word building. It visualizes the six Braille dots, enables users to select or toggle dots with buttons or a keypad, checks answers immediately, and uses text-to-speech for instructions and feedback. Keyboard navigation, adjustable speech speed, visible status messages, and tabbed panels make the system usable by beginners, self-directed learners, teachers, and users who rely on assistive interaction.

## Architectural Diagram

```mermaid
flowchart TD
    U[User] --> UI[Browser User Interface]
    UI --> LN[Letter Learning Module]
    UI --> LP[Letter Practice Module]
    UI --> WB[Word Building Module]

    LN --> VM[Visualization and Navigation]
    LP --> KP[Dot Selection and Keypad Input]
    WB --> WS[Word and Letter-State Logic]

    VM --> DM[Braille Dot Map]
    KP --> DM
    WS --> DM

    DM --> CV[Letter Validation]
    CV --> FB[Feedback Controller]
    FB --> VIS[Visual Feedback]
    FB --> TTS[Browser Speech Synthesis]
    VIS --> UI
    TTS --> U

    PY[Python Keypad Prototype] --> DM
```

### Architectural Explanation

The browser user interface is the main entry point and is divided into three tabbed modules. The Letter Learning Module displays a selected letter alongside its raised-dot pattern and supports navigation through the alphabet. The Letter Practice Module accepts dot selections through its six dot buttons or the mapped numeric keypad, and the Word Building Module processes one letter at a time until the selected word is complete.

The shared Braille dot map is the central data source. It stores each letter and the dot numbers that form it, and converts a selected pattern back into the corresponding letter. The validation logic compares that result with the current expected letter or word character. The feedback controller then presents the result visually and, when available, through the browser's speech synthesis service.

The application state is handled in the browser with JavaScript. It tracks the current learning position, practice letter, selected dots, word, word progress, speech speed, and active tab. The optional Python prototype reproduces the core dot-to-letter mapping for a terminal keypad interface; it is not required for the browser application.
