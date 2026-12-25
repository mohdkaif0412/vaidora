import { reviewPrescription } from "@/lib/admin/actions";
import { ActionForm, AField } from "./action-form";
import { Panel } from "./ui";

type Props = { rx: string; today: string; items: { value: string; label: string }[]; reviewed: { doctor: string; patient: string; on: string; until: string } | null };
export function RxReviewForm({ rx, today, items, reviewed }: Props) {
  return (
    <>
      <Panel title={reviewed ? "Clear items on this order" : "Approve"}>
        <ActionForm action={reviewPrescription} submit="Approve prescription" hidden={{ rx, decision: "approve", ...(reviewed && { doctor: reviewed.doctor, patient: reviewed.patient, prescribed_on: reviewed.on, valid_until: reviewed.until }) }}>
          {!reviewed && (<>
            <AField id="doctor" name="doctor" label="Doctor's name" /><AField id="patient" name="patient" label="Patient's name" />
            <div className="grid gap-5 sm:grid-cols-2"><AField id="prescribed_on" name="prescribed_on" type="date" max={today} label="Written on" /><AField id="valid_until" name="valid_until" type="date" min={today} label="Valid until" /></div>
          </>)}
          {items.length > 0 && (
            <fieldset className="grid gap-1"><legend className="mb-1 font-semibold">I have matched these against the prescription</legend>
              {items.map((i) => <label key={i.value} className="flex min-h-11 items-center gap-3"><input type="checkbox" name="item" value={i.value} className="size-5 shrink-0 accent-green" />{i.label}</label>)}
            </fieldset>
          )}
        </ActionForm>
      </Panel>
      {!reviewed && <Panel title="Reject"><ActionForm action={reviewPrescription} submit="Reject prescription" variant="secondary" hidden={{ rx, decision: "reject" }}><AField id="reason" name="reason" label="Reason, shown to the customer" /></ActionForm></Panel>}
    </>
  );
}
