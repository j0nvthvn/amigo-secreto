# Amigo Secreto (antes «Te Tocó»): organizar desde la web

## Context

Jonathan quiere hacer su propia app de amigo secreto, inspirada en Amigo Invisible 22, para usarla con su familia. Ya existe **Te Tocó** (`~/workspace/amigo-secreto`, último commit 2026-10-01). Se eligió retomarla y llevar el organizador a la web.

**Ya está hecho:** motor de sorteo, exclusiones, listas de deseos, enlace personal sin cuenta, estado «vio su resultado», repetir sorteo y web de participantes.

**Qué impide usarla hoy:**
- Las pantallas del organizador solo existen en Android, y el login con Google nunca se configuró (I29).
- `draw-group` no responde `OPTIONS` ni manda cabeceras CORS, así que fallará desde el navegador.
- Supabase `te-toco` está pausado. Los 2 proyectos activos son `frytcontrol` y `planillas-fryt-staging`.
- En Android, la web ofrece «Abrir en la app», que lleva a una ficha de Play que no existe. La portada promete un chat que no tiene pantallas.

**Resultado:** crear el grupo, sortear y mandar cada enlace por WhatsApp desde cualquier navegador, con margen antes de Navidad.

## Cómo se usará

1. Jonathan entra, crea el grupo, agrega nombres y marca parejas.
2. Manda a cada persona **su** enlace por WhatsApp. Con él pueden escribir su lista de deseos.
3. Sortea. Nadie ve el resultado completo en la app, tampoco él. Como administrador de la base conserva acceso técnico.
4. Avisa al grupo familiar. Cada persona abre **el mismo enlace** y toca «Revelar».

## Decisiones

- **Nombre:** «Amigo Secreto», pedido por Jonathan. Cambia en todo lo visible: `strings.ts`, título de `index.html`, README y mensajes de WhatsApp.
- **Dirección:** `amigosecreto.jflores.tech` en lugar de `tetoco.jflores.tech`. Los enlaces usan `window.location.origin`. Se cambia en `apps/web/wrangler.jsonc` y en las URLs de Auth de `supabase/config.toml`.
- **Nombres internos:** el proyecto Supabase `te-toco`, el Worker `te-toco` y el paquete Android no se renombran. Nadie los ve y cambiarlos solo agrega riesgo.
- **Sin Play Store:** la web es el producto. `apps/mobile` queda en el repo, congelada y sin mantenimiento. Se quita `assetlinks.json` de la web, con su bloque en `_headers`.

- **Login:** correo y contraseña, con una cuenta que Jonathan crea en el panel de Supabase. La contraseña nunca pasa por el chat. Supuesto: organiza solo él. Google queda para después si otros quieren organizar.
- **Base de datos:** sin migraciones nuevas. Se mantienen las reglas actuales, incluido el mínimo de 4 participantes (I20).
- **Fuera de esta versión:** chat anónimo, push y correos automáticos.

## Pasos

Cada uno es corto y termina en un commit local.

1. **Preparar.** `pnpm install`, `supabase start` (Podman) y pruebas actuales en verde antes de tocar nada. Crear `CLAUDE.md` en la raíz con el estado y el próximo paso.
2. **CORS.** Cabeceras en `json()` de `supabase/functions/_shared/admin.ts` y respuesta a `OPTIONS` en `supabase/functions/draw-group/index.ts`. Agregar el caso a `supabase/tests/integration/draw-group.test.ts`.
3. **Entrar y mis grupos.**
   - Rutas en `apps/web/src/App.tsx`, con el mismo esquema por `pathname` (I30): `/entrar`, `/grupos`, `/grupos/nuevo`, `/grupos/:id` y `/grupos/:id/administrar`.
   - Páginas `Login.tsx`, `Groups.tsx` y `NewGroup.tsx`. Una sesión anónima no cuenta como organizador.
4. **Vista del grupo.** Extraer de `pages/Invite.tsx` un componente `GroupView`, usado por el enlace personal y por `/grupos/:id`. Así Jonathan ve su propio resultado: el dueño no puede abrir enlaces de su grupo (I13).
5. **Administrar.** `Manage.tsx`, portando la lógica de `apps/mobile/src/app/groups/[id]/manage.tsx`: participantes, exclusiones, opciones, sortear (primero `dryRun`), repetir y eliminar. Confirmaciones en la página, sin `window.confirm`.
6. **Compartir.**
   - Botón por persona con `https://wa.me/?text=…`, más «Copiar enlace».
   - Tras el sorteo, «Avisar al grupo», un mensaje **sin enlaces personales**.
   - El mensaje pide abrir el enlace siempre en el mismo celular y navegador.
7. **Nombre y limpieza.** Aplicar «Amigo Secreto» y la dirección nueva. Quitar el botón «Abrir en la app», «Muy pronto en Google Play» y la promesa del chat. Ajustar la política de privacidad al login con correo y a lo que existe.
8. **Diseño.** Dirección propuesta: el papelito doblado que se saca de una bolsa, y revelar es desdoblarlo. Primero un boceto para que Jonathan lo apruebe y luego pasarlo a `apps/web/src/styles.css`. Si el tiempo aprieta, se publica con el estilo actual.
9. **Publicar, confirmando cada acción:**
   - Pausar `planillas-fryt-staging` y restaurar `te-toco`. La ventana de restauración es de 90 días desde la pausa. Como el proyecto nació el 30-09, no puede vencer antes del 29-12.
   - Revisar que las migraciones 0001–0006 sigan aplicadas y desplegar `draw-group`.
   - Jonathan crea su usuario en el panel.
   - `pnpm --filter @amigo/web run deploy`, que crea `amigosecreto.jflores.tech`. Comprobar que responda y que la dirección antigua quede retirada.
   - Sumar `te-toco` a la rutina «Salud de mis sitios», con una consulta real a la base, para que no se pause por inactividad.
10. **Cierre.** Decisiones nuevas en `docs/DECISIONS.md` (I34 en adelante). Memoria local del proyecto, con el nombre nuevo y el antiguo. Fila del Centro: renombrar, cambiar el enlace y pasar de «Terminado» a «Activo», preguntando cuál sale si ya hay 3.

**Se reutiliza:** `packages/shared/src/` (`api.ts` ya tiene todas las llamadas, además de `schemas.ts`, `links.ts`, `format.ts` y `strings.ts`, donde van los textos nuevos) y `Layout`, `Card` y `ErrorBox` de `apps/web/src/components/Layout.tsx`.

## Riesgos conocidos

- **Enlace ligado al navegador:** si alguien cambia de celular o se borran los datos del navegador (Safari puede hacerlo tras días sin uso), verá «ya se abrió en otro dispositivo». Se arregla con «Regenerar link», que conserva su resultado. Por eso ese botón entra en el paso 5.
- **Muchas personas en el mismo Wi-Fi:** la nube permite 30 sesiones anónimas por hora por IP. Para una familia alcanza.
- **Staging de FrytControl** queda pausado mientras Te Tocó esté activo. Se puede revertir después de Navidad.

## Verificación

- `pnpm typecheck && pnpm lint && pnpm test`, `pnpm test:db` y `pnpm test:integration` contra Supabase local.
- **Flujo completo con Playwright a 390 px, contra local:** entrar, crear un grupo de 5 con una pareja excluida, abrir 4 enlaces en contextos separados, escribir deseos, sortear y revelar. Comprobar que:
  - nadie se saca a sí mismo y la exclusión se cumple;
  - las respuestas al organizador no traen las asignaciones;
  - regenerar un enlace conserva el resultado;
  - no hay desborde horizontal, en claro y oscuro.
- **En producción, sin pruebas automáticas:** Jonathan crea un grupo de prueba, manda enlaces a 2 o 3 celulares reales (idealmente un iPhone), sortea, revela y elimina el grupo antes de invitar a la familia.
