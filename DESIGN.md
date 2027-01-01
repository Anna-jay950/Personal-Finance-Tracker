---
name: Personal Finance Tracker
description: A local Ghana cedi ledger for personal income and expenses.
colors:
  spruce: "#183c32"
  paper: "#f1e8d8"
  paper-light: "#faf6ed"
  paper-deep: "#e7ddca"
  ink: "#26342d"
  ink-muted: "#52635a"
  rule: "#c9bda7"
  income: "#315b3c"
  expense: "#994832"
  clay: "#bc603f"
typography:
  body:
    fontFamily: '"Segoe UI", "Helvetica Neue", Arial, sans-serif'
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: '"Segoe UI", "Helvetica Neue", Arial, sans-serif'
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  label:
    fontFamily: '"Segoe UI", "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.72rem"
    fontWeight: 700
    letterSpacing: "0.075em"
rounded:
  sm: "7px"
  md: "8px"
  lg: "12px"
spacing:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.spruce}"
    textColor: "#faf6ed"
    rounded: "{rounded.md}"
    padding: "0 15px"
    height: "42px"
  button-secondary:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.spruce}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "42px"
  field:
    backgroundColor: "#fffdf7"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "44px"
---

# Design System: Personal Finance Tracker

## Overview

**Creative North Star: "The Cashbook Folio"**

The interface treats the user's finances as an open, readable ledger: warm paper, spruce ink, careful rules, and restrained color for income, expenses, and actions. Familiar product controls keep the task straightforward; the cashbook character comes from the ruled register and material palette, not from making the UI behave like a novelty.

The system is designed for a local, single-person Ghana cedi tracker. Important balances and transaction details stay prominent, with backups available as a deliberate data-management task.

**Key Characteristics:**
- Warm paper surfaces with dark spruce text and clear dividing rules.
- Ledger rows and tabular figures carry financial information.
- Income, expense, and primary actions have distinct, consistent color roles.
- Familiar controls, semantic landmarks, and keyboard focus remain intact.

## Colors

The palette pairs warm paper neutrals with spruce navigation and action color; income and expense have separate text colors.

### Primary
- **Deep Spruce** (`{colors.spruce}`): Main headings, primary actions, and the ledger's structural rules.
- **Clay** (`{colors.clay}`): Visible keyboard-focus outline.

### Secondary
- **Ledger Green** (`{colors.income}`): Income totals and income-entry indicators.
- **Muted Brick** (`{colors.expense}`): Expense totals and destructive restore action.

### Neutral
- **Ledger Paper** (`{colors.paper}`): Main page background.
- **Light Paper** (`{colors.paper-light}`): Selected navigation and content surfaces.
- **Deep Paper** (`{colors.paper-deep}`): Sidebar and compact navigation background.
- **Ink** (`{colors.ink}`): Main text and transaction details.
- **Muted Ink** (`{colors.ink-muted}`): Supporting labels and secondary information.
- **Rule** (`{colors.rule}`): Ledger dividers and neutral borders.

### Named Rules
**The Ledger First Rule.** Give the transaction register and current totals priority over decorative summaries.

**The Semantic Color Rule.** Green denotes income; brick denotes expense or a destructive action. Do not rely on color alone to communicate transaction type.

## Typography

**Body Font:** Segoe UI, Helvetica Neue, Arial, sans-serif
**Label Font:** Segoe UI, Helvetica Neue, Arial, sans-serif

**Character:** A single familiar sans-serif family keeps navigation, forms, and records consistent. Financial values use tabular numerals where available for easy comparison.

### Hierarchy
- **Title** (600, 2rem, 1.2 line-height): Main page title; the mobile treatment reduces to the same fixed scale as implemented.
- **Section title** (700, 1.15rem): Ledger and backup section headings.
- **Body** (400, 15px, 1.5 line-height): Application copy and control labels.
- **Table data** (400–650, 0.86rem): Compact transaction fields; numeric values align to the right.
- **Table label** (700, 0.72rem, 0.075em, uppercase): Column headings only.

### Named Rules
**The Tabular Amount Rule.** Keep amounts right-aligned and use tabular numerals when a row of values is compared.

## Layout

At desktop widths the application uses a fixed-width navigation rail beside a flexible content region. The main content is capped at 960px. Below the desktop breakpoint the rail becomes a compact, horizontally scrollable navigation strip. Totals form a ruled vertical register above recent transactions; data-management controls live on their own view.

Transaction filters use a dense multi-column row on wide screens and a two-column arrangement at narrower widths. From 1024px to 1180px, where the rail leaves less room, search takes its own row above the other filters. Tables preserve readable column widths and scroll horizontally when the viewport cannot show all fields; the exception is Recent entries, which below 768px becomes a stacked list under date headings. Spacing is compact around controls and more generous between major sections.

## Elevation & Depth

The default UI is flat and communicates grouping through warm tonal surfaces and 1px rules. A soft shadow is reserved for native task dialogs, where elevation communicates focus above the ledger; it is not used as decoration on the main page.

### Named Rules
**The Ruled Surface Rule.** Use tone and fine dividers to distinguish ledger areas; avoid stacking nested cards around table content.

## Shapes

Controls use restrained 7–8px corners; the dialog uses a 12px radius. The ledger, table, and summary register remain square-edged and aligned to their rules. Selected and status labels use simple text and underlines rather than pill-shaped badges.

## Components

### Buttons
- **Shape:** Gently rounded controls (8px primary; 7px secondary).
- **Primary:** Spruce background, light-paper text, 42px height, and 15px horizontal padding.
- **Hover / Focus:** Darken on hover; use a visible clay 3px focus outline with 2px offset.
- **Secondary / Quiet:** Light-paper outlined actions or transparent text actions; preserve the same label and icon alignment.
- **Destructive:** Muted brick with light text; reserve for confirming restoration.

### Chips
- **Style:** Transaction type is a compact icon and text label in semantic green or brick, not a color-only marker.
- **State:** Backup kinds are plain underlined text with safety backups called out in brick.

### Cards / Containers
- **Corner Style:** The ledger register and table are square; the transaction dialog is rounded.
- **Background:** Paper tones differentiate the sidebar and content surface.
- **Shadow Strategy:** Only dialogs receive a soft shadow.
- **Border:** Tables and registers use fine horizontal rules.
- **Internal Padding:** 12–16px for rows and controls.

### Inputs / Fields
- **Style:** Light-paper input surface with a fine neutral border and 7px corners.
- **Focus:** Clay outline for standard controls; focus within filter fields darkens the lower rule.
- **Error / Disabled:** Errors use a pale red surface with dark red text; disabled actions reduce opacity.

### Navigation
- **Style:** Named navigation landmarks on desktop and mobile. Desktop uses a vertical sidebar; mobile uses a horizontally scrollable strip.
- **States:** Selected navigation uses a light-paper background and spruce text; hover uses a subtle tonal change.

### Ledger Register
- **Style:** A three-line totals register uses a strong outer rule and fine row dividers; available balance is given slightly greater type weight.
- **Behavior:** The recent-entry table and full transaction list share the same column labels, semantic type treatment, and amount alignment. Below 768px, recent entries drop the column labels and stack each entry, keeping the type label and right-aligned amount.

## Do's and Don'ts

### Do:
- **Do** keep amounts formatted as GH₵ with two decimal places.
- **Do** retain labels alongside semantic income and expense colors.
- **Do** keep primary actions spruce and keyboard focus visibly outlined in clay.
- **Do** preserve ruled separators and a flat surface hierarchy in ledger content.

### Don't:
- **Don't** use color alone to distinguish income from expenses.
- **Don't** wrap every metric and table in nested rounded cards.
- **Don't** use the expense/destructive color for decorative emphasis.
- **Don't** treat a mobile table's horizontal scrolling as the only possible responsive pattern for future views.
