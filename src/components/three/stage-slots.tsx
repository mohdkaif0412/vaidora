import { PackArt } from "@/components/store/pack-art";
import type { Product } from "@/lib/store-data";
import { PackViewer, StageSlot } from "./slots-client";
import { Still } from "./still";
import { softTint } from "@/lib/themes";
import { DRAWERS } from "./slugs";

export function DrawerStage({ slug }: { slug: string }) {
  if (!DRAWERS.includes(slug)) return null;
  return <StageSlot data={{ scene: "drawer", slug }} className="-mx-5 h-64 md:mx-0 md:-mr-[max(2.5rem,calc((100vw-1240px)/2))] md:h-90 md:mask-[linear-gradient(90deg,transparent,#000_16%)]"><Still name={slug} className="absolute inset-0 h-full w-full object-contain" /></StageSlot>;
}
export function ProductStage({ product: p, hint }: { product: Pick<Product, "name" | "pack_type_3d" | "label_colour" | "composition" | "pack_size" | "form">; hint: string }) {
  return (
    <PackViewer hint={hint} data={{ scene: "product", pack: { kind: p.pack_type_3d, name: p.name, composition: p.composition, pack: p.pack_size, colour: p.label_colour, form: p.form } }} background={`radial-gradient(circle at 50% 45%, ${softTint(p.label_colour, 10)} 0 30%, ${softTint(p.label_colour, 32)} 100%)`}>
      <PackArt eager kind={p.pack_type_3d} colour={p.label_colour} name={p.name} form={p.form} className="still absolute! inset-0 m-auto h-full" />
    </PackViewer>
  );
}
export function TrackStage({ step, total, pickup }: { step: number; total: number; pickup: boolean }) {
  return <div className="stage-only"><StageSlot data={{ scene: "track", step, total, pickup }} className="h-52 overflow-hidden bg-linear-to-b from-[#8fdcff] to-[#e2f7ff] sm:h-64 lg:h-80" /></div>;
}
