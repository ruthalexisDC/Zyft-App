import { useState } from "react";

const ImageUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];

    console.log("File name:", selectedFile?.name);
    console.log("File type:", selectedFile?.type);
    console.log("File size:", selectedFile?.size);
    console.log("Is File object:", selectedFile instanceof File);

    setFile(selectedFile || null);
  };

  const handleUpload = async () => {
    if (!file) {
      console.error("Please select an image first.");
      return;
    }

    setUploading(true);

    const formData = new FormData();
    formData.append("photo", file);

    console.log("File state:", file);
    console.log("FormData photo:", formData.get("photo"));
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/users/avatar`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: formData,
        },
      );

      const data = await response.json();

      console.log("IMAGE UPLOAD COMPONENT REQUEST");
      console.log("URL:", `${import.meta.env.VITE_API_URL}/users/avatar`);
      console.log("Body is FormData:", formData instanceof FormData);
      console.log("Photo is File:", formData.get("photo") instanceof File);

      if (!response.ok) {
        throw new Error(data.message || "Avatar upload failed");
      }

      const avatarUrl = data.data.avatar;

      if (!avatarUrl) {
        throw new Error("Avatar URL was not returned.");
      }

      setImageUrl(avatarUrl);

      onUploadSuccess?.(avatarUrl);

      console.log("Avatar uploaded successfully.");
    } catch (error) {
      console.error("Avatar upload failed:", error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
      />

      <button
        type="button"
        onClick={handleUpload}
        disabled={!file || uploading}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
      >
        {uploading ? "Uploading..." : "Upload Image"}
      </button>

      {imageUrl && (
        <div className="mt-4">
          <img
            src={imageUrl}
            alt="Uploaded"
            className="w-32 h-32 object-cover rounded-lg"
          />
          <p className="text-xs text-gray-500 mt-1 break-all">{imageUrl}</p>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;
