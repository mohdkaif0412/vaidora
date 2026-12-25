"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { requestCode, verifyCode, type LoginState } from "@/lib/auth-actions";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type Props = { lang: Locale; t: Dictionary["login"]; phoneEnabled: boolean };

export function LoginForm(props: Props) {
  // Changing the key restarts the flow, which is how "use a different address" goes back a step.
  const [attempt, setAttempt] = useState(0);
  return <Flow key={attempt} {...props} restart={() => setAttempt((n) => n + 1)} />;
}

function Flow({ lang, t, phoneEnabled, restart }: Props & { restart: () => void }) {
  const query = useSearchParams(), next = query.get("next") ?? "", expired = query.get("link") === "expired";
  const [channel, setChannel] = useState<LoginState["channel"]>("email");
  const [sent, send, sending] = useActionState(requestCode, { step: "identify", channel: "email" });
  const [checked, verify, verifying] = useActionState(verifyCode, { step: "code", channel: "email" });

  if (sent.step === "code") {
    return (
      <form action={verify} className="grid w-full max-w-md gap-6" noValidate>
        <div>
          <h1 className="text-3xl">{t.codeTitle}</h1>
          <p className="mt-3 text-ink-soft">{t.codeSent} <strong className="break-all text-ink">{sent.to}</strong></p>
          <p className="mt-2 text-ink-soft">{t.codeHow}</p>
        </div>
        <input type="hidden" name="to" value={sent.to} />
        <input type="hidden" name="channel" value={sent.channel} />
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="next" value={next} />
        <Field id="code" name="code" label={t.code} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus
          className="price text-xl tracking-[0.3em]" error={checked.error && t.errors[checked.error]} />
        <Button type="submit" disabled={verifying}>{verifying ? t.verifying : t.verify}</Button>
        <Button variant="quiet" onClick={restart}>{t.change}</Button>
      </form>
    );
  }
  const phone = channel === "phone";
  return (
    <form action={send} className="grid w-full max-w-md gap-6" noValidate>
      <div>
        <h1 className="text-3xl">{t.title}</h1>
        <p className="mt-3 text-ink-soft">{t.lead}</p>
      </div>
      {expired && !sent.error && <p role="alert" className="rounded-md bg-danger-tint px-4 py-3 font-medium text-danger">{t.errors.link}</p>}
      <input type="hidden" name="channel" value={channel} />
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="next" value={next} />
      <Field key={channel} id="to" name="to" label={phone ? t.phone : t.email} type={phone ? "tel" : "email"}
        autoComplete={phone ? "tel" : "email"} required defaultValue={sent.to} error={sent.error && t.errors[sent.error]} />
      <Button type="submit" disabled={sending}>{sending ? t.sending : t.send}</Button>
      {phoneEnabled && (
        <Button variant="quiet" onClick={() => setChannel(phone ? "email" : "phone")}>{phone ? t.useEmail : t.usePhone}</Button>
      )}
    </form>
  );
}
