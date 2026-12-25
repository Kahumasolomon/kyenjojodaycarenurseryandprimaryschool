export default function ProfileCard({ profile }: { profile: any }) {
  const initials = profile.name.split(" ").filter(Boolean).slice(0, 2).map((p: string) => p[0]?.toUpperCase() ?? "").join("");
  
  return (
    <article className="rounded-lg border border-primary/20 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        {profile.photoPath ? (
          <img src={profile.photoPath} alt={profile.name} className="h-12 w-12 shrink-0 rounded-full object-cover" />
        ) : (
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-white font-semibold">{initials}</div>
        )}
        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold text-primary">{profile.name}</h3>
          <p className="break-words text-xs text-gray-600">{profile.title}</p>
          {profile.isPlaceholder && (
            <span className="mt-1 inline-block rounded bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-dark">
              Placeholder — to be updated
            </span>
          )}
        </div>
      </div>
      <p className="mt-3 break-words text-xs leading-5 text-gray-700 line-clamp-3">{profile.bio}</p>
    </article>
  );
}