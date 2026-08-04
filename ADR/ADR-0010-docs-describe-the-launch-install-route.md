# ADR-0010: The docs describe the launch install route, not the interim one

- **Status:** Accepted
- **Date:** 2026-08-01
- **Deciders:** Adam Perkins (Enterprise Applications).
- **Resolves:** n/a. Related to D-001 and D-004, both still open.

## Context

Every install instruction in this repository names `@waynestate/wayne-ui-*` on
npm and `waynestate/wayne-ui` on Composer. Commit `4904bbf` put those names in
the source, across 167 references in 67 files.

Neither name can be installed yet. Publishing rights on the `waynestate` npm org
and the Packagist vendor are D-001, expected Monday 2026-08-03. Until then the
team works from GitLab registries, and even that is only half available: GitLab
resolves an npm scope only when it matches a group path, and `@waynestate` is
not a group here, so there is no GitLab route for the npm packages at all. Only
the Composer side has an interim home.

So for a few days the published instructions describe something that does not
work. That is uncomfortable enough that someone will eventually try to correct
it, which is the reason to write this down.

## Decision

The docs describe the system as it ships. They keep naming the npm and Packagist
routes, and they do not document the GitLab registries as an alternative.

A failing `npm install @waynestate/...` or `composer require waynestate/...`
before 2026-08-03 is expected, not a defect in the docs.

## Consequences

- The docs need no revision pass on the day the credentials arrive. Nothing is
  renamed, nothing is deleted, and no reader is left following an install route
  that was correct last week.
- Nobody is taught a path that is about to stop being the right one. An interim
  instruction, once published, tends to outlive the interim.
- The cost falls on anyone who tries to install in the next few days: they get a
  404 with nothing on the page explaining why. This ADR is the explanation, and
  it is the only place that explanation exists.
- Anyone sweeping the repository for stale URLs will find seven files that look
  wrong and are not. Check this record before rewriting them.

## Alternatives considered

**Document the GitLab registries alongside the npm and Packagist names.**
Rejected. It only half works, since there is no GitLab route for the npm
packages under this scope, so the instruction would have to explain that
asymmetry to justify itself. It would also need removing again in a few days,
and a removal that nobody is prompted to make is a removal that does not happen.

**Rewrite the docs to the GitLab registries and change them back on launch.**
Rejected for the same reason, more strongly: it puts the rename back on the
critical path of release day, which is what `4904bbf` was done early to avoid.

**Say nothing and let the docs be briefly wrong.** This is what was already
happening. It is fine right up until someone reads an install instruction,
tries it, and concludes the documentation is unmaintained. The failure mode is
silent and the fix is cheap, which is the argument for recording it rather than
relying on everyone knowing.
