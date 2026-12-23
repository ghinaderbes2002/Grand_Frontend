/**
 * The App Router runs on React's canary channel, which exports
 * `<ViewTransition>`; the stable `@types/react` does not declare it. This pulls
 * in the canary typings so the import type-checks. No runtime effect.
 */
/// <reference types="react/canary" />
