import { isIP } from "node:net";
import nodemailer from "nodemailer";
import type { Settings } from "../generated/prisma/client";
import { resolveAllowedAddress } from "./allowed-address";
import { updateSettings } from "./data/settings";
import { AppError } from "./i18n/app-error";
import { providerAccessToken } from "./mail-oauth";
import { encryptMailSecret, readMailSecret } from "./mail-secrets";

/** Content of an email; without HTML only text is sent. */
interface Message {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Sends with the stored delivery method and confirms that the provider accepted the message.
 * Without `to` the email goes to the recipient from the settings (reports, warnings); emails to
 * individual users, such as for resetting a password, name their recipient themselves.
 */
export async function sendMail(
  settings: Settings,
  subject: string,
  text: string,
  html?: string,
  to = settings.mailTo,
) {
  const message = { to, subject, text, html };
  switch (settings.mailProvider) {
    case "smtp":
      return sendSmtp(settings, message);
    case "google":
      return sendGmail(settings, message);
    case "microsoft-user":
      return sendGraph(settings, message);
    default:
      throw new AppError("mailError.unknownProvider");
  }
}

/**
 * Checked address of the SMTP server. Unless it is an allowed internal target, only public
 * addresses are accepted; otherwise the permission for the mail settings could be used to scan the
 * internal network.
 */
async function resolveSmtpAddress({ smtpHost, smtpPort }: Settings) {
  try {
    return await resolveAllowedAddress({
      hostname: smtpHost.toLowerCase().replace(/\.$/, ""),
      port: smtpPort,
    });
  } catch (error) {
    if (error instanceof AppError && error.key === "certificate.addressNotAllowed")
      throw new AppError("mailError.smtpAddressNotAllowed");
    throw error instanceof AppError ? error : mailFailure(error);
  }
}

/** Sends over SMTP and confirms that at least one recipient was accepted. */
async function sendSmtp(settings: Settings, { to, subject, text, html }: Message) {
  if (!settings.smtpHost || !settings.mailFrom || !to) throw new AppError("mailError.smtpMissing");
  if (settings.smtpPort === 587 && settings.smtpSecure) throw new AppError("mailError.smtpPort587");
  const transport = nodemailer.createTransport({
    host: await resolveSmtpAddress(settings),
    port: settings.smtpPort,
    secure: settings.smtpSecure,
    requireTLS: !settings.smtpSecure,
    // The connection goes to the checked IP; the certificate must still match the hostname.
    tls: isIP(settings.smtpHost) ? undefined : { servername: settings.smtpHost },
    auth: settings.smtpUser
      ? { user: settings.smtpUser, pass: readMailSecret("smtpPassword", settings) }
      : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  try {
    const result = await transport.sendMail({
      from: settings.mailFrom,
      to,
      subject,
      text,
      html,
    });
    if (!result.accepted?.length) throw Object.assign(new Error(), { code: "EENVELOPE" });
  } catch (error) {
    throw mailFailure(error, settings.smtpHost);
  } finally {
    transport.close();
  }
}

/** Gmail API: the message is created locally as MIME and passed on base64url-encoded. */
async function sendGmail(settings: Settings, { to, subject, text, html }: Message) {
  const from = settings.mailFrom || settings.googleAccount;
  if (!from || !to) throw new AppError("mailError.googleMissing");
  const accessToken = await accessTokenFor(settings);
  const composer = nodemailer.createTransport({ streamTransport: true, buffer: true });
  const { message } = await composer.sendMail({ from, to, subject, text, html });
  await callApi(
    "Gmail",
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    accessToken,
    { raw: (message as Buffer).toString("base64url") },
  );
}

/** Microsoft Graph sendMail on behalf of the connected account. */
async function sendGraph(settings: Settings, { to, subject, text, html }: Message) {
  if (!to) throw new AppError("mailError.microsoftMissing");
  const accessToken = await accessTokenFor(settings);
  // A different sender needs "Send as" permission for that mailbox.
  const sendAs =
    settings.mailFrom &&
    settings.mailFrom.toLowerCase() !== settings.microsoftAccount.toLowerCase();
  await callApi("Microsoft Graph", "https://graph.microsoft.com/v1.0/me/sendMail", accessToken, {
    message: {
      subject,
      body: html ? { contentType: "HTML", content: html } : { contentType: "Text", content: text },
      toRecipients: [{ emailAddress: { address: to } }],
      ...(sendAs ? { from: { emailAddress: { address: settings.mailFrom } } } : {}),
    },
    saveToSentItems: true,
  });
}

/**
 * Gets an access token and stores a refresh token rotated by the provider. Provider errors are
 * already translatable `MailProviderError`s and are passed on unchanged.
 */
async function accessTokenFor(settings: Settings) {
  const { accessToken, refreshToken } = await providerAccessToken(settings);
  const field = settings.mailProvider === "google" ? "googleRefreshToken" : "microsoftRefreshToken";
  if (refreshToken && refreshToken !== readMailSecret(field, settings))
    await updateSettings({ [field]: encryptMailSecret(field, refreshToken, settings) });
  return accessToken;
}

/** Calls a mail API; response contents are only used as a checked error code. */
async function callApi(vendor: string, url: string, accessToken: string, body: unknown) {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AppError("mailError.apiUnreachable", { vendor });
  }
  if (response.ok) return;
  const json = (await response.json().catch(() => ({}))) as {
    error?: { code?: unknown; status?: unknown };
  };
  throw apiFailure(vendor, response.status, json.error?.code ?? json.error?.status);
}

/** Explains HTTP errors of the mail APIs without passing response texts to the browser. */
export function apiFailure(vendor: string, status: number, code?: unknown) {
  const detail =
    typeof code === "string" && /^[A-Za-z0-9_.]{1,64}$/.test(code)
      ? ` (${code})`
      : ` (HTTP ${status})`;
  const params = { vendor, detail };
  if (status === 401) return new AppError("mailError.api401", params);
  if (status === 403) return new AppError("mailError.api403", params);
  if (status === 404) return new AppError("mailError.api404", params);
  if (status === 429) return new AppError("mailError.api429", params);
  if (status === 400) return new AppError("mailError.api400", params);
  return new AppError("mailError.apiOther", params);
}

/** Explain error codes without passing SMTP responses that contain credentials to the browser. */
export function mailFailure(error: unknown, smtpHost = "") {
  const { code, responseCode } = (error ?? {}) as { code?: string; responseCode?: number };
  const authFailed = code === "EAUTH" || responseCode === 535;
  if (authFailed && smtpHost.toLowerCase() === "smtp-mail.outlook.com")
    return new AppError("mailError.smtpOutlook");
  if (authFailed) return new AppError("mailError.smtpAuth");
  if (code === "ETIMEDOUT") return new AppError("mailError.smtpTimeout");
  if (code === "EDNS" || code === "ENOTFOUND" || code === "EAI_AGAIN")
    return new AppError("mailError.smtpDns");
  if (code === "ECONNECTION" || code === "ECONNREFUSED")
    return new AppError("mailError.smtpConnection");
  if (code === "ESOCKET" || code === "ETLS") return new AppError("mailError.smtpTls");
  if (code === "EENVELOPE") return new AppError("mailError.smtpEnvelope");
  if (code === "EMESSAGE" || (responseCode && responseCode >= 400))
    return new AppError("mailError.smtpMessage");
  return new AppError("mailError.smtpOther");
}
