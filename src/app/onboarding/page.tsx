"use client";

// ============================================================
// Onboarding: el cuestionario inicial (sección 4 del contexto).
// Cuatro pasos: profesión → cobro → documentos → situación.
// Al terminar guarda el perfil (placeholder: sessionStorage) y
// lleva al workspace, donde el motor diseña las fases.
// ============================================================

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type {
  BillingFrequency,
  BillingModel,
  TeamSituation,
  UserProfile,
} from "@/types";
import { saveProfile } from "@/lib/storage";
import { getCurrentUser, isAuthEnabled } from "@/lib/auth";
import { CheckGroup, OptionGroup } from "@/components/onboarding/fields";

const TOTAL_STEPS = 4;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Con cuentas activadas, el cuestionario exige sesión iniciada.
  useEffect(() => {
    if (!isAuthEnabled()) return;
    void getCurrentUser().then((user) => {
      if (!user) router.replace("/login");
    });
  }, [router]);

  // Respuestas del cuestionario
  const [profession, setProfession] = useState<string | null>(null);
  const [otherProfession, setOtherProfession] = useState("");
  const [billingModel, setBillingModel] = useState<BillingModel | null>(null);
  const [billingFrequency, setBillingFrequency] =
    useState<BillingFrequency | null>(null);
  const [documents, setDocuments] = useState<string[]>([]);
  const [recipients, setRecipients] = useState<string[]>([]);
  const [teamSituation, setTeamSituation] = useState<TeamSituation | null>(null);
  const [teamSize, setTeamSize] = useState(2);
  const [monthlyVolume, setMonthlyVolume] = useState<
    UserProfile["monthlyVolume"] | null
  >(null);

  const toggle = (list: string[], set: (v: string[]) => void) => (value: string) =>
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  // ¿Se puede avanzar desde el paso actual?
  const stepReady = [
    profession !== null && (profession !== "otro" || otherProfession.trim() !== ""),
    billingModel !== null && billingFrequency !== null,
    documents.length > 0,
    teamSituation !== null && monthlyVolume !== null,
  ][step];

  async function finish() {
    const profile: UserProfile = {
      profession: profession === "otro" ? otherProfession.trim() : profession!,
      billingModel: billingModel!,
      billingFrequency: billingFrequency!,
      documents,
      recipients,
      teamSituation: teamSituation!,
      teamSize: teamSituation === "equipo" ? teamSize : null,
      monthlyVolume: monthlyVolume!,
    };
    setSaveError(null);
    setSaving(true);
    try {
      await saveProfile(profile);
      router.push("/workspace");
    } catch (error) {
      console.error("[onboarding] Error guardando el perfil:", error);
      setSaveError(
        "No se pudo guardar tu perfil. Comprueba tu conexión y vuelve a intentarlo.",
      );
      setSaving(false);
    }
  }

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-2xl px-6 py-12">
        <Link href="/" className="font-display text-lg font-bold text-brand-deep">
          FlowDesk<span className="text-accent">.</span>
        </Link>

        {/* Progreso */}
        <div className="mt-8">
          <p className="text-sm font-semibold text-muted">
            Paso {step + 1} de {TOTAL_STEPS}
          </p>
          <div className="mt-2 h-2 rounded-full bg-line">
            <div
              className="h-2 rounded-full bg-brand transition-all"
              style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>

        <div className="mt-8 rounded-3xl border border-line bg-surface p-8">
          {step === 0 && (
            <StepShell
              title="¿A qué te dedicas?"
              subtitle="Tu oficio decide qué sabe FlowDesk de tu sector."
            >
              <OptionGroup<string>
                options={[
                  // Fisioterapia es el único módulo de profundidad por
                  // ahora; cualquier otra profesión usa el núcleo
                  // universal (sección 8 del contexto).
                  { value: "fisioterapia", label: "Fisioterapia", hint: "Módulo de profundidad (datos de ejemplo)" },
                  { value: "odontologia", label: "Odontología" },
                  { value: "electricidad", label: "Electricidad / instalaciones" },
                  { value: "fotografia", label: "Fotografía" },
                  { value: "otro", label: "Otra profesión", hint: "Escríbela: vale cualquier oficio" },
                ]}
                value={profession}
                onChange={setProfession}
              />
              {profession === "otro" && (
                <input
                  type="text"
                  value={otherProfession}
                  onChange={(e) => setOtherProfession(e.target.value)}
                  placeholder="Escribe tu profesión"
                  className="mt-4 w-full rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
                />
              )}
              {profession !== null && profession !== "fisioterapia" && (
                <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-deep">
                  Tu profesión funcionará con el núcleo universal de FlowDesk
                  (facturas, cobros, resúmenes). El módulo de profundidad de tu
                  gremio llegará más adelante.
                </p>
              )}
            </StepShell>
          )}

          {step === 1 && (
            <StepShell
              title="¿Cómo cobras tu trabajo?"
              subtitle="Así sabremos cuándo y cómo preparar tus facturas."
            >
              <OptionGroup
                options={[
                  { value: "por-sesion", label: "Por sesión o visita", hint: "Sesiones sueltas o bonos" },
                  { value: "por-proyecto", label: "Por proyecto o tratamiento", hint: "Presupuesto cerrado" },
                  { value: "cuota-mensual", label: "Cuota mensual", hint: "Suscripción o iguala" },
                  { value: "mixto", label: "Una mezcla", hint: "Según el cliente" },
                ]}
                value={billingModel}
                onChange={setBillingModel}
              />
              <h3 className="mb-3 mt-8 font-semibold text-ink">
                ¿Con qué frecuencia facturas?
              </h3>
              <OptionGroup
                options={[
                  { value: "al-momento", label: "En el momento", hint: "Al terminar cada trabajo" },
                  { value: "semanal", label: "Cada semana" },
                  { value: "mensual", label: "A fin de mes", hint: "Todo agrupado" },
                ]}
                value={billingFrequency}
                onChange={setBillingFrequency}
              />
            </StepShell>
          )}

          {step === 2 && (
            <StepShell
              title="¿Qué papeles manejas?"
              subtitle="Marca todo lo que te toque preparar, aunque lo odies."
            >
              <CheckGroup
                options={[
                  { value: "facturas", label: "Facturas" },
                  { value: "presupuestos", label: "Presupuestos" },
                  { value: "partes", label: "Partes o informes", hint: "Para mutuas o aseguradoras" },
                  { value: "recibos", label: "Recibos y justificantes" },
                ]}
                values={documents}
                onToggle={toggle(documents, setDocuments)}
              />
              <h3 className="mb-3 mt-8 font-semibold text-ink">
                ¿Ante quién los presentas?
              </h3>
              <CheckGroup
                options={[
                  { value: "clientes", label: "Clientes o pacientes" },
                  { value: "mutuas", label: "Mutuas" },
                  { value: "aseguradoras", label: "Aseguradoras" },
                  { value: "empresas", label: "Empresas" },
                ]}
                values={recipients}
                onToggle={toggle(recipients, setRecipients)}
              />
            </StepShell>
          )}

          {step === 3 && (
            <StepShell
              title="¿Cómo es tu día a día?"
              subtitle="Última pregunta: el tamaño de tu operación."
            >
              <OptionGroup
                options={[
                  { value: "solo", label: "Trabajo solo/a" },
                  { value: "equipo", label: "Tengo equipo" },
                ]}
                value={teamSituation}
                onChange={setTeamSituation}
              />
              {teamSituation === "equipo" && (
                <div className="mt-4">
                  <label className="text-sm font-semibold text-ink">
                    ¿Cuántas personas sois en total?
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={99}
                    value={teamSize}
                    onChange={(e) => setTeamSize(Number(e.target.value))}
                    className="mt-2 w-28 rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
                  />
                </div>
              )}
              <h3 className="mb-3 mt-8 font-semibold text-ink">
                ¿Cuántos clientes o pacientes atiendes al mes, más o menos?
              </h3>
              <OptionGroup
                options={[
                  { value: "bajo", label: "Menos de 20" },
                  { value: "medio", label: "Entre 20 y 60" },
                  { value: "alto", label: "Más de 60" },
                ]}
                value={monthlyVolume}
                onChange={setMonthlyVolume}
              />
            </StepShell>
          )}

          {/* Navegación */}
          <div className="mt-10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              disabled={step === 0}
              className="rounded-full px-5 py-2.5 text-sm font-semibold text-muted transition enabled:hover:text-ink disabled:opacity-0"
            >
              ← Atrás
            </button>
            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                disabled={!stepReady}
                className="rounded-full bg-brand px-7 py-2.5 font-semibold text-white transition enabled:hover:bg-brand-deep disabled:opacity-40"
              >
                Siguiente →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void finish()}
                disabled={!stepReady || saving}
                className="rounded-full bg-brand px-7 py-2.5 font-semibold text-white transition enabled:hover:bg-brand-deep disabled:opacity-40"
              >
                {saving ? "Guardando…" : "Crear mi espacio de trabajo"}
              </button>
            )}
          </div>

          {saveError && (
            <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {saveError}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

function StepShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink">{title}</h1>
      <p className="mb-6 mt-1 text-muted">{subtitle}</p>
      {children}
    </div>
  );
}
