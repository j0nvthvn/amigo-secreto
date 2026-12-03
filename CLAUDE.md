# Amigo Secreto · contexto para Claude Code

Web para organizar el amigo secreto de la familia: se crea el grupo, se sortea y cada persona recibe su enlace personal por WhatsApp. Antes se llamaba «Te Tocó». No se publica en Play Store.

- Plan vigente: `docs/plan-organizador-web.md`. Decisiones técnicas: `docs/DECISIONS.md`.
- La web (`apps/web`) es el producto. `apps/mobile` está congelada: no se mantiene.
- Nombres internos que no se cambian: proyecto Supabase `te-toco`, Worker `te-toco`, paquete Android `tech.jflores.tetoco`.

## Cómo trabajar
- Responde en español (Chile). Textos, comentarios y commits en español.
- Pasos cortos. Al cerrar cada uno, anota en «Estado» dónde quedamos.
- Nombres de familiares, enlaces personales y contraseñas no van a git, al chat ni a Notion.
- Nunca mostrar ni consultar `assignments` de un grupo real: Jonathan también juega.
- Pausar o restaurar proyectos de Supabase, desplegar y publicar: confirmar antes.

## Comandos
- Supabase local con poca RAM: `pnpm exec supabase start -x studio,imgproxy,mailpit,logflare,vector,realtime,supavisor,postgres-meta,storage-api`. Apagar con `pnpm exec supabase stop`.
- `pnpm typecheck && pnpm lint && pnpm test`, `pnpm test:db`, `pnpm test:integration`.
- Las pruebas con fechas usan la zona de Chile, no `current_date` (UTC): entre las 21:00 y las 00:00 difieren.

## Estado
- 2026-12-02: plan aprobado. Rama `feat/organizador-web`. Pruebas en verde.
- 2026-12-02: `draw-group` responde CORS. Se prueba sin el proxy local (`cors.test.ts`), porque Kong agrega CORS y tapa el problema.
- 2026-12-02: organizador web completo (pasos 3 a 7): entrar, mis grupos, crear, administrar, sortear y compartir por WhatsApp. Flujo probado con Playwright a 390 px contra Supabase local.
- 2026-12-02: boceto del papelito (`diseno/boceto-papelito.html`, https://claude.ai/artifact/LBHz1paYc8kHVYqNvRKrP8), pendiente de aprobación.
- **Próximo paso:** si Jonathan lo aprueba, pasarlo a la app (paso 8) y publicar (paso 9, confirmando cada acción).
