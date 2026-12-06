---
name: review
# This is a training fixture, not a skill instruction to the website-building agent.
description: Review a supplied diff for observable bugs.
context: fork
allowed-tools: Read Grep Glob
argument-hint: "[file or diff]"
---

Report file, line, severity, evidence and correction. Exclude cosmetic preferences.
