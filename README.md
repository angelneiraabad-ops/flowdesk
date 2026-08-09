# FlowDesk — prototipo

> «Deja de hacer lo que odias. Vuelve a lo tuyo.»

SaaS que automatiza el papeleo administrativo y financiero de pequeños negocios
y profesionales independientes. Este repositorio es el **prototipo de la fase 1**:
landing + onboarding + workspace + demo del motor de IA, con datos de ejemplo.
El trasfondo completo del producto está en `CONTEXTO-FlowDesk.md` (documento aparte).

## Cómo arrancarlo

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

**Sin configurar nada más, todo funciona en modo demo/invitado**: las fases se
generan de forma determinista sin llamar a ninguna API, y los datos viven en la
pestaña del navegador (sin inicio de sesión).

### Activar cuentas y persistencia real (Supabase)

Primera vez con Supabase — pasos exactos:

1. **Crea el proyecto.** Entra en [supabase.com](https://supabase.com), regístrate
   (gratis) y pulsa **New project**. Elige nombre (p. ej. `flowdesk`), una región
   de Europa, y guarda la contraseña de la base de datos que te pide (no la
   necesitarás a diario, pero no la pierdas).
2. **Crea la tabla.** En el menú lateral del proyecto: **SQL Editor** → pega el
   contenido completo de [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   Eso crea la tabla `user_state` y activa las políticas de privacidad (RLS:
   cada usuario solo puede leer y escribir su propia fila; lo impone la base de
   datos, no nuestra interfaz).
3. **Copia las claves.** **Project Settings → API**: copia **Project URL** y la
   clave pública (según la versión se llama **anon public** o **publishable**).
4. **Ponlas en `.env.local`** (copia `.env.example` si aún no lo tienes):
   `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Reinicia
   `npm run dev`.
5. **Opcional, para probar sin emails:** en **Authentication → Sign In / Providers
   → Email**, desactiva **Confirm email**. Así las cuentas nuevas entran
   directamente sin verificar el correo (reactívalo cuando haya usuarios reales).

Con esto activo: la landing muestra «Entrar», el cuestionario pide sesión, y tu
perfil, plan y progreso se guardan en Supabase — cierra el navegador, vuelve,
inicia sesión y todo sigue donde lo dejaste.

### Activar el motor de IA real (opcional)

El `aiClient` reparte el trabajo en tres tipos de tarea, y cada una puede usar
un proveedor distinto (Anthropic, Google Gemini o Groq) elegido en `.env.local`:

| Tarea | Qué hace | Configuración por defecto |
|---|---|---|
| `reasoning` | Diseñar/rediseñar las fases | Gemini (`gemini-3.5-flash`) |
| `documents` | Leer/extraer de documentos (próximamente) | Gemini (`gemini-3.6-flash`) |
| `frequent` | Textos cortos, clasificar (próximamente) | Groq (`llama-3.1-8b-instant`) |

**Crear la clave gratuita de Google Gemini (AI Studio):**

1. Entra en [aistudio.google.com](https://aistudio.google.com) con tu cuenta de
   Google.
2. Pulsa **Get API key** (menú izquierdo) → **Create API key**.
3. Copia la clave y pégala en `.env.local` como `AI_API_KEY_GEMINI`.

**Crear la clave gratuita de Groq:**

1. Entra en [console.groq.com](https://console.groq.com) y regístrate (gratis).
2. Menú **API Keys** → **Create API Key** → ponle un nombre y copia la clave
   (solo se muestra una vez).
3. Pégala en `.env.local` como `AI_API_KEY_GROQ`.

Reinicia `npm run dev` y regenera las fases: la insignia del workspace dirá
«Generado con IA · proveedor/modelo», y el log del servidor registra cada
llamada (`[aiClient] reasoning → gemini/… · 1200 ms`). Si un proveedor falla o
te limita por minuto (free tier), la app reintenta brevemente y, si persiste,
cae sola al modo demo — nunca un error feo.

> ⚠️ **Los free tiers son SOLO para desarrollo con datos ficticios.** Sus
> condiciones permiten a los proveedores usar lo que envías, y sus límites no
> son de producción. Nunca los uses con datos reales de clientes; para eso,
> claves de pago y revisión de condiciones.

## Despliegue en Vercel (producción)

La producción arranca **en modo demo/invitado con Supabase**: cuentas y datos
reales funcionan, la IA queda en demo (sin claves de IA en Vercel — los free
tiers son personales y un enlace público los agotaría).

1. **Sube el código a GitHub.** Crea cuenta en [github.com](https://github.com)
   si no tienes, pulsa **New repository** (nombre `flowdesk`, privado, sin
   README — el proyecto ya trae el suyo) y ejecuta en `D:\App`:

   ```bash
   git remote add origin https://github.com/TU_USUARIO/flowdesk.git
   ```

   ```bash
   git push -u origin main
   ```

2. **Crea el proyecto en Vercel.** En [vercel.com](https://vercel.com), entra
   con tu cuenta de GitHub → **Add New → Project** → importa `flowdesk`.
   Vercel detecta Next.js solo; no toques la configuración de build.
3. **Variables de entorno** (en el formulario de importación o después en
   *Settings → Environment Variables*): añade `NEXT_PUBLIC_SUPABASE_URL` y
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (las mismas de tu `.env.local`). Nada más.
4. **Deploy.** Te dará una URL pública `https://flowdesk-….vercel.app`.
5. **Ajusta Supabase para producción:** en Supabase, *Authentication → URL
   Configuration* → pon la URL de Vercel como **Site URL** (para que los
   correos de confirmación redirijan bien).
6. **Instala la PWA desde el móvil:** abre la URL pública —
   · **Android (Chrome):** aviso «Añadir a pantalla de inicio», o menú ⋮ →
   «Instalar app».
   · **iPhone (Safari):** FlowDesk te muestra el aviso con los pasos
   (Compartir → «Añadir a pantalla de inicio»).
   Instalada, se abre en ventana propia con el icono verde de FlowDesk.

**El día que quieras IA real en producción:** añade en Vercel las variables de
IA de `.env.example` (`AI_PROVIDER_*`, `AI_MODEL_*` y las `AI_API_KEY_*` de
los proveedores elegidos — con claves de pago, no los free tiers de
desarrollo) y redespliega. Cada `git push` a `main` redespliega solo.

## Pagos: Mercado Pago en modo prueba

FlowDesk opera desde **Perú**, y Stripe no acepta cuentas peruanas: la pasarela
es **Mercado Pago**, detrás de una capa abstracta
(`src/lib/payments/paymentsClient.ts`, mismo patrón que el `aiClient`): cambiar
de pasarela el día de mañana será cambiar configuración y una implementación,
no reescribir la app. **Todo está en modo prueba: no se mueve dinero real.**

Sin credenciales configuradas, los pagos quedan desactivados con avisos claros
y el resto de la app funciona igual.

### Crear las credenciales de PRUEBA (cuando toque activarlas)

> ⚠️ Crear la cuenta de Mercado Pago (incluso para pruebas) exige **titular
> mayor de edad con identidad real**. Si no puedes cumplirlo, este es el punto
> de parada documentado: el código queda listo y la cuenta la creará la persona
> adulta de la familia cuando se decida (ver «Modo real» abajo).

1. Entra en [developers.mercadopago.com](https://developers.mercadopago.com) e
   inicia sesión con una cuenta de Mercado Pago.
2. **Tus integraciones → Crear aplicación**: nombre `FlowDesk`, producto
   **Suscripciones** (pagos recurrentes).
3. Dentro de la aplicación: **Credenciales de prueba** → copia el **Access
   Token de prueba** → `MP_ACCESS_TOKEN` (en `.env.local` y en Vercel).
4. **Webhooks** (en la misma aplicación): URL
   `https://flowdesk-vgg2.vercel.app/api/payments/webhook`, evento de
   suscripciones (*preapproval*); copia la **clave secreta** que te da →
   `MP_WEBHOOK_SECRET`.
5. En Supabase: **Project Settings → API** → copia la clave **service_role**
   → `SUPABASE_SERVICE_ROLE_KEY`. **Solo como variable de servidor** (Vercel o
   `.env.local`); jamás `NEXT_PUBLIC_`, jamás en git — es la que permite al
   webhook escribir la suscripción del usuario que pagó.
6. Redespliega y prueba: inicia sesión → **Suscripción** → «Suscribirme
   (prueba)» → paga con una tarjeta de prueba de Mercado Pago (lista oficial en
   su documentación; usa el titular `APRO` para pago aprobado) → al volver,
   pulsa «Actualizar estado»: verás **Pro**, y el pie «Hecho con FlowDesk»
   habrá desaparecido de tus facturas. Esa es la prueba de fuego.

**Prueba del interruptor sin Mercado Pago** (mientras no haya credenciales):
en Supabase → SQL Editor:

```sql
update public.user_state set subscription = '{"plan":"pro"}'
where user_id = (select id from auth.users where email = 'TU_EMAIL');
```

Recarga la vista imprimible de una factura: el pie habrá desaparecido. Vuelve
a `'{"plan":"free"}'` para restaurarlo.

### Modo real (pendiente — decisión familiar)

Pasar a cobros reales requerirá: cuenta de Mercado Pago de **titular adulto
verificado** (identidad + validaciones de MP), **datos bancarios** para
recibir el dinero, y sustituir las credenciales de prueba por las de
producción. Nada de eso cambia el código: solo variables de entorno.

## Referidos, créditos y códigos de creador

Cada usuario tiene un **código y un enlace** (`…/?ref=CODIGO`). Cuando alguien
llega con ese enlace y se registra, el servidor graba quién lo trajo (atribución
de primer contacto, inmutable, sin auto-referencia). Cuando ese referido pasa a
un plan de pago, quien lo trajo **gana un mes de crédito** (acumulable), que se
aplica como meses gratis en su siguiente alta.

**Seguridad:** toda la lógica que cruza usuarios (acreditar al referidor, contar
comisiones, conceder acceso vitalicio) ocurre en el servidor con la clave
`service_role`; la tabla `referral_codes` tiene RLS sin políticas de cliente
(100 % server-only). Por eso **los referidos necesitan `SUPABASE_SERVICE_ROLE_KEY`**
configurada (la misma que ya usa el webhook de pagos). Sin ella, la app funciona
pero el panel de referidos avisa de que no están activos.

Requisito previo: re-ejecuta [`supabase/schema.sql`](supabase/schema.sql) (añade
la columna `referral` y la tabla `referral_codes`; es idempotente).

### Cómo genero yo un código de creador (a mano)

Para tus colaboradores, inserta filas en `referral_codes` desde **Supabase → SQL
Editor** (solo tú, con tu login del dashboard — sin panel de admin que proteger).
Dos tipos:

**Vitalicio** (cuenta pro gratis y permanente — el trueque por reseña):

```sql
insert into public.referral_codes (code, kind, label)
values ('RESENA-ANA', 'lifetime', 'Ana — reseña YouTube');
```

**Comisión** (cuenta cuántas altas de pago trae, para liquidarle después):

```sql
insert into public.referral_codes (code, kind, label)
values ('CREADOR-LUIS', 'commission', 'Luis — Instagram');
```

Elige el `code` que quieras (en mayúsculas, sin espacios) y pásaselo al creador
como `…/?ref=CODIGO`. Quien se registre con un código **vitalicio** recibe pro
permanente al instante; con uno de **comisión**, cada vez que ese usuario pase a
pago se suma 1 a su contador. Para ver lo que debes liquidar:

```sql
select code, label, paid_signups from public.referral_codes
where kind = 'commission' order by paid_signups desc;
```

> La **liquidación** al creador (pagarle) es un placeholder: hoy solo se cuenta.
> El pago real se hará cuando exista el modo real de la pasarela.

### Qué queda para el modo real

- **Descuento por crédito**: implementado y aislado en `computeCreditedCheckout()`
  + el `start_date` diferido de Mercado Pago (marcado `PUNTO REAL DEL DESCUENTO`
  en `paymentsClient.ts`). Se activa en cuanto haya credenciales reales de MP.
- **Liberar créditos reservados** si un checkout se abandona (hoy quedan como
  `pendingCredits`): reconciliar con el estado real de la pasarela.
- **Liquidación de comisiones** a creadores (hoy solo contador).

## Píxeles de remarketing (opcionales)

Acumulan audiencia para anuncios desde el día uno. Sin IDs configurados no se
carga nada (ni banner de cookies); con IDs, el banner pide consentimiento y
los píxeles **solo cargan si el visitante acepta**.

- **Píxel de Meta:** [business.facebook.com](https://business.facebook.com) →
  **Administrador de eventos** → **Conectar orígenes de datos → Web** → crea el
  píxel y copia su **ID numérico** → `NEXT_PUBLIC_META_PIXEL_ID`.
- **Etiqueta de Google:** [ads.google.com](https://ads.google.com) →
  **Herramientas → Etiqueta de Google** → copia el ID (formato `AW-…`) →
  `NEXT_PUBLIC_GOOGLE_TAG_ID`.

Ponlos en `.env.local` (pruebas) o en las variables de entorno de Vercel
(producción) y redespliega.

## Recorrido de prueba

1. **Landing** (`/`): problema → solución → cómo funciona → precios maqueta.
2. **Onboarding** (`/onboarding`): cuestionario de 4 pasos (profesión, cobro,
   documentos, situación).
3. **Workspace** (`/workspace`): el motor diseña tus fases de trabajo y puedes
   trabajar sobre ellas: marcar pasos, empezar/completar/reabrir fases y ver tu
   avance general. El plan y el progreso sobreviven a recargas (sessionStorage);
   «Regenerar fases» crea un plan nuevo y reinicia el progreso avisando antes.
4. **Facturas** (`/facturas`): elige un servicio del gremio (o describe el
   trabajo), revisa el borrador que prepara la app —importes, IVA y numeración
   calculados en código— y apruébalo. La factura queda en tu historial y se
   imprime o guarda como PDF desde el navegador. El envío al cliente es
   simulado (capa 2 pendiente).
5. **Suscripción** (`/suscripcion`): tu plan actual y el alta en los planes de
   pago (modo prueba, Mercado Pago). Al suscribirte, el pie promocional de tus
   documentos desaparece solo.
6. **Invitar** (`/referidos`): tu código, tu enlace para compartir, a quién has
   traído y tus créditos acumulados.
7. **App instalable (PWA)**: en Chrome/Edge de escritorio, icono de instalar en
   la barra de direcciones; en Android, aviso de «Añadir a pantalla de inicio»;
   en iPhone, la app te muestra las instrucciones (Safari → Compartir → Añadir
   a pantalla de inicio). Una vez instalada, abre en su propia ventana y carga
   el armazón sin conexión.

## Estructura

```
src/
├─ app/
│  ├─ page.tsx                      # Landing
│  ├─ onboarding/page.tsx           # Cuestionario en 4 pasos
│  ├─ workspace/page.tsx            # Panel de fases de trabajo
│  └─ api/generate-phases/route.ts  # Endpoint que invoca al motor
├─ components/
│  ├─ landing/                      # Secciones de la landing
│  ├─ onboarding/                   # Controles del cuestionario
│  └─ workspace/                    # Tarjetas de fase
├─ lib/
│  ├─ progress.ts                   # Reglas del progreso (funciones puras)
│  ├─ country.ts                    # Presets de país: Perú (IGV, S/) por defecto; España (IVA, €)
│  ├─ pricing.ts                    # Planes de pago: fuente única de precios (landing + checkout)
│  ├─ payments/paymentsClient.ts    # ÚNICA puerta a pasarelas de pago (Mercado Pago, modo prueba)
│  ├─ referral.ts                   # Referidos: helpers puros (código, cálculo de créditos)
│  ├─ server/supabaseAdmin.ts       # Acceso de servidor con service_role (SOLO servidor)
│  ├─ server/referralService.ts     # Lógica de referidos que cruza usuarios (SOLO servidor)
│  ├─ invoices.ts                   # Aritmética de facturas: céntimos, impuestos, numeración (solo código)
│  ├─ supabase.ts                   # Cliente de Supabase (claves desde .env)
│  ├─ auth.ts                       # ÚNICA puerta a la autenticación
│  ├─ ai/
│  │  ├─ aiClient.ts                # ÚNICA puerta a la IA: 3 tareas × 3 proveedores, todo desde .env
│  │  ├─ prompts.ts                 # Prompt del motor (perfil + conocimiento del gremio)
│  │  ├─ engine.ts                  # Orquesta: IA si hay clave, demo si no
│  │  └─ demoPlan.ts                # PLACEHOLDER: generador determinista sin IA
│  ├─ knowledge/physio.ts           # PLACEHOLDER: base de conocimiento del gremio de ejemplo
│  └─ storage.ts                    # Persistencia: Supabase con claves; sessionStorage en modo invitado
└─ types/index.ts                   # Tipos compartidos (perfil, fases, plan)
```

## Qué es placeholder (pendiente de conectar)

Busca `PLACEHOLDER` en el código. En resumen:

- **Gremio**: fisioterapia como gremio de ejemplo (la sección 8 del contexto
  sigue pendiente de definir el gremio real). **Los datos de `physio.ts` NO
  están verificados.** El motor lleva blindaje anti-alucinación (el modelo solo
  puede afirmar lo que está en la base de conocimiento, y marca lo demás como
  «pendiente de verificar»), pero el blindaje solo evita inventos: la
  fiabilidad real llega cuando esa base se sustituya por conocimiento
  verificado del gremio definitivo.
- **Base de conocimiento**: un archivo estático; se sustituirá por RAG real
  sin tocar el motor (solo cambia `getGuildKnowledge`).
- **Modo invitado**: sin claves de Supabase, los datos viven en `sessionStorage`
  (se pierden al cerrar la pestaña). Con claves, persistencia real.
- **Pagos**: la página de precios es maqueta; Stripe llegará después.
- **Envío de facturas**: el botón «Enviar (simulado)» solo marca la factura;
  el email real al cliente llegará con la capa 2.
- **Datos fiscales del emisor**: la factura imprimible lleva un hueco marcado;
  se recogerán en el perfil más adelante.
- **Endpoint de IA**: `/api/generate-phases` aún no exige sesión (pendiente de
  endurecer cuando importe el coste por uso).

## Reglas de arquitectura (no romper)

- Toda llamada a un modelo de IA pasa por `src/lib/ai/aiClient.ts`. Nadie más
  importa SDKs de proveedores ni llama a sus APIs.
- Los nombres de proveedor y modelo viven en `.env.local`
  (`AI_PROVIDER_*` / `AI_MODEL_*`), nunca en el código.
- Los hechos regulatorios del gremio salen de la base de conocimiento; el
  modelo los recibe en el prompt y tiene prohibido inventarlos (lo que falte
  se marca «pendiente de verificar»).
- **Los importes se calculan siempre en código** (funciones puras, céntimos
  enteros). El modelo redacta, estructura y clasifica; no suma.
- Toda salida del modelo se valida en código antes de usarse; si no valida,
  un reintento correctivo y después modo demo. Nunca se muestra al usuario
  una respuesta malformada.
