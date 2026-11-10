# Autocontrol

Sistema web para la gestión de talleres mecánicos. Proyecto integrador de la carrera AP/ATI (Universidad ORT Uruguay).

## Tecnologías

- Next.js (App Router) con TypeScript
- Tailwind CSS
- Zod para las validaciones
- Supabase para la base de datos y la autenticación (todavía no conectado)

## Cómo levantarlo

```bash
npm install
npm run dev
```

Queda disponible en http://localhost:3000

## Estado

- [x] Proyecto base
- [x] Pantalla de ingreso con validación de los campos
- [ ] Ingreso conectado a Supabase Auth
- [ ] Aislamiento de los datos por taller
- [ ] Despliegue en Vercel
