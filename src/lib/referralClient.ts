// ============================================================
// Atribución de referido desde el cliente.
//
// Tras el alta (o al entrar al panel), si hay un código pendiente
// guardado por ReferralCapture, se envía UNA vez al servidor, que
// decide y persiste. Pase lo que pase, se limpia el pendiente para
// no reintentar en bucle.
// ============================================================

import { getAccessToken } from "@/lib/auth";
import { PENDING_REF_KEY } from "@/components/ReferralCapture";

/** Envía el código de referido pendiente (si lo hay) al servidor. */
export async function attributePendingReferral(): Promise<void> {
  if (typeof window === "undefined") return;
  const code = localStorage.getItem(PENDING_REF_KEY);
  if (!code) return;

  try {
    const token = await getAccessToken();
    if (!token) return; // sin sesión aún; se reintentará al entrar al panel
    await fetch("/api/referral/attribute", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    });
  } catch (error) {
    console.error("[referral] No se pudo atribuir el referido:", error);
  } finally {
    // Éxito, rechazo o error: el intento se consume igualmente.
    localStorage.removeItem(PENDING_REF_KEY);
  }
}
