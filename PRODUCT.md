# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Vite + React + Tailwind for the local frontend and FastAPI for the local Python API, chosen to reuse the existing Python transaction logic without adding server-rendering complexity.

## Users

One person tracking their own Ghana cedi income and expenses.

## Product Purpose

A personal finance tracker for recording transactions and understanding income, expenses, and balance. For this iteration, success means a clear local demo of those workflows.

## Positioning

No unique market differentiator has been confirmed. The current mechanism is a local, single-user tracker backed by a JSON transaction file.

## Operating Context

The app is intended to run locally as a coursework or portfolio demo, not as a hosted multi-user service.

## Capabilities and Constraints

- Existing CLI supports adding and listing transactions, calculating income, expenses, and balance, and creating, listing, validating, and restoring backups.
- Transactions contain a type, description, amount in integer minor units, category, and ISO date. The current UI should format amounts as GH₵.
- The planned web UI includes an overview, transaction creation, transaction search and filters, and backup history and restore.
- JSON persistence is retained for the local single-user iteration. Accounts, multi-user access, and a database migration are out of scope.
- Editing and deleting transactions, budgets, recurring transactions, and detailed reports are not currently implemented.

## Evidence on Hand

- Transaction and backup behavior is implemented in `modules/`.
- The repository includes a JSON transaction file and backup files. Treat these as local application data; do not replace them with demo content.
- No confirmed logo, testimonials, customer evidence, or product-specific accessibility requirements are available.

## Product Principles

- Make the current financial picture easy to understand.
- Keep transaction amounts and categories clear and consistent.
- Preserve the user's local data and make restore actions deliberate.
- Do not imply capabilities the application does not implement.

## Accessibility & Inclusion

Use semantic controls, keyboard-operable interactions, and sufficient text contrast in the web interface.
