import webPush from "npm:web-push@3.6.7";

type VapidKeys = { publicKey: string; privateKey: string };
type Job = {
  id: string;
  attempt: number;
  message_id: string | null;
  bonus_key?: "january_pushups" | null;
  challenge_id: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
};
type DeliveryStatus = "sent" | "gone" | "invalid" | "retry";

const contact = "https://philip1904.github.io/gubbtrim/";
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

function supportedEndpoint(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname;
    return url.protocol === "https:" && !url.port && !url.username && !url.password &&
      !url.hash && url.pathname.length > 1 && (
        host === "fcm.googleapis.com" ||
        /^(?:[a-z0-9-]+\.)?push\.services\.mozilla\.com$/.test(host) ||
        /^[a-z0-9-]+\.push\.apple\.com$/.test(host) ||
        /^(?:[a-z0-9-]+\.)?notify\.windows\.com$/.test(host)
      );
  } catch {
    return false;
  }
}

async function database<T>(token: string, action: string, payload: object = {}): Promise<T> {
  const response = await fetch(supabaseUrl + "/rest/v1/rpc/gubbtrim_chat_push_worker", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceKey!,
      Authorization: "Bearer " + serviceKey,
    },
    body: JSON.stringify({ p_action: action, p_token: token, p_payload: payload }),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? "unauthorized" : "database");
  return response.json();
}

async function deliver(job: Job, keys: VapidKeys): Promise<DeliveryStatus> {
  if (!supportedEndpoint(job.endpoint)) return "invalid";
  let request;
  try {
    const payload = JSON.stringify({
      challenge_id: job.challenge_id,
      test: job.message_id === null && !job.bonus_key,
      bonus: job.bonus_key,
    });
    request = webPush.generateRequestDetails({ endpoint: job.endpoint, keys: job.keys }, payload, {
      TTL: 300,
      urgency: "normal",
      topic: job.bonus_key ?? job.message_id?.replaceAll("-", "") ?? "gubbtrim-test",
      vapidDetails: { subject: contact, publicKey: keys.publicKey, privateKey: keys.privateKey },
    });
  } catch {
    return "invalid";
  }
  try {
    const headers = new Headers(request.headers as HeadersInit);
    headers.delete("Content-Length");
    const response = await fetch(job.endpoint, {
      method: "POST",
      headers,
      body: request.body ? new Uint8Array(request.body) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(7500),
    });
    await response.body?.cancel();
    if (response.ok) return "sent";
    if (response.status === 404 || response.status === 410) return "gone";
    if (response.status === 400 || response.status === 413) return "invalid";
    return "retry";
  } catch {
    return "retry";
  }
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const ticket = request.headers.get("X-Gubbtrim-Push-Ticket");
  if (!ticket || !/^[a-f0-9]{64}$/.test(ticket)) return new Response(null, { status: 403 });
  if (!supabaseUrl || !serviceKey) return new Response(null, { status: 503 });
  try {
    const { token, test_subscription } = await database<{ token: string; test_subscription: string | null }>(ticket, "authorize");
    let { keys } = await database<{ keys: VapidKeys | null }>(token, "keys");
    if (!keys) {
      ({ keys } = await database<{ keys: VapidKeys }>(token, "keys", { keys: webPush.generateVAPIDKeys() }));
    }
    if (test_subscription) {
      const { job } = await database<{ job: Job | null }>(token, "test", { subscription_id: test_subscription });
      if (!job) return new Response(null, { status: 404 });
      return Response.json({ result: await deliver(job, keys!) });
    }
    const { jobs } = await database<{ jobs: Job[] }>(token, "claim");
    if (jobs.length === 0) return new Response(null, { status: 204 });
    const results = await Promise.all(jobs.map(async (job) => ({
      id: job.id, attempt: job.attempt, status: await deliver(job, keys!),
    })));
    await database(token, "finish", { results });
    return Response.json({ accepted: results.filter((r) => r.status === "sent").length });
  } catch (error) {
    if (error instanceof Error && error.message === "unauthorized") return new Response(null, { status: 403 });
    return new Response(null, { status: 503 });
  }
});
