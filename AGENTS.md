# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- On image updates, compare the transaction in `startos/actions/connect.ts` with upstream’s `arrInstancesQueries.create`, `ensureAllInstancePriorities` and schema migrations. Check that connecting a new instance leaves the destination’s delay profiles unchanged.
