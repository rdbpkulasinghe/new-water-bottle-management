import { useEffect, useState } from "react";
import { CalendarDays, Pencil, Settings, Save, Loader2 } from "lucide-react";

import {
  getBatchNumberSettings,
  updateBatchNumberSettings,
} from "../../api/batchNumberSettingsApi";

import {
  getDistributionSettings,
  updateDistributionSettings,
} from "../../api/distributionSettingsApi";

export default function BatchNumberSettings() {
  const [batchMode, setBatchMode] = useState("DATE");
  const [savedMode, setSavedMode] = useState("DATE");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [distributionMode, setDistributionMode] = useState("FIFO");
  const [savedDistributionMode, setSavedDistributionMode] = useState("FIFO");

  // Load settings from MySQL
  // Load settings from MySQL
  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);

        // Production Batch Settings
        const response = await getBatchNumberSettings();

        const mode = response.data.batch_mode || "DATE";

        setBatchMode(mode);
        setSavedMode(mode);

        // Distribution Batch Settings
        const distributionResponse = await getDistributionSettings();

        const distributionMode =
          distributionResponse.data.batch_selection_mode || "FIFO";

        setDistributionMode(distributionMode);
        setSavedDistributionMode(distributionMode);
      } catch (err) {
        console.error("Load batch settings error:", err);
        setError("Failed to load batch settings.");
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);
  // Save settings to MySQL
  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await updateBatchNumberSettings(batchMode);

      setSavedMode(response.data.batch_mode);
      setMessage("Batch number settings saved successfully!");
    } catch (err) {
      console.error("Save batch settings error:", err);

      setError(
        err.response?.data?.message || "Failed to save batch number settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Save Distribution Settings
  const handleDistributionSave = async () => {
    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await updateDistributionSettings(distributionMode);

      setSavedDistributionMode(response.data.batch_selection_mode);

      setMessage("Distribution batch settings saved successfully!");
    } catch (err) {
      console.error("Save distribution settings error:", err);

      setError(
        err.response?.data?.message || "Failed to save distribution settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex justify-center items-center gap-2">
        <Loader2 className="animate-spin" />
        Loading batch settings...
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <div className="max-w-3xl mx-auto">
        {/* PAGE HEADER */}
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-blue-100 p-3 rounded-lg">
            <Settings className="text-blue-800" size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Batch Number Settings
            </h1>

            <p className="text-sm text-gray-500">
              Configure how batch numbers are managed.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-5 md:p-6">
          <h2 className="text-lg font-semibold mb-4">
            Select Batch Number Type
          </h2>

          {/* DATE OPTION */}
          <label className="block border rounded-xl p-4 mb-4 cursor-pointer">
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="batchMode"
                checked={batchMode === "DATE"}
                onChange={() => {
                  setBatchMode("DATE");
                  setMessage("");
                }}
              />

              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <CalendarDays size={20} />

                  <h3 className="font-semibold">
                    Type 1 – Date-based Batch Number
                  </h3>
                </div>

                <p className="text-sm text-gray-600 mt-2">
                  Automatically generate the batch number from the production
                  date.
                </p>

                <div className="bg-gray-50 border rounded-lg p-3 mt-3">
                  <p className="text-xs text-gray-500">EXAMPLE</p>

                  <p className="text-2xl font-bold text-blue-800">20261107</p>

                  <p className="text-xs text-gray-500">Format: YYYYMMDD</p>
                </div>
              </div>
            </div>
          </label>

          {/* MANUAL OPTION */}
          <label className="block border rounded-xl p-4 cursor-pointer">
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="batchMode"
                checked={batchMode === "MANUAL"}
                onChange={() => {
                  setBatchMode("MANUAL");
                  setMessage("");
                }}
              />

              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Pencil size={20} />

                  <h3 className="font-semibold">
                    Type 2 – Manual Batch Number
                  </h3>
                </div>

                <p className="text-sm text-gray-600 mt-2">
                  Enter your own batch number during production.
                </p>

                {batchMode === "MANUAL" && (
                  <div className="bg-gray-50 border rounded-lg p-3 mt-3">
                    <p className="text-sm font-medium">
                      Example Manual Batch Number
                    </p>

                    <p className="text-xl font-bold text-blue-800 mt-1">
                      COMP-001
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                      The actual batch number will be entered during production.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </label>
          {/* DISTRIBUTION BATCH SETTINGS */}
          <div className="mt-8 border-t pt-6">
            <h2 className="text-lg font-semibold mb-4">
              Distribution Batch Selection
            </h2>

            {/* FIFO OPTION */}
            <label className="block border rounded-xl p-4 mb-4 cursor-pointer">
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="distributionMode"
                  checked={distributionMode === "FIFO"}
                  onChange={() => {
                    setDistributionMode("FIFO");
                    setMessage("");
                  }}
                />

                <div>
                  <h3 className="font-semibold">Automatic FIFO</h3>

                  <p className="text-sm text-gray-600 mt-2">
                    Automatically select the oldest available batch first. If
                    the quantity is insufficient, the system continues with the
                    next available batch.
                  </p>
                </div>
              </div>
            </label>

            {/* MANUAL OPTION */}
            <label className="block border rounded-xl p-4 cursor-pointer">
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="distributionMode"
                  checked={distributionMode === "MANUAL"}
                  onChange={() => {
                    setDistributionMode("MANUAL");
                    setMessage("");
                  }}
                />

                <div>
                  <h3 className="font-semibold">Manual Batch Selection</h3>

                  <p className="text-sm text-gray-600 mt-2">
                    User manually selects an available batch during
                    Distribution.
                  </p>
                </div>
              </div>
            </label>

            <div className="mt-4 bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600">
                Selected Distribution Method
              </p>

              <p className="font-bold mt-1">
                {distributionMode === "FIFO"
                  ? "Automatic FIFO"
                  : "Manual Batch Selection"}
              </p>

              <p className="text-xs text-gray-500 mt-1">
                Previously saved: {savedDistributionMode}
              </p>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleDistributionSave}
                disabled={saving || distributionMode === savedDistributionMode}
                className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 disabled:bg-gray-400 text-white px-5 py-3 rounded-lg font-medium"
              >
                {saving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    Save Distribution Settings
                  </>
                )}
              </button>
            </div>
          </div>

          {/* CURRENT SELECTION */}
          <div className="mt-6 bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">
              Selected batch number method
            </p>

            <p className="font-bold mt-1">
              {batchMode === "DATE"
                ? "Automatic – Production Date"
                : "Manual – User Entered"}
            </p>

            <p className="text-xs text-gray-500 mt-1">
              Previously saved: {savedMode}
            </p>
          </div>

          {/* SUCCESS MESSAGE */}
          {message && (
            <div className="mt-4 bg-green-50 border border-green-200 text-green-700 rounded-lg p-3 text-sm">
              {message}
            </div>
          )}

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
              {error}
            </div>
          )}

          {/* SAVE BUTTON */}
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || batchMode === savedMode}
              className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 disabled:bg-gray-400 text-white px-5 py-3 rounded-lg font-medium"
            >
              {saving ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Save Settings
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
