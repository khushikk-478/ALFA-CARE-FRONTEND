import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { requestOtp, verifyOtp, bootstrapAdmin, bootstrapInfo } = useAuth();

  const [step, setStep] = useState('username'); // 'username' | 'otp' | 'bootstrap'
  const [username, setUsername] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [expiresIn, setExpiresIn] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // First-admin bootstrap fields (shown only if no users exist & web bootstrap is configured)
  const [bootForm, setBootForm] = useState({ username: '', fullName: '', bootstrapSecret: '' });

  const inputRefs = useRef([]);
  const verifyLockRef = useRef(false);

  // 5-minute OTP countdown & 60s resend cooldown timer
  useEffect(() => {
    if (step !== 'otp') return;
    const timer = setInterval(() => {
      setExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (step === 'otp') {
      inputRefs.current[0]?.focus();
    }
  }, [step]);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    if (submitting) return;
    const cleaned = username.trim().toLowerCase();
    if (!cleaned || cleaned.length < 2) {
      setErrorMsg('Please enter your registered ALFA Care username.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const data = await requestOtp(cleaned);
      setUsername(cleaned);
      setChallengeId(data.challenge_id);
      setOtpDigits(['', '', '', '', '', '']);
      setExpiresIn(data.expires_in_seconds ?? 300);
      setCooldown(data.cooldown_seconds ?? 60);
      setInfoMsg(data.message || 'Verification OTP sent to the authorized Telegram group.');
      setStep('otp');
    } catch (err) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;
      if (status === 503) {
        setErrorMsg(detail || 'Telegram OTP delivery failed. Please contact your clinic administrator.');
      } else if (status === 429) {
        setErrorMsg(detail || 'Too many OTP requests. Please wait before trying again.');
      } else {
        setErrorMsg(detail || 'Unable to process login request right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDigitChange = (index, rawVal) => {
    const digitsOnly = rawVal.replace(/\D/g, '');
    if (!digitsOnly) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (digitsOnly.length > 1) {
      const chars = digitsOnly.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = digitsOnly;
    setOtpDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePasteOtp = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setOtpDigits(next);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const joinedOtp = otpDigits.join('');

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (verifyLockRef.current || submitting) return;
    if (expiresIn <= 0) {
      setErrorMsg('OTP has expired. Please click Resend OTP to get a new code.');
      return;
    }
    if (joinedOtp.length !== 6) {
      setErrorMsg('Please enter all 6 digits of the Telegram OTP.');
      return;
    }

    verifyLockRef.current = true;
    setSubmitting(true);
    setErrorMsg('');
    try {
      await verifyOtp({ challengeId, username, otp: joinedOtp });
      navigate('/', { replace: true });
    } catch (err) {
      setErrorMsg(err?.response?.data?.detail || 'Invalid or expired OTP. Please try again.');
    } finally {
      verifyLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleBootstrapSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await bootstrapAdmin(bootForm);
      setUsername(res.user.username);
      setStep('username');
      setInfoMsg(`First Admin account '${res.user.username}' created. Enter username to sign in with Telegram OTP.`);
    } catch (err) {
      setErrorMsg(err?.response?.data?.detail || 'Admin bootstrap failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-teal-50/40 to-emerald-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-lg shadow-teal-600/20 mx-auto">
            <span className="text-2xl font-black tracking-tight">A</span>
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">ALFA Care</h1>
            <p className="text-xs font-medium text-muted-foreground">
              Pathology, Physiotherapy &amp; Panchakarma Management System
            </p>
          </div>
        </div>

        {/* Main Card */}
        <div className="rounded-2xl border border-border/80 bg-card text-card-foreground shadow-xl p-6 sm:p-7 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {step === 'username' && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span>Authorized Staff Sign In</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Enter your registered username to receive a 6-digit Telegram verification OTP.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground text-sm font-bold shadow-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending Verification OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {bootstrapInfo.needs_bootstrap && (
                <div className="pt-3 border-t border-border/70 text-center space-y-2">
                  <p className="text-[11px] text-amber-600 font-semibold">
                    No user accounts configured yet.
                  </p>
                  {bootstrapInfo.web_bootstrap_enabled ? (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setInfoMsg('');
                        setStep('bootstrap');
                      }}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Set up First Admin Account →
                    </button>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Run CLI bootstrap: <code className="font-mono">python -m app.cli.bootstrap_admin</code>
                    </p>
                  )}
                </div>
              )}
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-primary" />
                    <span>Verify Telegram OTP</span>
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Signing in as <span className="font-mono font-bold text-foreground">{username}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep('username');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline shrink-0"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Change Username</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-muted-foreground">
                    6-Digit OTP Code
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-bold ${
                      expiresIn <= 0
                        ? 'text-rose-600'
                        : expiresIn <= 60
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {expiresIn > 0 ? `Expires in ${formatTimer(expiresIn)}` : 'OTP Expired'}
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-2" onPaste={handlePasteOtp}>
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (inputRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={1}
                      aria-label={`OTP digit ${idx + 1}`}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                      className="h-12 w-full rounded-lg border border-input bg-background text-center text-lg font-mono font-black text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || joinedOtp.length !== 6 || expiresIn <= 0}
                className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground text-sm font-bold shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying OTP...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" />
                    <span>Verify OTP</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-muted-foreground text-[11px]">Did not receive code?</span>
                <button
                  type="button"
                  disabled={cooldown > 0 || submitting}
                  onClick={handleRequestOtp}
                  className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{cooldown > 0 ? `Resend OTP (${cooldown}s)` : 'Resend OTP'}</span>
                </button>
              </div>
            </form>
          )}

          {step === 'bootstrap' && (
            <form onSubmit={handleBootstrapSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground">Initial Admin Setup</h2>
                <button
                  type="button"
                  onClick={() => {
                    setStep('username');
                    setErrorMsg('');
                  }}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Back to Login
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted-foreground">Admin Username *</label>
                  <input
                    required
                    value={bootForm.username}
                    onChange={(e) => setBootForm({ ...bootForm, username: e.target.value })}
                    placeholder="e.g. clinic_admin"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted-foreground">Full Name *</label>
                  <input
                    required
                    value={bootForm.fullName}
                    onChange={(e) => setBootForm({ ...bootForm, fullName: e.target.value })}
                    placeholder="Clinic Administrator"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted-foreground">Server Bootstrap Secret *</label>
                  <input
                    type="password"
                    required
                    value={bootForm.bootstrapSecret}
                    onChange={(e) => setBootForm({ ...bootForm, bootstrapSecret: e.target.value })}
                    placeholder="From backend/.env BOOTSTRAP_SECRET"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg bg-primary text-primary-foreground text-sm font-bold shadow-sm hover:bg-primary/90 disabled:opacity-60"
              >
                {submitting ? 'Creating Admin...' : 'Create First Admin Account'}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-[11px] text-muted-foreground">
          Protected by HttpOnly JWT Sessions &amp; Authorized Telegram Group OTP
        </p>
      </div>
    </div>
  );
}
