# Insert at Cursor – Demo (React + Ant Design)

This repository is a **UI/UX behavior demo** for  
**“Insert at Cursor”** in a plain text editor (textarea).

The goal is to help developers **understand the concept and expected behavior**
before implementing it in the actual CMS.

---

## 🎯 What this demo shows

- Insert text **at the current cursor position**
- Replace selected text if a selection exists
- Fallback to **append at the end** if the textarea is not focused
- Keep focus after insert
- Support native **Undo / Redo (Ctrl+Z / Ctrl+Y)**
- Work with **multiple textareas** (e.g. Title / Content)

This demo intentionally uses **plain textarea** (not rich text editor).

---

## 🧠 UX Concept (Important)

This is **NOT**:
- applying a template
- auto-saving
- versioning
- syncing

This **IS**:
- inserting a text block **where the user is currently writing**
- assisting manual editing, not replacing it

---

## 🛠 Tech Stack

- React
- Vite
- Ant Design (UI only)
- Native DOM API (`selectionStart`, `selectionEnd`)

No backend, no persistence.

---

## ▶️ How to run locally

### 1. Install dependencies

```bash
npm install

2. Start dev server
npm run dev
