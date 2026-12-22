export type ConsentState = { terms: boolean; health: boolean };

export const CONSENT_MISSING = "Necesitamos tu consentimiento para continuar.";

export function hasFullConsent(value: ConsentState): boolean {
  return value.terms && value.health;
}
