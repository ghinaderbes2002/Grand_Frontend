import type { Dictionary } from "@/lib/i18n/dictionaries";

/** Keys under the shared `errors` namespace in the dictionaries. */
export type ErrorKey = keyof Dictionary["errors"];

/**
 * What every Server Action returns to `useActionState`.
 *
 * Errors travel as dictionary keys rather than sentences so the action stays
 * locale-agnostic. `details` carries raw backend messages for the cases we have
 * no key for — better to show the API's own wording than to swallow it.
 */
export type FormState = {
  status: "idle" | "error" | "success";
  errorKey?: ErrorKey;
  details?: string[];
  /** Field name -> dictionary keys under `errors`. */
  fieldErrors?: Partial<Record<string, string[]>>;
  /**
   * What the visitor typed, sent back so a failed submit does not wipe the
   * form (React resets uncontrolled fields after an action). Never secrets.
   */
  values?: Record<string, string>;
};

export const idleFormState: FormState = { status: "idle" };

export function errorState(errorKey: ErrorKey | undefined, details?: string[]): FormState {
  return { status: "error", errorKey, details };
}

/** The named fields as text, for `FormState.values`. Pass no secret fields. */
export function keptValues(formData: FormData, names: string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const name of names) {
    const value = formData.get(name);
    if (typeof value === "string") values[name] = value;
  }
  return values;
}

export function fieldErrorState(fieldErrors: Partial<Record<string, string[]>>): FormState {
  return { status: "error", fieldErrors };
}
