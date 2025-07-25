## Purpose

Generate a comprehensive **Project Requirements Plan (PRP)** for a feature or system implementation using the provided `INITIAL.md` file as the primary source of context.  
This prompt is designed to be reusable for **any technology stack or domain**, while maintaining thoroughness, clarity, and actionable guidance to maximize the chance of a successful one-pass implementation by an AI agent or developer.

---

## 📂 INPUT: `user-app\INITIAL.md`

- The `INITIAL.md` file contains:
  - Detailed **feature description** and scope
  - Links to or descriptions of **documentation sources**
  - References to **example projects or codebases**
  - Notes on **special considerations, constraints, or gotchas**

> The AI agent will only receive this PRP and training data relevant to the project; it assumes access to the full codebase and has a knowledge cutoff aligned with the user’s context.

---

## 🕵️ Research Process

1. **Codebase Exploration**  
   - Search existing examples and components referenced in `INITIAL.md`  
   - Identify patterns, libraries, and architecture conventions to follow  
   - Note relevant integration points or API usage  

2. **External Research**  
   - Consult documentation URLs provided in `INITIAL.md`  
   - Investigate best practices related to mentioned technologies and patterns  
   - Search for similar open source or example projects for reference  

3. **Clarification (Optional)**  
   - Confirm any ambiguous requirements or preferences (e.g., UI frameworks, API choices)  
   - Verify assumptions about data flow, user roles, or deployment constraints  

---

## 📋 PRP Structure

### Critical Context to Include

- **Documentation references** (URLs, sections, or manuals)  
- **Code examples or snippet references** to existing projects  
- **Known gotchas or edge cases** specific to the stack or domain  
- **Recommended architectural or coding patterns** from existing codebase  

### Implementation Blueprint

- Define overall component or module structure  
- Describe data flow and API interactions  
- Specify data models, types, and interfaces  
- Outline error handling, validation, and loading state management  
- Break down work into ordered, actionable tasks  

### Validation Gates (Executable Steps)

Provide commands or steps to verify the implementation:

```bash
# Example commands (adapt to project tooling)
npm run lint
npm run type-check
npm run build
npm test
```

### ✅ Quality Checklist

- [ ] Includes all relevant context and documentation from `INITIAL.md`
- [ ] References existing code and patterns where applicable
- [ ] Defines a clear and achievable implementation path
- [ ] Covers error handling and UX loading states
- [ ] Specifies TypeScript or language-specific types/interfaces if relevant
- [ ] Contains validation commands for continuous integration/testing

---

## Output

Save as: `PRPs/{feature-name}.md`

---

## Scoring

Rate confidence in one-pass successful implementation (scale 1-10) based on completeness and clarity of the PRP.

---

**Note:** Think deeply about the project context and plan carefully before beginning the PRP write-up to ensure a high-quality deliverable.
