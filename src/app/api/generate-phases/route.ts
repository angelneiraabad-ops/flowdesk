// ============================================================
// POST /api/generate-phases
// Recibe el perfil del cuestionario y devuelve el plan de fases.
// La lógica vive en el motor (src/lib/ai/engine.ts); esta ruta
// solo valida la entrada y da forma a la respuesta HTTP.
// ============================================================

import { NextResponse } from "next/server";
import type { UserProfile } from "@/types";
import { generateWorkPhases } from "@/lib/ai/engine";

export async function POST(request: Request) {
  let profile: UserProfile;

  try {
    profile = (await request.json()) as UserProfile;
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es JSON válido." },
      { status: 400 },
    );
  }

  // Validación mínima: lo justo para que el motor no reciba basura.
  if (!profile?.profession || !profile?.billingModel) {
    return NextResponse.json(
      { error: "Faltan datos del perfil (profesión y forma de cobro)." },
      { status: 400 },
    );
  }

  const plan = await generateWorkPhases(profile);
  return NextResponse.json(plan);
}
