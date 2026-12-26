/**
 * [বাংলা নোট] SMS প্রোভাইডার অ্যাডাপ্টার (`console` ডেভ/টেস্ট মোড অথবা `http` আসল গেটওয়ে)।
 */

export interface SmsSendResult {
  ok: boolean;
  providerRef?: string;
  error?: string;
}

export interface SmsProvider {
  name: string;
  send(to: string, message: string): Promise<SmsSendResult>;
}

class ConsoleSmsProvider implements SmsProvider {
  name = "console";
  async send(to: string, message: string): Promise<SmsSendResult> {
    const ref = `dev-${Date.now()}`;
    console.info(`\n[SMS:CONSOLE] To: ${to}\n[SMS:CONSOLE] Message: ${message}\n[SMS:CONSOLE] Ref: ${ref}\n`);
    return { ok: true, providerRef: ref };
  }
}

class HttpSmsProvider implements SmsProvider {
  name = "http";
  async send(to: string, message: string): Promise<SmsSendResult> {
    const endpoint = process.env.SMS_HTTP_ENDPOINT;
    const apiKey = process.env.SMS_HTTP_API_KEY ?? "";
    const senderId = process.env.SMS_HTTP_SENDER_ID ?? "";
    const method = (process.env.SMS_HTTP_METHOD ?? "POST").toUpperCase();
    const template = process.env.SMS_HTTP_BODY_TEMPLATE;

    if (!endpoint) {
      return { ok: false, error: "SMS_HTTP_ENDPOINT is not configured" };
    }

    let body: string;
    if (template && template.trim().length > 0) {
      body = template
        .replaceAll("{{to}}", to)
        .replaceAll("{{message}}", message.replace(/"/g, '\\"'))
        .replaceAll("{{senderId}}", senderId);
    } else {
      body = JSON.stringify({ to, message, sender_id: senderId });
    }

    try {
      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { Authorization: `Bearer ${apiKey}`, "x-api-key": apiKey } : {}),
        },
        body: method === "GET" ? undefined : body,
        signal: AbortSignal.timeout(10000),
      });
      const text = await res.text();
      if (!res.ok) {
        return { ok: false, error: `HTTP ${res.status}: ${text.slice(0, 200)}` };
      }
      return { ok: true, providerRef: text.slice(0, 120) || `http-${Date.now()}` };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Unknown SMS error",
      };
    }
  }
}

export function getSmsProvider(): SmsProvider {
  const configured = (process.env.SMS_PROVIDER ?? "console").toLowerCase();
  if (configured === "http") {
    return new HttpSmsProvider();
  }
  return new ConsoleSmsProvider();
}
