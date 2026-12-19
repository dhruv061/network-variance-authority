---
name: product-builder
description: "Turn an idea into a small, polished web app, personal utility, or internal tool. Use for scoping an MVP, building an end-to-end product, or finishing a workflow across UI, server, and data. Not for isolated bug fixes, styling tweaks, or infrastructure tasks."
---

# Product Builder

Start with the task someone needs to finish, not a feature list. Honor the requested deliverable: stop at a plan or prototype when asked for one; for a build, implement and verify a working path.

## Scope the first release

- Inspect the existing project, instructions, stack, design conventions, and test commands. Preserve them unless the user asks for a change.
- Identify who uses it, what starts the workflow, and what observable result means success. Turn that into a short acceptance scenario with realistic data, one likely failure, and a recovery action. Set aside extras that do not help complete the task.
- For open-ended discovery, draw on `brainstorming` to compare genuinely different workflows. For a clear request, proceed with reversible assumptions. Ask only about decisions that materially change the result, such as whether records are private to one device or shared across a team.

## Choose the smallest design that works

Read only the relevant sibling skills' `SKILL.md` files, relative to this skill's parent directory. Use the names below as directory names. Treat their guidance as scoped to the current task, not permission to add dependencies, commit, provision resources, or publish anything. If a helper is unavailable, use the project's equivalent and flag any unverified result.

| Decision | Guidance |
| --- | --- |
| What should the user see first? | Use `frontend-design` for a new visual direction. Put the main action and useful content on the first screen, not a promotional hero. Use `impeccable` to refine hierarchy, type, spacing, contrast, and copy without discarding an existing identity. |
| What should run where? | Use `architecture-patterns` for real boundary decisions. Default to one deployable application. For a new web app without a chosen stack, consider Next.js, TypeScript, Tailwind and accessible components. Keep local-only utilities local when that meets the privacy, durability, and backup needs. |
| How should interactions work? | Use `frontend-developer` for React UI and `vercel-react-best-practices` for loading and rendering. Use `vercel-composition-patterns` when repeated variants make a component hard to use, not to introduce speculative abstractions. |
| Do we need an API? | Use `api-design-principles` for a client-facing contract. Prefer a direct server function inside one app when no other client needs a separate API. Validate inputs and check permissions at the trusted boundary. |
| How should data persist? | For PostgreSQL, use `postgresql-table-design` for keys, ownership, constraints and migrations, then `supabase-postgres-best-practices` for actual query patterns and indexes. Use `supabase` only for Supabase projects. Keep privileged credentials server-side and scope shared data to its intended users. |

## Build and verify the flow

1. Implement the smallest complete path from input through persistence, if needed, to visible confirmation. For example, a request tracker should let someone file a request, find it after reload, and update its status before adding charts or filters.
2. Design the first-use, pending, success, and failure states that apply. Keep entered data after a failed save, prevent duplicate submissions, and make recovery obvious. Match the user's language and avoid invented metrics or dead controls.
3. Run the relevant project checks. Use `playwright-cli` or an available browser tool to exercise the acceptance scenario on a narrow and wide viewport with disposable data. Verify the saved result after reload when persistence is expected. Use `web-design-guidelines` to review labels, keyboard navigation, focus, contrast, and overflow. Fix issues and recheck affected paths.
4. Report what works, how to run it, what was actually verified, and any remaining setup. Deploy only when requested, using the existing target's deployment skill. Keep remote data changes and production releases separate from local validation.
