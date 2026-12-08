import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-[60vh] max-w-xl place-items-center px-4 text-center">
      <div>
        <h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-3 text-muted">Alamat yang kamu buka tidak ada, atau laporan tersebut tidak ditampilkan untuk publik.</p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-field bg-primary px-5 py-2.5 font-semibold text-on-primary hover:bg-primary-hover"
        >
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
