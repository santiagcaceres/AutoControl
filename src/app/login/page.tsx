import FormularioLogin from "./FormularioLogin";

export const metadata = {
  title: "Ingresar | Autocontrol",
};

export default function PaginaLogin() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Autocontrol</h1>
        <p className="mt-1 text-sm text-slate-500">
          Ingresá con el usuario de tu taller
        </p>

        <FormularioLogin />
      </div>
    </main>
  );
}
