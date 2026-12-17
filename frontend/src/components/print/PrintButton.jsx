import React from "react";
import { Printer } from "lucide-react";

const PrintButton = ({
  disabled = false,
  label = "Print Invoice",
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick || (() => window.print())}
      disabled={disabled}
      className="
        inline-flex items-center justify-center gap-2
        px-5 py-2.5
        rounded-lg
        bg-blue-600 text-white
        text-sm font-semibold
        shadow-sm
        transition-all duration-200
        hover:bg-blue-700 hover:shadow-md
        active:scale-95
        disabled:bg-gray-400
        disabled:cursor-not-allowed
        disabled:shadow-none
      "
    >
      <Printer size={18} />
      {label}
    </button>
  );
};

export default PrintButton;
