---
name: debug-mode
description: >
  Enforces detailed debugging for Shopify Liquid, JavaScript, HTML, CSS, API,
  AJAX, and theme functionality. Provides structured execution logging,
  Liquid variable inspection, browser console logs, DOM debugging, event
  tracing, API response logging, and root-cause analysis. Use when the user
  types "/debug-mode" or "/debug".
---

# Debug Mode Guidelines

## 1. Debugging Objective

The primary goal of debug mode is to:

- Identify the root cause of the issue.
- Trace the complete execution flow.
- Identify where expected behavior differs from actual behavior.
- Log important values without flooding the console.
- Clearly separate Liquid debugging from JavaScript debugging.
- Verify the fix after implementation.

Do not add random logs.

Every debug statement should answer one of these questions:

- Did this code execute?
- What value did it receive?
- What condition was evaluated?
- Which branch executed?
- What data was returned?
- What changed after the operation?
- Where did the expected behavior stop?

---

# 2. Debugging Flow

Follow this debugging flow:

```text
┌─────────────────────┐
│      START DEBUG    │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Reproduce the Issue  │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Identify File/Code   │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Check Input / Data   │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Trace Execution Flow │
└──────────┬──────────┘
           ↓
      ┌────┴─────┐
      │           │
     PASS        FAIL
      ↓           ↓
┌──────────┐  ┌──────────────┐
│ Continue │  │ Find Root    │
│ Execution│  │ Cause        │
└────┬─────┘  └──────┬───────┘
     │               ↓
     │        ┌──────────────┐
     │        │ Apply Fix    │
     │        └──────┬───────┘
     │               ↓
     └─────────→ Test Again
                     ↓
              ┌─────────────┐
              │ Verify Fix  │
              └──────┬──────┘
                     ↓
              ┌─────────────┐
              │  END DEBUG  │
              └─────────────┘