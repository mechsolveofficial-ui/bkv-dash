import React, { useRef, useState } from 'react';
import { UploadCloud, AlertCircle } from 'lucide-react';
import { ImportedData } from '../types';

interface FileUploaderProps {
  onFileLoaded: (data: ImportedData) => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({ onFileLoaded }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    if (file.type !== "application/json" && !file.name.endsWith(".json")) {
      setError("لطفاً یک فایل JSON معتبر انتخاب کنید");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        onFileLoaded(json);
        setError(null);
      } catch (err) {
        setError("خطا در خواندن فایل JSON");
      }
    };
    reader.readAsText(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="w-full">
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-xl p-5 text-center transition-all cursor-pointer group
          ${isDragging 
            ? "border-amber-500 bg-amber-500/10" 
            : "border-slate-700 hover:border-amber-500/50 bg-slate-900/40 hover:bg-slate-900/70"
          }
        `}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleChange}
          accept=".json"
          className="hidden"
        />
        
        <div className="flex flex-col items-center gap-2.5">
          <div className={`p-3 rounded-full transition-colors ${isDragging ? "bg-amber-500/20 text-amber-500" : "bg-slate-800 text-slate-400 group-hover:text-amber-400 group-hover:bg-amber-500/10"}`}>
            {error ? <AlertCircle className="w-6 h-6 text-rose-500" /> : <UploadCloud className="w-6 h-6" />}
          </div>
          
          <div className="space-y-1">
            <h4 className="text-slate-200 font-medium text-sm">
              {error ? <span className="text-rose-400">{error}</span> : "آپلود فایل market_data.json"}
            </h4>
            <p className="text-slate-500 text-[11px] font-mono">
              برای بارگذاری دستی، فایل JSON را اینجا رها کنید
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FileUploader;
