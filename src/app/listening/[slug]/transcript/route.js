import listeningTests, { getListeningTest } from "@/data/listeningTests";
import { extractListeningTranscript } from "@/lib/listening/extract-listening.mjs";
import { readListeningHtml } from "@/lib/listening/load-listening";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return listeningTests.map(({ slug }) => ({ slug }));
}

export async function GET(_request, { params }) {
  const { slug } = await params;
  const test = getListeningTest(slug);
  const parts = test ? extractListeningTranscript(await readListeningHtml(test)) : null;
  if (!parts) return Response.json({ parts: [] }, { status: 404 });
  return Response.json({ parts }, { headers: { "Cache-Control": "public, max-age=3600" } });
}
