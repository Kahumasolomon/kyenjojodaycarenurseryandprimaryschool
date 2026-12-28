export function getProfilePhotoDisplayUrl(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) return null;
  if (photoUrl.startsWith("/api/profile/photo/file?")) return photoUrl;
  try {
    const url = new URL(photoUrl, "https://school.invalid");
    if (url.pathname === "/api/profile/photo/file") return `/api/profile/photo/file${url.search}`;
    if (url.protocol === "https:" && url.hostname.endsWith(".blob.vercel-storage.com")) {
      const rawPath = url.pathname.startsWith("/") ? url.pathname.slice(1) : url.pathname;
      const pathname = decodeURIComponent(rawPath);
      const parts = pathname.split("/");
      if (parts.length !== 3 || parts[0] !== "profile-photos" || !parts[1] || !parts[2] ||
        parts.some((part) => part === "." || part === ".." || part.includes(String.fromCharCode(92)))) return null;
      return `/api/profile/photo/file?pathname=${encodeURIComponent(pathname)}`;
    }
    return photoUrl;
  } catch {
    return null;
  }
}
