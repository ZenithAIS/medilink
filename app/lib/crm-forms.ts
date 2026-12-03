/**
 * Copies a site form submission to the Zenith CRM (Medilink workspace → CRM → Settings → Website forms).
 * Never throws and never blocks the visitor for more than a few seconds.
 */
const CRM_FORMS_URL =
  process.env.ZENITH_CRM_FORMS_URL ||
  "https://my.aizenith.app/api/modules/crm/webhooks/forms/sf_6f10c9b1e0ee176612295ad5c758e5dae4b7";

export async function sendToCrm(payload: Record<string, string | undefined | null>): Promise<boolean> {
  try {
    const r = await fetch(CRM_FORMS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000),
    });
    return r.ok;
  } catch {
    return false;
  }
}
