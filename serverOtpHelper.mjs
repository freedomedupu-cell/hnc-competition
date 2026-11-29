import crypto from 'crypto';

const OTP_SECRET = process.env.OTP_SECRET || crypto.randomBytes(32).toString('hex');
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;
const SEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_SENDS_PER_WINDOW = 5;

const challenges = new Map();
const rateTracker = new Map();

function cleanupExpired() {
  const now = Date.now();
  for (const [id, entry] of challenges.entries()) {
    if (entry.expiresAt <= now) {
      challenges.delete(id);
    }
  }
  for (const [key, info] of rateTracker.entries()) {
    if (info.windowStart + RATE_WINDOW_MS <= now) {
      rateTracker.delete(key);
    }
  }
}

function hashOtp(challengeId, uid, code) {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${challengeId}:${uid}:${String(code).trim()}`)
    .digest();
}

export async function handleSendForgotPasswordOtp(payload) {
  cleanupExpired();

  const uid = typeof payload?.uid === 'string' ? payload.uid.trim() : '';
  const channel = payload?.channel === 'phone' ? 'phone' : payload?.channel === 'email' ? 'email' : '';
  const target = typeof payload?.target === 'string' ? payload.target.trim() : '';
  const studentName = typeof payload?.studentName === 'string' ? payload.studentName.trim().slice(0, 80) : 'Student';

  if (!uid || !channel || !target || uid.length > 128 || target.length > 160) {
    return { status: 400, body: { sent: false, error: 'INVALID_RECOVERY_REQUEST' } };
  }

  const now = Date.now();
  const rateKey = `${uid}:${channel}`;
  const rateInfo = rateTracker.get(rateKey) || { windowStart: now, count: 0, lastSentAt: 0 };

  if (now - rateInfo.lastSentAt < SEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((SEND_COOLDOWN_MS - (now - rateInfo.lastSentAt)) / 1000);
    return { status: 429, body: { sent: false, error: 'RATE_LIMITED', waitSeconds: waitSec } };
  }
  if (rateInfo.windowStart + RATE_WINDOW_MS > now && rateInfo.count >= MAX_SENDS_PER_WINDOW) {
    return { status: 429, body: { sent: false, error: 'RATE_LIMITED', waitSeconds: 60 } };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const challengeId = crypto.randomBytes(16).toString('hex');
  const codeHash = hashOtp(challengeId, uid, code);

  if (channel === 'email') {
    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    if (!resendKey) {
      return { status: 200, body: { sent: false, notConfigured: true, channel: 'email' } };
    }

    const fromEmail = (process.env.RESEND_FROM_EMAIL || 'HNC Competition <onboarding@resend.dev>').trim();
    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #1e3a8a; margin-top: 0;">HNC Competition • Password Reset Code</h2>
        <p style="color: #334155; font-size: 14px;">Hello ${studentName.replace(/[<>&"']/g, '')},</p>
        <p style="color: #334155; font-size: 14px;">Use the 6-digit verification code below to reset your student account password:</p>
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 16px; text-align: center; margin: 18px 0;">
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1d4ed8;">${code}</span>
        </div>
        <p style="color: #64748b; font-size: 12px;">This code expires in 10 minutes. If you did not request a password reset, please ignore this email.</p>
      </div>
    `;

    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [target],
          subject: 'HNC Competition Password Reset Verification Code',
          html: htmlBody,
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        console.warn('Email OTP provider notice:', resp.status, errText.slice(0, 200));
        return { status: 502, body: { sent: false, error: 'EMAIL_DELIVERY_FAILED' } };
      }
    } catch (err) {
      console.warn('Email OTP request error:', err?.message || err);
      return { status: 502, body: { sent: false, error: 'EMAIL_DELIVERY_FAILED' } };
    }
  } else if (channel === 'phone') {
    const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
    const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
    const fromNum = (process.env.TWILIO_FROM_NUMBER || '').trim();

    if (!sid || !token || !fromNum) {
      return { status: 200, body: { sent: false, notConfigured: true, channel: 'phone' } };
    }

    try {
      const form = new URLSearchParams({
        To: target,
        From: fromNum,
        Body: `HNC Competition verification code: ${code}. Valid for 10 minutes.`,
      });
      const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        console.warn('SMS OTP provider notice:', resp.status, errText.slice(0, 200));
        return { status: 502, body: { sent: false, error: 'SMS_DELIVERY_FAILED' } };
      }
    } catch (err) {
      console.warn('SMS OTP request error:', err?.message || err);
      return { status: 502, body: { sent: false, error: 'SMS_DELIVERY_FAILED' } };
    }
  }

  challenges.set(challengeId, {
    uid,
    channel,
    target,
    codeHash,
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
  });

  rateTracker.set(rateKey, {
    windowStart: rateInfo.windowStart + RATE_WINDOW_MS > now ? rateInfo.windowStart : now,
    count: (rateInfo.windowStart + RATE_WINDOW_MS > now ? rateInfo.count : 0) + 1,
    lastSentAt: now,
  });

  return {
    status: 200,
    body: {
      sent: true,
      challengeId,
      channel,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    },
  };
}

export function handleVerifyForgotPasswordOtp(payload) {
  cleanupExpired();

  const challengeId = typeof payload?.challengeId === 'string' ? payload.challengeId.trim() : '';
  const uid = typeof payload?.uid === 'string' ? payload.uid.trim() : '';
  const code = typeof payload?.code === 'string' ? payload.code.trim() : '';

  if (!challengeId || !uid || !/^\d{6}$/.test(code)) {
    return { status: 400, body: { verified: false, error: 'INVALID_CODE_FORMAT' } };
  }

  const entry = challenges.get(challengeId);
  if (!entry || entry.uid !== uid) {
    return { status: 400, body: { verified: false, error: 'CODE_EXPIRED_OR_INVALID' } };
  }

  if (entry.expiresAt <= Date.now()) {
    challenges.delete(challengeId);
    return { status: 400, body: { verified: false, error: 'CODE_EXPIRED' } };
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    challenges.delete(challengeId);
    return { status: 429, body: { verified: false, error: 'TOO_MANY_ATTEMPTS' } };
  }

  const candidateHash = hashOtp(challengeId, uid, code);
  const matches =
    candidateHash.length === entry.codeHash.length &&
    crypto.timingSafeEqual(candidateHash, entry.codeHash);

  if (!matches) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_ATTEMPTS) {
      challenges.delete(challengeId);
      return { status: 429, body: { verified: false, error: 'TOO_MANY_ATTEMPTS' } };
    }
    return {
      status: 400,
      body: {
        verified: false,
        error: 'INCORRECT_CODE',
        attemptsRemaining: MAX_ATTEMPTS - entry.attempts,
      },
    };
  }

  challenges.delete(challengeId);
  return { status: 200, body: { verified: true } };
}
