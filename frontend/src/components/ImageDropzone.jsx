import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';

const DEFAULT_ACCEPT = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

/**
 * Reusable drag-and-drop image uploader.
 *
 * Props:
 *   - value:        current image URL (controlled). Shown as preview.
 *   - onChange:     (url: string | null) => void, fired after a successful upload or clear.
 *   - upload:       async (FormData) => { data: { url: string } } — the API call to invoke.
 *   - fieldName:    multipart field name the backend expects (e.g. "image", "avatar").
 *   - maxSizeMB:    client-side size guard. Defaults to 2.
 *   - shape:        "square" (default) or "circle" — preview style.
 *   - hint:         optional helper text under the dropzone.
 */
export default function ImageDropzone({
  value,
  onChange,
  upload,
  fieldName = 'image',
  maxSizeMB = 2,
  shape = 'square',
  hint,
}) {
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback(
    async (accepted, rejected) => {
      if (rejected?.length) {
        const reason = rejected[0].errors?.[0];
        if (reason?.code === 'file-too-large') {
          toast.error(`Image must be ≤ ${maxSizeMB} MB`);
        } else if (reason?.code === 'file-invalid-type') {
          toast.error('Only JPG, PNG, or WEBP images allowed');
        } else {
          toast.error(reason?.message || 'File rejected');
        }
        return;
      }
      const file = accepted?.[0];
      if (!file) return;

      const formData = new FormData();
      formData.append(fieldName, file);

      setUploading(true);
      try {
        const res = await upload(formData);
        const url = res?.data?.url;
        if (!url) throw new Error('Server did not return an image URL');
        onChange(url);
        toast.success('Image uploaded');
      } catch (err) {
        toast.error(err.response?.data?.error || err.message || 'Upload failed');
      } finally {
        setUploading(false);
      }
    },
    [upload, onChange, fieldName, maxSizeMB]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: DEFAULT_ACCEPT,
    multiple: false,
    maxSize: maxSizeMB * 1024 * 1024,
    disabled: uploading,
  });

  const previewClass =
    shape === 'circle'
      ? 'w-24 h-24 rounded-full'
      : 'w-32 h-32 rounded-lg';

  return (
    <div className="flex items-start gap-4">
      {value && (
        <div className={`${previewClass} overflow-hidden bg-gray-100 dark:bg-gray-800 shrink-0 border border-gray-200 dark:border-gray-700`}>
          <img src={value} alt="" className="w-full h-full object-cover" />
        </div>
      )}
      <div className="flex-1">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-airport-navy bg-airport-navy/5 dark:border-airport-gold dark:bg-airport-gold/10'
              : 'border-gray-300 dark:border-gray-600 hover:border-airport-navy dark:hover:border-airport-gold'
          } ${uploading ? 'opacity-60 cursor-wait' : ''}`}
        >
          <input {...getInputProps()} />
          <div className="text-2xl mb-1">📷</div>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {uploading
              ? 'Uploading…'
              : isDragActive
              ? 'Drop the image here'
              : 'Drag & drop an image, or click to browse'}
          </p>
          <p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP · max {maxSizeMB} MB</p>
        </div>
        {hint && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">{hint}</p>}
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 mt-1.5"
          >
            Remove image
          </button>
        )}
      </div>
    </div>
  );
}
