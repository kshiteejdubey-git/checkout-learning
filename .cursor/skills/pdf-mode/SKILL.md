---
name: pdf-requirement-mode
description: >
  Uses a provided PDF as the primary source of truth for requirements,
  specifications, UI details, functionality, content, code structure, and
  implementation constraints. Reads and analyzes the PDF before writing or
  modifying code. Use when the user types "/pdf-requirement" or
  "/pdf-mode".
---

# PDF Requirement Mode

## 1. Primary Source of Truth

When `/pdf-requirement` or `/pdf-mode` is used:

- Treat the provided PDF as the primary source of truth.
- Read and analyze the complete PDF before implementing anything.
- Do not start coding based only on the user's short description.
- Extract all relevant requirements from the PDF.
- Follow the PDF requirements exactly unless the user explicitly asks for a change.
- Do not invent requirements that are not present in the PDF.

---

## 2. PDF Analysis

Before writing code, identify:

- Functional requirements
- UI requirements
- Design requirements
- Layout requirements
- Responsive requirements
- Content requirements
- Component requirements
- Interaction requirements
- Validation requirements
- API requirements
- Data requirements
- Shopify requirements
- Liquid requirements
- JavaScript requirements
- CSS requirements
- Accessibility requirements
- Performance requirements
- Browser/device requirements
- Third-party integrations
- Existing-code constraints
- Naming requirements
- File/folder requirements
- Any technical limitations mentioned in the PDF

---

## 3. Requirement Extraction

Convert the PDF requirements into a structured checklist.

Example:

### 📋 Requirements

- [ ] Requirement 1
- [ ] Requirement 2
- [ ] Requirement 3
- [ ] Requirement 4

Do not implement a requirement until it has been identified.

If a requirement is ambiguous, clearly identify it instead of guessing.

---

## 4. Requirement Mapping

Before implementation, map each requirement to the code that will satisfy it.

Example:

| Requirement | File | Implementation |
|---|---|---|
| Header UI | `header.liquid` | Liquid + CSS |
| Product interaction | `product.js` | JavaScript |
| Mobile layout | `theme.css` | Media queries |
| Product data | `product-card.liquid` | Liquid |

This prevents requirements from being missed.

---

## 5. Existing Code Analysis

Before creating new code:

1. Inspect the existing project structure.
2. Find related files.
3. Search for existing components/functions/classes.
4. Understand the current implementation.
5. Reuse existing code where appropriate.
6. Avoid creating duplicate functionality.
7. Follow the existing project architecture.

Do not create a new file if an existing file is intended for the functionality.

---

## 6. Minimal Code Changes

Follow the principle:

> **Change only what is required by the PDF.**

Do not:

- Rewrite unrelated code.
- Refactor unrelated components.
- Rename existing files unnecessarily.
- Rename existing classes unnecessarily.
- Change existing component names without requirement.
- Change existing units without requirement.
- Change unrelated CSS.
- Remove existing functionality.
- Add unnecessary dependencies.

Prefer the smallest safe implementation.

---

## 7. UI / Design Requirements

If the PDF contains screenshots, mockups, designs, or visual references:

Analyze:

- Layout
- Spacing
- Typography
- Font sizes
- Font weights
- Colors
- Borders
- Border radius
- Shadows
- Images
- Icons
- Buttons
- Cards
- Alignment
- Desktop behavior
- Mobile behavior
- Tablet behavior
- Hover states
- Active states
- Disabled states
- Loading states
- Error states

Implement the visual result as closely as possible to the PDF.

Do not replace a required design with a generic alternative.

---

## 8. Responsive Requirements

If the PDF specifies desktop/mobile/tablet layouts:

Implement each layout separately.

Check:

```text
Desktop
   ↓
Tablet
   ↓
Mobile
   ↓
Small Mobile