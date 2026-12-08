export default function PhotoGrid({ photos, label }: { photos: { path: string; url: string }[]; label: string }) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {photos.map((p, i) => (
        <li key={p.path}>
          <a href={p.url} target="_blank" rel="noopener noreferrer">
            <img
              src={p.url}
              alt={`${label} ${i + 1}`}
              loading="lazy"
              className="aspect-square w-full rounded-field border border-line object-cover"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
