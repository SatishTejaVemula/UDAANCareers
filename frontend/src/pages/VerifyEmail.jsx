
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import "./VerifyEmail.css";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);

  const inputRefs = useRef([]);

  useEffect(() => {
    if (!email) {
      navigate("/register", { replace: true });
      return;
    }

    inputRefs.current[0]?.focus();
  }, [email, navigate]);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  function handleOtpChange(index, value) {
    if (!/^\d*$/.test(value)) return;

    setError("");
    setSuccess("");

    // Handle pasting a six-digit OTP.
    if (value.length > 1) {
      const digits = value.slice(0, OTP_LENGTH).split("");
      const nextOtp = Array(OTP_LENGTH).fill("");

      digits.forEach((digit, digitIndex) => {
        nextOtp[digitIndex] = digit;
      });

      setOtp(nextOtp);

      const nextIndex = Math.min(digits.length, OTP_LENGTH - 1);
      inputRefs.current[nextIndex]?.focus();

      return;
    }

    const nextOtp = [...otp];
    nextOtp[index] = value;

    setOtp(nextOtp);

    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index, event) {
    if (
      event.key === "Backspace" &&
      !otp[index] &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  async function handleVerify(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const otpValue = otp.join("");

    if (otpValue.length !== OTP_LENGTH) {
      setError("Please enter the complete six-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const response = await apiRequest("/auth/verify-email", {
        method: "POST",
        body: {
          email,
          otp: otpValue,
        },
      });

      if (!response?.success) {
        throw new Error(response?.message || "OTP verification failed.");
      }

      setSuccess("Email verified successfully! Redirecting to login...");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || "Invalid verification code. Please try again.");
      setOtp(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError("");
    setSuccess("");
    setResending(true);

    try {
      await apiRequest("/auth/resend-otp", {
        method: "POST",
        body: { email },
      });

      setOtp(Array(OTP_LENGTH).fill(""));
      setCountdown(RESEND_COOLDOWN);
      setSuccess("A new verification code has been requested.");
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message || "Unable to resend the verification code.");
    } finally {
      setResending(false);
    }
  }

  if (!email) {
    return null;
  }

  return (
    <main className="verify-page">
      <section className="verify-card">

        <Link to="/" className="verify-brand">
          <span className="verify-brand-mark">U</span>
          <span>UDAAN Careers</span>
        </Link>

        <div className="verify-icon">✉</div>

        <div className="verify-heading">
          <p className="verify-eyebrow">EMAIL VERIFICATION</p>

          <h1>Verify your email</h1>

          <p>
            Enter the six-digit verification code sent to:
          </p>

          <strong className="verify-email">{email}</strong>
        </div>

        {error && (
          <div className="verify-message verify-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="verify-message verify-success" role="status">
            {success}
          </div>
        )}

        <form onSubmit={handleVerify}>

          <div className="verify-otp-container">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={6}
                value={digit}
                onChange={(event) =>
                  handleOtpChange(index, event.target.value)
                }
                onKeyDown={(event) => handleKeyDown(index, event)}
                className="verify-otp-input"
                aria-label={`Verification digit ${index + 1}`}
                disabled={loading}
              />
            ))}
          </div>

          <button
            type="submit"
            className="verify-submit-button"
            disabled={loading || otp.join("").length !== OTP_LENGTH}
          >
            {loading ? "Verifying..." : "Verify Email"}
          </button>

        </form>

        <div className="verify-resend">
          <p>Didn't receive the verification code?</p>

          {countdown > 0 ? (
            <p className="verify-countdown">
              Resend available in {countdown}s
            </p>
          ) : (
            <button
              type="button"
              className="verify-resend-button"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? "Requesting..." : "Resend Verification Code"}
            </button>
          )}
        </div>

        <Link to="/register" className="verify-back-link">
          ← Back to registration
        </Link>

        <p className="verify-disclaimer">
          UDAAN Careers is an independent job discovery platform.
        </p>

      </section>
    </main>
  );
}
