import { revalidateTag } from "next/cache";

// [DEV-ONLY] remove in Prompt 5a
export async function POST(request: Request) {
  if (process.env.ENABLE_DEV_ROUTES !== "1" || process.env.VERCEL) {
    return new Response(null, { status: 404 });
  }

  const tag = new URL(request.url).searchParams.get("tag");
  if (!tag) {
    return Response.json({ error: "Missing tag." }, { status: 400 });
  }
  if (tag.length > 256) {
    return Response.json({ error: "Tag is too long." }, { status: 400 });
  }

  revalidateTag(tag, { expire: 0 });
  return Response.json({ ok: true });
}
