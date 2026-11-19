// Logo y nombre de Autocontrol, tal como aparecen en la portada y en el menú
export const LOGO =
  "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ffb0ea2e-fcd8-4442-a6da-eda845ef22a9_removalai_preview-5fQ8MHmNREMuMqaAaER2YfFwRGyXRX.png";

export default function Marca({
  etiqueta = "Gestión inteligente",
  grande = false,
}: {
  etiqueta?: string;
  grande?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex items-center justify-center overflow-hidden rounded-xl bg-card ${grande ? "size-12" : "size-10"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- el logo está en el almacenamiento de Vercel */}
        <img src={LOGO} alt="Logo de Autocontrol" className="h-full w-full object-contain" />
      </div>
      <div>
        <p className="text-[10px] font-bold tracking-[0.22em] text-primary uppercase">{etiqueta}</p>
        <p className="text-lg font-semibold tracking-tight text-foreground">Autocontrol</p>
      </div>
    </div>
  );
}
