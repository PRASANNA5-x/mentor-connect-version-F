import { useEffect, useState } from "react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { resetFirebaseRecaptcha } from "@/lib/firebase";

type OtpType = "email" | "phone";
type OtpPurpose = "signup" | "login";

interface OtpVerificationProps {
  identifier: string;
  type: OtpType;
  purpose: OtpPurpose;
  onVerifiedChange: (verified: boolean) => void;
  sendOtp: (identifier: string, type: OtpType, purpose: OtpPurpose) => Promise<{ success: boolean; message?: string; error?: { message: string } }>;
  verifyOtp: (identifier: string, type: OtpType, purpose: OtpPurpose, otp: string) => Promise<{ success: boolean; message?: string; error?: { message: string } }>;
}

export function OtpVerification({
  identifier,
  type,
  purpose,
  onVerifiedChange,
  sendOtp,
  verifyOtp,
}: OtpVerificationProps) {
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const label = type === "email" ? "Email" : "Phone";

  useEffect(() => {
    setOtp("");
    setSent(false);
    setVerified(false);
    setCooldown(0);
    setError("");
    onVerifiedChange(false);
    resetFirebaseRecaptcha();
  }, [identifier, purpose]);

  useEffect(() => {
    if (cooldown === 0) return;
    const timer = window.setInterval(() => setCooldown((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSend = async () => {
    if (!identifier.trim() || busy || cooldown > 0) return;

    setBusy(true);
    setError("");
    const result = await sendOtp(identifier, type, purpose);
    setBusy(false);

    if (!result.success) {
      setError(result.error?.message || `Unable to send the ${label.toLowerCase()} OTP.`);
      return;
    }

    setOtp("");
    setSent(true);
    setVerified(false);
    onVerifiedChange(false);
    setCooldown(30);
  };

  const handleVerify = async () => {
    if (otp.length !== 6 || busy || verified) return;

    setBusy(true);
    setError("");
    const result = await verifyOtp(identifier, type, purpose, otp);
    setBusy(false);

    if (!result.success) {
      setError(result.error?.message || `Incorrect ${label.toLowerCase()} OTP.`);
      return;
    }

    setVerified(true);
    onVerifiedChange(true);
  };

  return (
    <fieldset className="space-y-2 rounded-xl border border-border bg-muted/30 p-3" disabled={busy}>
      <div className="flex items-center justify-between gap-3">
        <legend className="text-caption font-semibold text-foreground">Verify {label}</legend>
        <button
          type="button"
          onClick={handleSend}
          disabled={!identifier.trim() || busy || cooldown > 0 || verified}
          className="text-caption font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : sent ? "Resend OTP" : `Send ${label} OTP`}
        </button>
      </div>

      {sent && (
        <div className="flex flex-wrap items-center gap-3">
          <InputOTP maxLength={6} value={otp} onChange={(value) => { setOtp(value.replace(/\D/g, "")); setError(""); }} disabled={verified}>
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((index) => <InputOTPSlot key={index} index={index} />)}
            </InputOTPGroup>
          </InputOTP>
          <button
            type="button"
            onClick={handleVerify}
            disabled={otp.length !== 6 || busy || verified}
            className="text-caption font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {verified ? "Verified" : "Verify"}
          </button>
        </div>
      )}

      {type === "phone" && <div id="recaptcha-container" />}

      {error && <p className="text-caption text-destructive">{error}</p>}
      {verified && <p className="text-caption text-success">{label} verified.</p>}
    </fieldset>
  );
}
