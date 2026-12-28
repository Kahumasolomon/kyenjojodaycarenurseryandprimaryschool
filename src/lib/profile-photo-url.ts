export function getProfilePhotoDisplayUrl(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) return null;
  if (photoUrl.startsWith("/api/profile/photo/file?")) return photoUrl;
  try {
    const url = new URL(photoUrl, "https://school.invalid");
    if (url.pathname === "/api/profile/photo/file") return `/api/profile/photo/file${url.search}`;
    if (url.protocol === "https:" && url.hostname.endsWith(".blob.vercel-storage.com")) {
      const pathname = decodeURIComponent(url.pathname.replace(/^\\/+/, ""));
      if (!pathname.startsWith("profile-photos/") || pathname.split("/").some((part) => part === "." || part === "..")) return null;
      return `/api/profile/photo/file?pathname=${encodeURIComponent(pathname)}`;
    }
    return photoUrl;
  } catch {
    return null;
  }
}
