# Autocontrol

Sistema web para la gestión de talleres mecánicos. Proyecto integrador de la carrera AP/ATI (Universidad ORT Uruguay).

## Tecnologías

- Next.js (App Router) con TypeScript
- Tailwind CSS, con la paleta de Autocontrol definida en src/app/globals.css
- Íconos de lucide-react y fuente Geist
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

## Modo de demostración

Mientras la base de datos de Supabase está en espera, la aplicación funciona en modo de
demostración: se ingresa con el usuario de prueba definido en las variables `DEMO_CORREO` y
`DEMO_CONTRASENA`, y los datos se guardan en el navegador de quien prueba. Desde el panel se
pueden cargar datos de ejemplo y, con el selector "Probar como", recorrer el sistema con cada rol.

## Estado

- [x] Proyecto base, ESLint, Prettier y Vitest
- [x] Ingreso con Supabase Auth y panel protegido (falta probarlo contra una base real)
- [x] Modo de demostración con usuario de prueba
- [x] Clientes y vehículos
- [x] Órdenes de trabajo con su ciclo de estados, bandeja del mecánico y verificación
- [x] Líneas de mano de obra y repuestos con el cálculo del total
- [x] Esquema de tablas con reglas de seguridad por fila (sin aplicar)
- [x] Despliegue automático en Vercel desde la rama principal
- [ ] Crear la base en Supabase y pasar los datos del navegador a la base
- [ ] Bloqueo a los 5 intentos fallidos
- [ ] Aviso al cliente por correo con Resend
- [x] Diseño de Autocontrol: portada, menú lateral, componentes comunes y avisos
