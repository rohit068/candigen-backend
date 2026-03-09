import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

@Injectable()
export class MailService {
  private resend: Resend | null = null;
  private from: string;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    this.from = this.config.get<string>('EMAIL_FROM', 'noreply@example.com');
    if (apiKey) this.resend = new Resend(apiKey);
  }

  async sendVerification(to: string, verifyUrl: string): Promise<void> {
    if (!this.resend) {
      console.warn('Resend not configured; skipping verification email. Link:', verifyUrl);
      return;
    }
    const safeUrl = verifyUrl;
    await this.resend.emails.send({
      from: this.from,
      to,
      subject: 'Verify your Talnt account',
      html: `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #0b1020; padding: 32px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; margin: 0 auto; background: #050816; border-radius: 16px; border: 1px solid rgba(255,255,255,0.06);">
          <tr>
            <td style="padding: 24px 28px 12px 28px; text-align: left;">
              <div style="display: inline-flex; align-items: center; gap: 8px;">
                <div style="width: 32px; height: 32px; border-radius: 12px; background: linear-gradient(135deg,#0F0FCC,#6E5BFF); display:flex;align-items:center;justify-content:center;">
                  <span style="font-size: 18px; color: #ffffff;">⚡</span>
                </div>
                <span style="font-weight: 700; font-size: 18px; color: #ffffff;">Talnt</span>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding: 4px 28px 0 28px;">
              <h1 style="margin: 16px 0 8px 0; font-size: 22px; line-height: 1.4; color: #ffffff; font-weight: 700;">
                Verify your email address
              </h1>
              <p style="margin: 0; font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.72);">
                Thanks for signing up to Talnt. Please confirm that this is your email address so we can activate your account.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 20px 28px 8px 28px;">
              <a href="${safeUrl}" style="display:inline-flex;align-items:center;justify-content:center;padding:10px 20px;border-radius:999px;background:#0F0FCC;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
                Verify email
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 28px 18px 28px;">
              <p style="margin: 0; font-size: 12px; line-height: 1.6; color: rgba(255,255,255,0.65);">
                Or copy and paste this URL into your browser:<br/>
                <span style="word-break: break-all; color: rgba(255,255,255,0.85); font-size: 11px;">${safeUrl}</span>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 28px 24px 28px;">
              <p style="margin: 0; font-size: 11px; line-height: 1.5; color: rgba(255,255,255,0.5);">
                If you didn’t create a Talnt account, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </div>
      `,
    });
  }

  /** Send invite email to new (unregistered) candidate. inviteUrl = backend redirect URL; trackingPixelUrl = optional open tracking. */
  async sendInviteMagicLink(
    to: string,
    candidateName: string | null,
    inviteUrl: string,
    companyName: string,
    noteToCandidate: string | null,
    trackingPixelUrl?: string | null,
  ): Promise<void> {
    if (!this.resend) {
      console.warn('Resend not configured; skipping invite email. Link:', inviteUrl);
      return;
    }
    const greeting = candidateName ? `Hi ${candidateName},` : 'Hi,';
    const noteHtml = noteToCandidate
      ? `<p style="margin: 12px 0 0 0; font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.85);">${escapeHtml(noteToCandidate)}</p>`
      : '';
    const pixelHtml = trackingPixelUrl
      ? `<img src="${escapeHtml(trackingPixelUrl)}" width="1" height="1" alt="" style="display:block;border:0;" />`
      : '';
    await this.resend.emails.send({
      from: this.from,
      to,
      subject: `${companyName} invited you to an interview on Talnt`,
      html: `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #0b1020; padding: 32px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; margin: 0 auto; background: #050816; border-radius: 16px; border: 1px solid rgba(255,255,255,0.06);">
          <tr><td style="padding: 24px 28px 12px 28px; text-align: left;">
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <div style="width: 32px; height: 32px; border-radius: 12px; background: linear-gradient(135deg,#0F0FCC,#6E5BFF); display:flex;align-items:center;justify-content:center;"><span style="font-size: 18px; color: #ffffff;">⚡</span></div>
              <span style="font-weight: 700; font-size: 18px; color: #ffffff;">Talnt</span>
            </div>
          </td></tr>
          <tr><td style="padding: 4px 28px 0 28px;">
            <h1 style="margin: 16px 0 8px 0; font-size: 22px; line-height: 1.4; color: #ffffff; font-weight: 700;">You're invited to an interview</h1>
            <p style="margin: 0; font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.72);">${greeting} ${companyName} has invited you to complete an interview. Click below to create your account and start — no separate login step.</p>
            ${noteHtml}
          </td></tr>
          <tr><td style="padding: 20px 28px 8px 28px;">
            <a href="${inviteUrl}" style="display:inline-flex;align-items:center;justify-content:center;padding:10px 20px;border-radius:999px;background:#0F0FCC;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">Start interview</a>
          </td></tr>
          <tr><td style="padding: 0 28px 24px 28px;">
            <p style="margin: 0; font-size: 11px; line-height: 1.5; color: rgba(255,255,255,0.5);">If you didn't expect this invite, you can safely ignore this email.</p>
          </td></tr>
        </table>
        ${pixelHtml}
      </div>`,
    });
  }

  /** Send invite email to existing Talnt user. joinUrl = backend redirect URL; trackingPixelUrl = optional open tracking. */
  async sendInviteExistingUser(
    to: string,
    candidateName: string | null,
    joinUrl: string,
    companyName: string,
    noteToCandidate: string | null,
    trackingPixelUrl?: string | null,
  ): Promise<void> {
    if (!this.resend) {
      console.warn('Resend not configured; skipping invite email. Link:', joinUrl);
      return;
    }
    const greeting = candidateName ? `Hi ${candidateName},` : 'Hi,';
    const noteHtml = noteToCandidate
      ? `<p style="margin: 12px 0 0 0; font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.85);">${escapeHtml(noteToCandidate)}</p>`
      : '';
    const pixelHtml = trackingPixelUrl
      ? `<img src="${escapeHtml(trackingPixelUrl)}" width="1" height="1" alt="" style="display:block;border:0;" />`
      : '';
    await this.resend.emails.send({
      from: this.from,
      to,
      subject: `${companyName} invited you to an interview on Talnt`,
      html: `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #0b1020; padding: 32px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; margin: 0 auto; background: #050816; border-radius: 16px; border: 1px solid rgba(255,255,255,0.06);">
          <tr><td style="padding: 24px 28px 12px 28px; text-align: left;">
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <div style="width: 32px; height: 32px; border-radius: 12px; background: linear-gradient(135deg,#0F0FCC,#6E5BFF); display:flex;align-items:center;justify-content:center;"><span style="font-size: 18px; color: #ffffff;">⚡</span></div>
              <span style="font-weight: 700; font-size: 18px; color: #ffffff;">Talnt</span>
            </div>
          </td></tr>
          <tr><td style="padding: 4px 28px 0 28px;">
            <h1 style="margin: 16px 0 8px 0; font-size: 22px; line-height: 1.4; color: #ffffff; font-weight: 700;">You're invited to an interview</h1>
            <p style="margin: 0; font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.72);">${greeting} ${companyName} has invited you to complete an interview. Log in to your Talnt account and you'll see this invite on your dashboard, or click below to join directly.</p>
            ${noteHtml}
          </td></tr>
          <tr><td style="padding: 20px 28px 8px 28px;">
            <a href="${joinUrl}" style="display:inline-flex;align-items:center;justify-content:center;padding:10px 20px;border-radius:999px;background:#0F0FCC;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">View invite</a>
          </td></tr>
          <tr><td style="padding: 0 28px 24px 28px;">
            <p style="margin: 0; font-size: 11px; line-height: 1.5; color: rgba(255,255,255,0.5);">If you didn't expect this invite, you can safely ignore this email.</p>
          </td></tr>
        </table>
        ${pixelHtml}
      </div>`,
    });
  }

  /** Notify candidate that their invite has expired. */
  async sendInviteExpired(to: string, companyName: string): Promise<void> {
    if (!this.resend) {
      console.warn('Resend not configured; skipping invite expired email.');
      return;
    }
    await this.resend.emails.send({
      from: this.from,
      to,
      subject: 'Your interview invite has expired',
      html: `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #0b1020; padding: 32px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; margin: 0 auto; background: #050816; border-radius: 16px; border: 1px solid rgba(255,255,255,0.06);">
          <tr><td style="padding: 24px 28px 12px 28px; text-align: left;">
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <div style="width: 32px; height: 32px; border-radius: 12px; background: linear-gradient(135deg,#0F0FCC,#6E5BFF); display:flex;align-items:center;justify-content:center;"><span style="font-size: 18px; color: #ffffff;">⚡</span></div>
              <span style="font-weight: 700; font-size: 18px; color: #ffffff;">Talnt</span>
            </div>
          </td></tr>
          <tr><td style="padding: 4px 28px 0 28px;">
            <h1 style="margin: 16px 0 8px 0; font-size: 22px; line-height: 1.4; color: #ffffff; font-weight: 700;">Interview invite expired</h1>
            <p style="margin: 0; font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.72);">Your interview invite from ${escapeHtml(companyName)} has expired. Please contact ${escapeHtml(companyName)} for a new one.</p>
          </td></tr>
          <tr><td style="padding: 0 28px 24px 28px;">
            <p style="margin: 0; font-size: 11px; line-height: 1.5; color: rgba(255,255,255,0.5);">If you have questions, reach out to the company that invited you.</p>
          </td></tr>
        </table>
      </div>`,
    });
  }

  async sendPasswordReset(to: string, resetUrl: string, expiresInMinutes: number): Promise<void> {
    if (!this.resend) {
      console.warn('Resend not configured; skipping password reset email. Link:', resetUrl);
      return;
    }
    const safeUrl = resetUrl;
    await this.resend.emails.send({
      from: this.from,
      to,
      subject: 'Reset your Talnt password',
      html: `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #0b1020; padding: 32px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; margin: 0 auto; background: #050816; border-radius: 16px; border: 1px solid rgba(255,255,255,0.06);">
          <tr>
            <td style="padding: 24px 28px 12px 28px; text-align: left;">
              <div style="display: inline-flex; align-items: center; gap: 8px;">
                <div style="width: 32px; height: 32px; border-radius: 12px; background: linear-gradient(135deg,#0F0FCC,#6E5BFF); display:flex;align-items:center;justify-content:center;">
                  <span style="font-size: 18px; color: #ffffff;">🔒</span>
                </div>
                <span style="font-weight: 700; font-size: 18px; color: #ffffff;">Talnt</span>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding: 4px 28px 0 28px;">
              <h1 style="margin: 16px 0 8px 0; font-size: 22px; line-height: 1.4; color: #ffffff; font-weight: 700;">
                Reset your password
              </h1>
              <p style="margin: 0; font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.72);">
                We received a request to reset your Talnt password. Click the button below to choose a new one.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 20px 28px 8px 28px;">
              <a href="${safeUrl}" style="display:inline-flex;align-items:center;justify-content:center;padding:10px 20px;border-radius:999px;background:#0F0FCC;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
                Reset password
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 28px 12px 28px;">
              <p style="margin: 0; font-size: 12px; line-height: 1.6; color: rgba(255,255,255,0.65);">
                This link will expire in ${expiresInMinutes} minutes. If it expires, you can always request a new reset link.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 28px 18px 28px;">
              <p style="margin: 0; font-size: 12px; line-height: 1.6; color: rgba(255,255,255,0.65);">
                Or copy and paste this URL into your browser:<br/>
                <span style="word-break: break-all; color: rgba(255,255,255,0.85); font-size: 11px;">${safeUrl}</span>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 28px 24px 28px;">
              <p style="margin: 0; font-size: 11px; line-height: 1.5; color: rgba(255,255,255,0.5);">
                If you didn’t request this, you can safely ignore this email — your password will stay the same.
              </p>
            </td>
          </tr>
        </table>
      </div>
      `,
    });
  }
}
