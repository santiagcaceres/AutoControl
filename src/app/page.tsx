import { redirect } from "next/navigation";

// Por ahora la página principal solo manda al login.
// Cuando esté el panel, acá hay que revisar si hay sesión iniciada.
export default function Inicio() {
  redirect("/login");
}
