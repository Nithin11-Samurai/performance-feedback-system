import { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import * as userService from '../services/userService';
import { useToast } from '../context/ToastContext';

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api$/, '');

function resolveAvatarSrc(avatarUrl) {
  if (!avatarUrl) return null;
  // Uploaded avatars are relative (/uploads/avatars/...); externally-set
  // avatar URLs (legacy self-service via updateUser) may already be absolute.
  return avatarUrl.startsWith('http') ? avatarUrl : `${API_ORIGIN}${avatarUrl}`;
}

/**
 * Circular avatar with an upload overlay. Works for both "edit my own
 * photo" (Profile page) and "HR sets an employee's photo" (Admin Employees)
 * — permission is enforced server-side either way (self or Admin).
 */
export default function AvatarUpload({ userId, firstName, lastName, avatarUrl, onUploaded, size = 80 }) {
  const { showToast } = useToast();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const updated = await userService.uploadAvatar(userId, file);
      showToast('Profile picture updated');
      onUploaded?.(updated);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to upload profile picture.', 'error');
      setPreview(null);
    } finally {
      setUploading(false);
    }
  }

  const src = preview || resolveAvatarSrc(avatarUrl);

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      {src ? (
        <img src={src} alt={`${firstName} ${lastName}`} className="h-full w-full rounded-full object-cover" />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700 dark:bg-primary-900 dark:text-primary-100"
          style={{ fontSize: size * 0.35 }}
        >
          {firstName?.[0]}
          {lastName?.[0]}
        </div>
      )}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        aria-label="Change profile picture"
        className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-primary-600 text-white shadow-card hover:bg-primary-700 disabled:opacity-60"
      >
        {uploading ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
