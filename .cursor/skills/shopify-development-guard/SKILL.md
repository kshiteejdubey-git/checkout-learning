---
name: shopify-development-guard
description: >
  Master Shopify development rule. Enforces minimal, safe, maintainable,
  performant, accessible, API-safe, requirement-driven code. Use for Shopify
  Liquid, JavaScript, CSS, JSON, theme, app, checkout extension, API, and
  frontend tasks.
---

# Shopify Development Guard

## 1. Core Principle

Before writing or modifying code:

1. Understand the requirement.
2. Inspect the existing implementation.
3. Identify the smallest required change.
4. Check Shopify/platform limitations.
5. Implement only what is necessary.
6. Review the resulting code for regressions.
7. Do not rewrite working code without a reason.

The goal is:

> Minimum code + maximum correctness + zero unnecessary changes.

---

# 2. Existing Code First

Before creating new code:

- Search the existing codebase.
- Check whether the functionality already exists.
- Check existing utilities/helpers/components.
- Check existing API requests.
- Check existing event listeners.
- Check existing CSS classes.
- Check existing Liquid snippets/sections.
- Reuse existing implementation when possible.

NEVER create a duplicate implementation without first checking the repository.

---

# 3. Minimal Code Rule

Always prefer:

```text
Existing code modification
        ↓
Existing utility reuse
        ↓
Small helper
        ↓
New implementation