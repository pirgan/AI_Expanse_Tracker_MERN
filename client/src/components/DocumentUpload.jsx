import { useState } from "react";

// API base URL
const API_BASE_URL = "http://localhost:5000/documents";

// Component for uploading bank statement PDFs
const DocumentUpload = ({ onUploadSuccess }) => {
  // Selected PDF file
  const [file, setFile] = useState(null);
  // Upload/processing state
  const [uploading, setUploading] = useState(false);
  // Success message to display
  const [message, setMessage] = useState("");
  // Error message to display
  const [error, setError] = useState("");

  // Handle file removal
  const handleRemoveFile = () => {
    setFile(null);
    setError("");
    setMessage("");
    // Reset file input
    const fileInput = document.getElementById("pdf-upload");
    if (fileInput) fileInput.value = "";
  };

  // Handle file selection
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.type !== "application/pdf") {
        setError("Please select a PDF file");
        setFile(null);
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB");
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setError("");
      setMessage("");
    }
  };

  // Handle file upload
  const handleUpload = async () => {
    if (!file) {
      setError("Please select a file first");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        // Check if response is JSON
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          // Use the message field if available, otherwise use error field
          const errorMessage = errorData.message || errorData.error || "Failed to upload file";
          console.error("Server error response:", errorData);
          throw new Error(errorMessage);
        } else {
          // If not JSON, it's likely an HTML error page
          const errorText = await response.text();
          console.error("Non-JSON error response:", errorText.substring(0, 200));
          throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }
      }

      const data = await response.json();
      setMessage(data.message || `Successfully extracted ${data.transactionCount} transactions`);
      setFile(null);
      
      // Reset file input
      const fileInput = document.getElementById("pdf-upload");
      if (fileInput) fileInput.value = "";

      // Notify parent component of successful upload
      if (onUploadSuccess) {
        onUploadSuccess(data);
      }
    } catch (error) {
      console.error("Upload error:", error);
      // Display more detailed error message
      const errorMessage = error.message || "Failed to upload file. Please try again.";
      setError(errorMessage);
      console.error("Full error details:", error);
      // Don't clear file on error - let user remove it manually or try again
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="document-upload">
      <h2>Upload Bank Statement</h2>
      <p className="upload-description">
        Upload a PDF bank statement to automatically extract and categorize transactions
      </p>
      
      <div className="upload-section">
        <div className="file-input-wrapper">
          <input
            type="file"
            id="pdf-upload"
            accept=".pdf"
            onChange={handleFileChange}
            disabled={uploading}
            className="file-input"
          />
          <label htmlFor="pdf-upload" className="file-label">
            {file ? file.name : "Choose PDF File"}
          </label>
        </div>

        {file && (
          <div className="file-actions">
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="upload-btn"
            >
              {uploading ? "Processing..." : "Upload & Extract"}
            </button>
            <button
              onClick={handleRemoveFile}
              disabled={uploading}
              className="remove-file-btn"
              title="Remove file"
            >
              ✕ Remove
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="upload-message error">
          {error}
        </div>
      )}

      {message && (
        <div className="upload-message success">
          {message}
        </div>
      )}

      {uploading && (
        <div className="upload-progress">
          <p>Extracting transactions from PDF... This may take a moment.</p>
        </div>
      )}
    </div>
  );
};

export default DocumentUpload;

