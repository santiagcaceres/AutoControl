# Autocontrol

Sistema web para la gestión de talleres mecánicos. Proyecto integrador de la carrera AP/ATI (Universidad ORT Uruguay).

## Tecnologías

- Next.js (App Router) con TypeScript
- Tailwind CSS
- Zod para las validaciones
- Supabase para la base de datos y la autenticación
- Vitest para las pruebas

## Cómo levantarlo

```bash
npm install
cp .env.example .env.local   # completar con los datos de Supabase
npm run dev
```

Sin las variables de Supabase la aplicación levanta igual, pero el ingreso avisa que no está disponible.

Para correr las pruebas: `npm test`

Queda disponible en http://localhost:3000

## Estado

- [x] Proyecto base
- [x] Pantalla de ingreso con validación de los campos
- [x] Ingreso con Supabase Auth y panel protegido (falta probarlo contra una base real)
- [ ] Aislamiento de los datos por taller
- [ ] Bloqueo a los 5 intentos fallidos
- [ ] Despliegue en Vercel
