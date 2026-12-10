// Endpoint health check untuk platform (SnapDeploy/Dokploy).
// Harus selalu balas 200 OK agar container dianggap sehat.
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("ok", {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
