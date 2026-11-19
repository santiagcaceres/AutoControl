import Link from "next/link";
import {
  ArrowRight,
  Car,
  ChartColumn,
  ClipboardCheck,
  Inbox,
  LayoutDashboard,
  LogIn,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import Marca from "@/components/Marca";

const claseBotonPrincipal =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/85 [&_svg]:size-4";
const claseBotonBorde =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium transition-all hover:bg-muted [&_svg]:size-4";

const beneficios = [
  {
    icono: LayoutDashboard,
    titulo: "Resumen del taller",
    texto:
      "Órdenes abiertas, trabajos esperando mecánico y lo que falta verificar, apenas ingresás.",
  },
  {
    icono: Car,
    titulo: "Clientes y vehículos",
    texto: "Creá fichas, asociá vehículos y consultá el historial de órdenes de cada uno.",
  },
  {
    icono: Wrench,
    titulo: "Órdenes de trabajo",
    texto: "Cada orden pasa por sus estados con fecha y responsable, de la recepción a la entrega.",
  },
  {
    icono: Inbox,
    titulo: "Bandeja del mecánico",
    texto: "El trabajo pendiente queda a la vista y cada mecánico toma el que va a hacer.",
  },
  {
    icono: ClipboardCheck,
    titulo: "Control antes de entregar",
    texto: "Otra persona verifica el trabajo terminado. Nadie aprueba lo que hizo él mismo.",
  },
  {
    icono: ShieldCheck,
    titulo: "Acceso por rol",
    texto: "Administración, recepción y mecánicos ven y hacen lo que les corresponde.",
  },
];

const muestra = [
  { titulo: "Órdenes abiertas", valor: "8" },
  { titulo: "Esperando mecánico", valor: "2" },
  { titulo: "Para verificar", valor: "3" },
  { titulo: "Entregado", valor: "$ 13.950" },
];

// Portada pública. Presenta el sistema y lleva al ingreso.
export default function Portada() {
  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Marca grande />
        <Link href="/login" className={claseBotonBorde}>
          <LogIn />
          Ingresar
        </Link>
      </header>

      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pt-12 pb-20 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:px-12 lg:pt-20 lg:pb-28">
          <div className="relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
              <ShieldCheck className="size-3.5" />
              El control que tu taller necesita
            </div>
            <h1 className="max-w-3xl text-5xl font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-7xl">
              Administrá tu taller con <span className="text-primary">Autocontrol.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-pretty text-muted-foreground sm:text-lg">
              Clientes, vehículos y órdenes de trabajo en una sola plataforma. Cada trabajo con su
              responsable, de la recepción a la entrega.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className={claseBotonPrincipal}>
                Ingresar a mi cuenta <ArrowRight />
              </Link>
              <a href="#beneficios" className={claseBotonBorde}>
                Conocer la plataforma
              </a>
            </div>
            <div className="mt-10 grid max-w-xl gap-4 sm:grid-cols-3">
              {[
                ["8 estados", "Del ingreso a la entrega"],
                ["1 lugar", "Para toda tu gestión"],
                ["24/7", "Información disponible"],
              ].map(([valor, texto]) => (
                <div key={valor}>
                  <p className="text-2xl font-semibold text-primary">{valor}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{texto}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-8 -z-10 rounded-full bg-primary/10 blur-3xl" />
            <div className="rounded-[2rem] border border-border bg-card p-3 shadow-2xl shadow-primary/10 sm:p-5">
              <div className="rounded-[1.5rem] bg-foreground p-5 text-background sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.18em] text-background/60 uppercase">
                      Panel Autocontrol
                    </p>
                    <p className="mt-2 text-2xl font-semibold">Todo bajo control</p>
                  </div>
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <ChartColumn className="size-5" />
                  </div>
                </div>
                <div className="mt-7 grid grid-cols-2 gap-3">
                  {muestra.map((m) => (
                    <div
                      key={m.titulo}
                      className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/10 p-3"
                    >
                      <p className="text-xs text-primary-foreground/65">{m.titulo}</p>
                      <p className="mt-1 text-xl font-semibold">{m.valor}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-xl bg-background/10 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-background/60">Órdenes de la semana</span>
                    <span className="text-xs text-accent">Ver todo</span>
                  </div>
                  <div className="mt-4 flex items-end gap-2">
                    {[
                      "h-12 bg-primary/45",
                      "h-20 bg-primary/65",
                      "h-16 bg-primary/75",
                      "h-28 bg-primary",
                      "h-24 bg-primary/80",
                      "h-32 bg-primary",
                    ].map((c) => (
                      <div key={c} className={`flex-1 rounded-t-md ${c}`} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="beneficios" className="border-y border-border bg-card">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
                Una operación más simple
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Todo lo que pasa en tu taller, en una vista clara.
              </h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                Autocontrol ordena el día a día del taller y deja registrado quién hizo cada cosa.
              </p>
            </div>
            <div className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {beneficios.map(({ icono: Icono, titulo, texto }) => (
                <div key={titulo} className="flex gap-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icono className="size-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{titulo}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{texto}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12">
          <div className="flex flex-col items-start justify-between gap-8 rounded-[2rem] bg-primary p-7 text-primary-foreground sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.18em] text-primary-foreground/65 uppercase">
                Empezá a trabajar distinto
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Tu taller merece una gestión a su altura.
              </h2>
              <p className="mt-4 max-w-xl leading-7 text-primary-foreground/75">
                Ingresá a Autocontrol y llevá el control de tu operación desde un solo lugar.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-secondary px-3 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 [&_svg]:size-4"
            >
              Ingresar ahora <ArrowRight />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-5 py-7 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Autocontrol. Gestión para talleres.</p>
          <Link href="/login" className="font-medium text-primary hover:underline">
            Ingresar a la plataforma
          </Link>
        </div>
      </footer>
    </div>
  );
}
