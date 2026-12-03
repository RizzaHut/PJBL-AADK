"use client";

import {
  useId,
  useRef,
  type ChangeEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type TextareaHTMLAttributes,
} from "react";

type DashedInputBaseProps = {
  label?: string;
  error?: string;
  hint?: string;
  className?: string;
};

type DashedInputProps = DashedInputBaseProps &
  (
    | ({
        type?: "text" | "email" | "password" | "number" | "date" | "url";
      } & InputHTMLAttributes<HTMLInputElement>)
    | ({ type: "textarea" } & TextareaHTMLAttributes<HTMLTextAreaElement>)
  );

const inputClassName =
  "w-full rounded-[4px] border-2 border-dashed border-[#808080] bg-white px-3 py-2 font-[var(--font-outfit)] text-[0.8125rem] text-[#0b0b0b] outline-none transition-colors hover:border-[#0a3d8a] focus-visible:border-[#0a3d8a] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0a3d8a] user-invalid:border-[#cc3300]";

export function DashedInput({
  label,
  error,
  hint,
  className = "",
  type = "text",
  id: propId,
  ...rest
}: DashedInputProps) {
  const generatedId = useId();
  const id = propId ?? generatedId;
  const hasError = Boolean(error);

  return (
    <div className={`flex flex-col gap-1 ${className}`.trim()}>
      {label && (
        <label
          htmlFor={id}
          className="font-[var(--font-outfit)] text-[0.8125rem] font-bold text-[#0b0b0b]"
        >
          {label}
        </label>
      )}

      {type === "textarea" ? (
        <textarea
          id={id}
          className={`${inputClassName} min-h-32 max-h-96 resize-y [field-sizing:content] ${
            hasError ? "border-[#cc3300]" : ""
          }`}
          aria-invalid={hasError}
          aria-describedby={
            [error ? `${id}-error` : "", hint ? `${id}-hint` : ""]
              .filter(Boolean)
              .join(" ") || undefined
          }
          {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <input
          id={id}
          type={type}
          className={`${inputClassName} ${
            hasError ? "border-[#cc3300]" : ""
          }`}
          aria-invalid={hasError}
          aria-describedby={
            [error ? `${id}-error` : "", hint ? `${id}-hint` : ""]
              .filter(Boolean)
              .join(" ") || undefined
          }
          {...(rest as InputHTMLAttributes<HTMLInputElement>)}
        />
      )}

      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-[#808080]">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={`${id}-error`}
          className="text-xs font-semibold text-[#cc3300]"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}

type DashedUploadBoxBaseProps = {
  onUpload: (files: File[]) => void;
  label?: string;
  accept?: string;
  className?: string;
};

type DashedUploadBoxProps =
  | (DashedUploadBoxBaseProps & {
      mode?: "single";
      previewUrls?: [string] | [];
      maxFiles?: never;
    })
  | (DashedUploadBoxBaseProps & {
      mode: "multi";
      previewUrls?: string[];
      maxFiles?: number;
    });

function CameraIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="h-10 w-10 shrink-0"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className="h-7 w-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 4.5v15m7.5-7.5h-15"
      />
    </svg>
  );
}

export function DashedUploadBox({
  onUpload,
  label = "Upload Foto",
  accept = "image/*",
  mode = "single",
  previewUrls = [],
  maxFiles,
  className = "",
}: DashedUploadBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const labelId = useId();
  const isMulti = mode === "multi";
  const isAtMax =
    isMulti && maxFiles !== undefined && previewUrls.length >= maxFiles;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 0) {
      onUpload(files);
      event.target.value = "";
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  }

  if (!isMulti) {
    const preview = (previewUrls as string[])[0];

    return (
      <div className={`flex flex-col gap-2 ${className}`.trim()}>
        <span id={labelId} className="sr-only">
          {label}
        </span>

        <div
          role="button"
          tabIndex={0}
          aria-labelledby={labelId}
          className="flex aspect-square w-36 cursor-pointer items-center justify-center overflow-hidden rounded-[4px] border-2 border-dashed border-[#808080] transition-colors hover:border-[#0a3d8a] hover:outline-2 hover:outline-offset-1 hover:outline-[#0a3d8a] focus-visible:border-[#0a3d8a] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0a3d8a]"
          onClick={() => inputRef.current?.click()}
          onKeyDown={handleKeyDown}
        >
          {preview ? (
            <img
              src={preview}
              alt="Preview foto profil"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 p-4 text-center text-[#808080]">
              <CameraIcon />
              <span className="font-[var(--font-outfit)] text-xs leading-[1.4]">
                {label}
              </span>
            </div>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={false}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={handleChange}
        />
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-2 ${className}`.trim()}>
      <p className="font-[var(--font-outfit)] text-[0.8125rem] font-bold text-[#0b0b0b]">
        {label}
      </p>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2">
        {previewUrls.map((url, index) => (
          <div
            key={url}
            className="aspect-square overflow-hidden rounded-[4px] border border-[#d4d0c8]"
          >
            <img
              src={url}
              alt={`Foto ${index + 1}`}
              className="h-full w-full object-cover"
            />
          </div>
        ))}

        {!isAtMax && (
          <div
            role="button"
            tabIndex={0}
            aria-label="Tambah foto"
            className="flex aspect-square min-h-24 cursor-pointer items-center justify-center rounded-[4px] border-2 border-dashed border-[#808080] text-[#808080] transition-colors hover:border-[#0a3d8a] hover:text-[#0a3d8a] hover:outline-2 hover:outline-offset-1 hover:outline-[#0a3d8a] focus-visible:border-[#0a3d8a] focus-visible:text-[#0a3d8a] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0a3d8a]"
            onClick={() => inputRef.current?.click()}
            onKeyDown={handleKeyDown}
          >
            <PlusIcon />
          </div>
        )}
      </div>

      {maxFiles && (
        <p
          className="font-['Outfit',sans-serif] text-xs text-[#808080]"
          aria-live="polite"
        >
          {previewUrls.length} / {maxFiles} foto
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={handleChange}
      />
    </div>
  );
}
