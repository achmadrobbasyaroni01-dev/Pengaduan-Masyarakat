import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { fetchReportRows, resolveRange, toCsv } from "@/lib/data/report";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  const url = new URL(request.url);
  const { dari, sampai } = resolveRange(url.searchParams.get("dari") ?? undefined, url.searchParams.get("sampai") ?? undefined);
  const rows = await fetchReportRows(dari, sampai);

  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-pengaduan-${dari}-sampai-${sampai}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
