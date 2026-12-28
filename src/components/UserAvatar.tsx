"use client";

import { getProfilePhotoDisplayUrl } from "@/lib/profile-photo-url";

type UserAvatarProps = {
  name: string;
  role: string;
  photoUrl?: string | null;
  size?: number;
  className?: string;
};

export default function UserAvatar({ name, role, photoUrl, size = 44, className = "" }: UserAvatarProps) {
  const isAdmin = role === "ADMIN";
  const imageUrl = isAdmin ? "/logo.png" : getProfilePhotoDisplayUrl(photoUrl) || "/logo.png";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white shadow-sm ${className}`}
      style={{ width: size, height: size }}
      title={name}
    >
      <img
        src={imageUrl}
        alt={isAdmin ? "School logo" : name + " profile picture"}
        className={`h-full w-full ${isAdmin || !photoUrl ? "object-contain p-1" : "object-cover"}`}
      />
    </span>
  );
}
