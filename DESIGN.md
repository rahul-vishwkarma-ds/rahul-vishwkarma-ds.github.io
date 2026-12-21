---
name: Rahul Vishwkarma, Data Scientist
description: A stack of engineering computation sheets; every project worked as a problem with a boxed result.
colors:
  paper: "#e3ebd3"
  paper-deep: "#d9e3c6"
  graphite: "#1f241d"
  graphite-2: "#475240"
  ink: "#2c5a3a"
  grid: "rgb(44 90 58 / 0.11)"
  rule: "rgb(44 90 58 / 0.42)"
typography:
  display:
    fontFamily: "Barlow Semi Condensed, Barlow, Arial Narrow, sans-serif"
    fontSize: "clamp(2rem, 1.15rem + 2.4vw, 3.125rem)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.012em"
  display-mail:
    fontFamily: "Barlow Semi Condensed, Barlow, Arial Narrow, sans-serif"
    fontSize: "clamp(1.5rem, 1rem + 2vw, 2.5rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.005em"
  headline:
    fontFamily: "Barlow Semi Condensed, Barlow, Arial Narrow, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: "2.25rem"
    letterSpacing: "0.005em"
  title:
    fontFamily: "Barlow Semi Condensed, Barlow, Arial Narrow, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: "1.5rem"
  answer:
    fontFamily: "Barlow Semi Condensed, Barlow, Arial Narrow, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: "1.5rem"
    fontFeature: "tnum"
  sheet-number:
    fontFamily: "Barlow Semi Condensed, Barlow, Arial Narrow, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: "1.5rem"
  body:
    fontFamily: "Barlow, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: "1.5rem"
    fontFeature: "lnum"
  lede:
    fontFamily: "Barlow, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: "1.5rem"
  note:
    fontFamily: "Barlow, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: "1.5rem"
  label:
    fontFamily: "Barlow Semi Condensed, Barlow, Arial Narrow, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1rem"
    letterSpacing: "0.07em"
  button:
    fontFamily: "Barlow Semi Condensed, Barlow, Arial Narrow, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.02em"
rounded:
  none: "0px"
spacing:
  quarter: "6px"
  third: "8px"
  half: "12px"
  three-quarter: "18px"
  g: "24px"
  g-1-5: "36px"
  gap: "48px"
  g-3: "72px"
  g-4: "96px"
  margin-column: "216px"
  sheet-width: "1152px"
components:
  button-resimulate:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "7px 12px"
  button-resimulate-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  title-block-cell:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
  answer-box:
    textColor: "{colors.graphite}"
    typography: "{typography.answer}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
  link:
    textColor: "{colors.ink}"
  link-hover:
    textColor: "{colors.graphite}"
  field-label:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
  tag:
    textColor: "{colors.ink}"
  working-summary:
    textColor: "{colors.ink}"
    typography: "{typography.sheet-number}"
---

# Design System: Rahul Vishwkarma, Data Scientist

## Overview

**Creative North Star: "The Engineering Computation Pad"**

The site is a stack of engineering computation sheets on pale pad-green paper. The printed grid shows faintly through the sheet. Every project is worked like a problem: a problem statement, a boxed result, then the method steps behind a "Show working" disclosure. The page is ruled, not decorated. Its structure comes from what a real pad has: a title block with labelled fields, a margin column split off by a printed rule, sheet numbers, hairline rules, and a final answer drawn inside a double box.

The density is a working document's: one column of text beside a narrow margin column, few type sizes, results set in tabular figures. Rank comes from weight, grid span and position, not from big jumps in size. Two inks carry everything: graphite for all writing, and a darker pad-green ink for anything printed (rules, title-block frame, field labels, links). There are no shadows, no rounded corners, no gradients and no fills beyond the paper. The only picture besides the portrait is Fig. 1, a live grid of simulated galaxy cutouts. Their black detector background is image content, not a third ink.

The world rejects the default portfolio layout of a hero banner, skill bars and a grid of identical project cards. It must not look AI-generated or like a stock template (a binding brand commitment).

**Key Characteristics:**
- Pad-green paper with a 24px grid printed at 11% ink, seen through the sheet.
- Two inks only: graphite for writing, pad-green ink for printed furniture.
- A margin column (216px) split from the body by a printed vertical rule.
- Barlow as technical lettering: Semi Condensed for labels and headings, regular Barlow for prose.
- Square corners everywhere; depth comes only from rule weight (1px hairline, 1.5px box, 2px frame).
- Two sources of motion only: the pencil-stroke rule under an open "Show working", and the Fig. 1 simulator redraw.

## Colors

Two inks on tinted paper. Every colour is a green-shifted neutral or the single pad-green ink.

### Primary
- **Pad Green Ink** (ink): the printed ink of the pad. Used for title-block frame and cell dividers, the margin rule, 2px section frames, field labels, table headers, link text, run-in "Problem." heads, list markers, tags and the Re-simulate button outline. Also the text selection fill and the form accent colour.

### Neutral
- **Pad Paper** (paper): the sheet itself, used under everything, including title-block cells and the button at rest. Also the browser theme colour.
- **Deep Paper** (paper-deep): a slightly heavier paper, used only for the scrollbar track.
- **Graphite** (graphite): all writing (body, headings, answer values), the portrait border, the answer double box, focus rings and link hover.
- **Soft Graphite** (graphite-2): secondary writing such as margin notes, figure captions, dates, the result column, answer labels, sheet context lines and the footer. It measures 6.7:1 on paper.
- **Printed Grid** (grid): the 24px background grid. It sits behind content and never becomes a border.
- **Printed Rule** (rule): hairline row dividers in tables and lists, and resting link underlines.

### Named Rules
**The Two Inks Rule.** Writing is graphite and printed furniture is pad-green ink. Nothing else carries colour. A new accent, status colour or gradient breaks the pad. The one exception is the black detector background of a figure's simulated image data.

**The Ink Means Printed Rule.** Pad-green ink marks what the pad "prints" (rules, frames, field labels, links). Do not use it to stress a sentence. Stress comes from weight or the condensed face.

## Typography

**Display Font:** Barlow Semi Condensed (with Barlow, Arial Narrow)
**Body Font:** Barlow (with Helvetica Neue, Arial)

**Character:** Barlow comes from road signs and technical lettering. It reads like a draughtsman's hand-lettered capitals made regular. The semi-condensed cut does every job of "lettering" (headings, labels, figures, answers), and regular Barlow carries the prose. Fonts are self-hosted as woff2: Barlow 400, 400 italic, 500 and 600; Semi Condensed 500 and 600.

### Hierarchy
- **Display** (500, clamp 2–3.125rem, 1.08): the one-sentence statement on the cover only. Max 27ch, balanced wrapping.
- **Display Mail** (500, clamp 1.5–2.5rem, 1.2): the email address in the Contact section, with a 2px underline.
- **Headline** (600, 1.5rem): section names in the margin column (Work, Experience) and sheet problem titles. Sheet titles use a tighter 1.875rem line-height and a 34ch max.
- **Title** (600, 1.25rem, 1.5rem): role and degree names in CV entries.
- **Answer** (600, 1.375rem, tabular figures): the value inside a boxed result. It never wraps.
- **Sheet Number** (600, 1rem): "Sheet n of 7" and "Fig. 1".
- **Body** (400, 1.0625rem, line-height of one grid unit): all prose. Measure 64–68ch.
- **Lede** (400, 1.125rem): the single line under the cover statement.
- **Note** (400, 0.9375rem): margin notes, figure captions, CV dates and the sheet refs (refs tighten to a 1.25rem line-height).
- **Label** (Semi Condensed 500, 0.75rem, 0.07em tracking, uppercase, ink): title-block field names, table column headers, and definition-list terms in the sheet refs and toolkit.

### Named Rules
**The Few Sizes Rule.** Rank by weight, grid span and position, not by size jumps. Above body there are only two size steps (1.25–1.5rem, then display). A new heading level reuses one of them.

**The Labelled Field Rule.** Uppercase tracked labels name a data field that sits directly below or beside them (Name, Based, Dates, Tools, a table column). They never sit above a heading or a paragraph as a section tag.

**The Tabular Figures Rule.** Results, dates, seeds, frame counts and stamp parameters use tabular figures, so numbers line up like a column of working.

## Layout

The sheet sits on a 24px grid unit (`g`). Section rhythm uses whole multiples: 2g before the figure, 3g between sheets, 4g before the index and the CV blocks. Spacing inside components uses fractions: a quarter (6px), a third (8px), a half (12px) and three quarters (18px). Body line-height equals one grid unit, so prose lands on the printed grid.

The page is a two-column sheet: a 9g (216px) margin column and the body, separated by a 2g (48px) gap. A 1px printed rule at 55% ink runs down the middle of that gap for the whole page. The sheet is up to 72rem (1152px) wide. When the viewport supports CSS `round()`, the outer edge snaps to a grid line, so the title block's frame aligns with the background grid.

The title block is a ruled grid: margin column + 2fr + 1fr + 1fr on desktop, and margin column + two equal columns below 68rem. Below 47.5rem (760px) it has two columns. Name, subject and contact span the full width. The Sheets cell is hidden. The section links collapse to one full-width line with their label visually hidden.

Below 47.5rem the margin column collapses. The cover becomes a 4g portrait beside the statement, with Fig. 1 and the lede below. On each sheet, the margin metadata (sheet number, dates, tools, code) becomes a strip between two hairline rules, placed between the title and the problem statement. The index table becomes stacked grid rows. Fig. 1 drops from 8 stamps per row to 4 below 68rem.

## Elevation & Depth

The system is completely flat. There are no shadows, blurs or tonal layers. Depth and grouping come only from rule weight, like on a printed pad: a 1px hairline (rule colour) between rows, a 1px ink rule over each sheet, and a 2px ink frame around the title block, at CV section heads, around the index table and above the footer. The answer box is the heaviest mark on a sheet: a 1.5px graphite border plus a 1px graphite outline offset 3px.

### Named Rules
**The Rule Weight Rule.** Hierarchy is drawn, not lifted. Use 1px for rows, 1px ink for a sheet, 2px ink for a frame, and the double box only for a final answer. Never add a box-shadow.

## Shapes

All corners are square (0px). The only curve is the 1px radius on the focus outline. Shapes are rectangles drawn with rules. The title block is a set of cells divided by 1px ink lines (the grid gap shows the ink background). Figures are square cutouts with a 1px graphite outline. The portrait is a 4:5 rectangle with a 1px graphite border and slightly reduced saturation. Icons are drawn as inline SVG strokes with square caps: an outbound arrow for external repository links, and a plus that rotates into a minus for the disclosure.

## Components

### Buttons
Quiet and printed. There is one button style, the Re-simulate control.
- **Shape:** square corners (0px), a 1px pad-green ink border.
- **Default:** pad-green ink text on paper, Semi Condensed 500 lettering, padding of a quarter-grid plus 1px by a half-grid.
- **Hover:** the button fills with ink and the text becomes paper (160ms, ease-out). On press it moves down 1px.
- **Focus:** a 2px graphite outline, offset 3px, used across the whole site.
- Hidden without JavaScript and in print.

### Title Block
The page header is an engineering drawing's title block: a 2px ink frame around paper cells with 1px ink dividers. Each cell holds a Label (field name) above its value. The name value uses Semi Condensed 600 at 1.375rem. The cells cover Name, Subject, Based, Available full-time, Contact, Contents (section links) and Sheets. Cell padding is a third by a half grid unit.

### Navigation
Section links live inside the title block's Contents cell, as ink links in Barlow 500 spaced one grid unit apart. On mobile they become one full-width line, spread evenly at 0.875rem. There is no separate nav bar and no sticky header.

### Links
Ink text with a 1px underline in the rule colour, offset 0.22em. On hover, the text turns graphite and the underline takes the text colour (160ms ease-out). Links to external repositories end with the small outbound-arrow SVG.

### Index Table
The project index, framed by 2px ink rules above and below. A 1px ink rule sits under the Label-style header. Rows are divided by hairlines. The columns are Sheet number, Problem (link plus an optional tag), Result in soft graphite, and Year aligned right, all in tabular figures. Tags (MSc thesis, team, side project) are ink Semi Condensed 500 at 0.8125rem, with no box.

### Worked Sheet (signature)
Each project is one sheet. The margin column holds "Sheet n of 7" and a definition list of refs (Dates, Status, Tools, Code). A 1px ink rule runs over both columns. The body holds the problem title (Headline), an optional context line in soft graphite, a paragraph that opens with an ink run-in "Problem.", the boxed answer, and the "Show working" disclosure.

### Answer Box (signature)
The final answer, double-boxed the way an engineer closes a calculation. The value is in Answer type and never wraps, followed by a soft-graphite label in body text. It is drawn with a 1.5px graphite border and a 1px graphite outline offset 3px, with padding of a third by a half grid unit. It appears once per sheet and nowhere else.

### Show Working (signature)
A native disclosure element. The summary is ink Semi Condensed 500 with a plus/minus drawn from two 1.4px bars. When opened, the vertical bar rotates flat (240ms) and a 1px rule draws itself left to right under the summary (520ms, ease-out), like a pencil stroke. The steps are a numbered list whose markers are ink Semi Condensed 600 in tabular figures. In print the steps are always shown.

### Fig. 1 Stamp Sheet (signature)
A grid of eight 48px canvases scaled up with pixelated rendering. Each is a black detector cutout with a 1px graphite outline. Each canvas shows a simulated Sérsic galaxy, built up over 16 exposures at 52ms each. Under each stamp are its parameters in Semi Condensed 500 at 0.75rem, tabular, soft graphite. The caption in the margin opens with a "Fig. 1" sheet number. The controls row holds Re-simulate plus the seed and frame count in ink at 0.8125rem. With reduced motion, the stack is drawn in one step.

### CV Entries
The role or degree name (Title) sits on one line with the dates aligned right in soft graphite. Below it is the place in ink Barlow 500, then the prose. The toolkit is a two-column definition list: a 13rem Label column and a value column, with rows divided by hairlines.

## Do's and Don'ts

### Do:
- **Do** take every spacing value from the 24px grid unit: whole multiples between sections, quarters, thirds and halves inside components.
- **Do** keep to two inks: graphite (#1f241d) for writing and pad-green ink (#2c5a3a) for rules, frames, labels and links.
- **Do** close each worked problem with exactly one double-boxed answer in tabular figures.
- **Do** put dates, tools, references and sheet numbers in the margin column, not in the body.
- **Do** use uppercase tracked labels only as field names for data that sits directly beside or below them.
- **Do** honour reduced motion: the pencil stroke and the Fig. 1 stack must resolve instantly.

### Don't:
- **Don't** use a hero banner, skill bars or a grid of identical project cards.
- **Don't** add shadows, rounded corners, gradients or tinted panels. Depth is drawn with rule weight only.
- **Don't** add a third colour or use the ink as decorative emphasis.
- **Don't** put a small uppercase label above a heading as a section tag. Labels name fields, they do not introduce sections.
- **Don't** add motion beyond the pencil-stroke reveal, the Fig. 1 redraw and 160ms colour changes on hover.
- **Don't** use emoji or Unicode glyphs as icons. Draw icons as inline SVG strokes in currentColor.
