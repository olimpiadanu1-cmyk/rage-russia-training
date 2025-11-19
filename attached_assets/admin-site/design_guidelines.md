# Quiz Platform Design Guidelines

## Design Approach
**System-Based Approach**: Material Design principles with inspiration from Duolingo and Typeform for quiz-specific patterns. Focus on clarity, readability under pressure, and immediate visual feedback.

## Core Design Principles
1. **Clarity First**: High contrast, large touch targets, zero ambiguity during timed questions
2. **Progressive Disclosure**: One screen, one task - no overwhelming information
3. **Stress Reduction**: Calming visual hierarchy despite countdown pressure
4. **Instant Feedback**: Clear visual states for selected, correct, and incorrect answers

---

## Typography System

**Primary Font**: Inter (Google Fonts)
- Headings: 600 weight, sizes: 3xl (rules), 2xl (questions), xl (results)
- Body: 400 weight, lg for question text, base for answers
- Timer/Score: 700 weight, 2xl-4xl for prominence

**Secondary Font**: JetBrains Mono (for timer/score numbers only)
- Creates technical, precise feeling for countdown

---

## Layout & Spacing

**Spacing System**: Tailwind units 4, 6, 8, 12, 16
- Screen padding: p-8 to p-16
- Component gaps: gap-6 to gap-8
- Button/card padding: p-6

**Container Strategy**:
- All screens: max-w-4xl mx-auto (centered, focused)
- Questions: max-w-3xl (optimal reading width)
- Full viewport height sections for immersive experience

---

## Component Library

### Welcome Screen
- **Layout**: Centered card with rules list
- **Structure**: 
  - Large heading "Правила теста"
  - Icon + text for each rule (clock icon for timer, warning for tab switch, trophy for scoring)
  - Prominent start button at bottom
- **Card**: Elevated with shadow, rounded-2xl corners

### Quiz Interface
- **Timer Component**: 
  - Large circular progress ring (top-right or top-center)
  - Numbers inside circle showing remaining seconds
  - Color transitions: green (15-20s) → yellow (8-14s) → red (0-7s)
  - Below 5 seconds: gentle pulse animation on timer
  - Below 3 seconds: red glow effect, subtle)
  - Point value badge (1 or 2 points, top-right)
  - Question text: centered, generous line-height
  - Answer grid: 2 columns on desktop, 1 on mobile, gap-4

- **Answer Buttons**:
  - Large click targets (min-h-16)
  - Rounded-xl borders
  - Hover: subtle lift with shadow
  - Selected: prominent border with scale transform
  - Clear letter labels (A, B, C, D)

### Results Screen
- **Score Display**:
  - Hero-sized score number (text-6xl)
  - "из 18 возможных" subtitle
  - Congratulatory message based on score

- **Review Section**:
  - Accordion/expandable cards for each question
  - Color-coded: green border for correct, red for incorrect
  - Show: question, user's answer, correct answer (if wrong)
  - Checkmark/X icons for quick scanning

### Progress Indicator
- Horizontal bar at very top of quiz screen
- Fill progress: (current question / 15) × 100%
- Subtle animation on progression

---

## Interaction Patterns

**Navigation Flow**:
1. Welcome → Quiz (fade transition)
2. Question → Question (slide left, instant)
3. Quiz → Results (fade up)

**Button States**:
- Default: solid background, medium shadow
- Hover: lift (translate-y-1), deeper shadow
- Active/Selected: border accent, scale-105
- Disabled: opacity-50, no pointer events

**Timer Urgency**:
- Below 10 seconds: gentle pulse animation on timer
- Below 5 seconds: red glow effect
- Zero: automatic progression to next question

---

## Accessibility
- All buttons min 44px height
- Focus rings on all interactive elements (ring-2)
- High contrast text ratios (4.5:1 minimum)
- Clear error/success states
- Keyboard navigation for all quiz interactions

---

## Animations
**Minimal Usage**:
- Timer countdown: smooth rotation (animation-spin-slow)
- Answer selection: spring-based scale (scale-105)
- Results reveal: stagger fade-in for review items
- No distracting background animations or parallax

---

## Special Components

**Tab Detection Alert**:
- Full-screen modal overlay
- Warning icon + message "Тест завершен"
- No dismiss option (test ended)
- Semi-transparent dark background

**Question Transition**:
- Clean slide or fade between questions
- Brief pause (200ms) to prevent accidental clicks

---

## Images
**No hero images needed** - this is a utility-focused application. The quiz interface itself is the focal point. Use icons from Heroicons for:
- Rules screen (clock, eye-off, trophy icons)
- Results screen (check-circle, x-circle for answers)