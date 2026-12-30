"use client";

import { useState, useRef, useEffect } from "react";
import { X, MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { compressImage } from "@/lib/utils";
import { submitPriceReport } from "@/lib/firestore";
import type { PriceType } from "@/types";
import * as bdGeo from "bd-geo-info";

interface PostPriceModalProps {
  open: boolean;
  onClose: () => void;
}

export function PostPriceModal({ open, onClose }: PostPriceModalProps) {
  const { user, profile } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  
  // Location States
  interface GeoItem { value: string; label: string; [key: string]: string | undefined }
  const [divisions, setDivisions] = useState<GeoItem[]>([]);
  const [districts, setDistricts] = useState<GeoItem[]>([]);
  const [upazilas, setUpazilas] = useState<GeoItem[]>([]);
  const [postOffices, setPostOffices] = useState<{ upazila: string, postOffice: string, postCode: string }[]>([]);

  const [form, setForm] = useState({
    productName: "",
    divisionId: "",
    districtId: "",
    upazilaId: "",
    postOfficeStr: "",
    
    customDivision: "",
    customDistrict: "",
    customUpazila: "",
    customPostOffice: "",
    
    shopName: "",
    purchaseUrl: "",
    priceType: "negotiated" as PriceType,
    askingPrice: "",
    finalPrice: "",
    review: "",
  });
  
  const [photos, setPhotos] = useState<File[]>([]);

  useEffect(() => {
    if (open) {
      bdGeo.getDivisions().then(setDivisions).catch(console.error);
    }
  }, [open]);

  useEffect(() => {
    if (form.divisionId && form.divisionId !== "OTHER") {
      bdGeo.getDistricts(form.divisionId).then(setDistricts).catch(console.error);
    } else {
      setDistricts([]);
      setUpazilas([]);
      setPostOffices([]);
    }
  }, [form.divisionId]);

  useEffect(() => {
    if (form.districtId && form.districtId !== "OTHER") {
      bdGeo.getUpazilas(form.districtId).then(setUpazilas).catch(console.error);
      bdGeo.getPostCodes(form.districtId).then(data => setPostOffices(data as { upazila: string, postOffice: string, postCode: string }[])).catch(console.error);
    } else {
      setUpazilas([]);
      setPostOffices([]);
    }
  }, [form.districtId]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    
    // Resolve location names
    const divName = form.divisionId === "OTHER" ? form.customDivision : divisions.find(d => d.value === form.divisionId)?.label || "";
    const distName = form.districtId === "OTHER" ? form.customDistrict : districts.find(d => d.value === form.districtId)?.label || "";
    const upaName = form.upazilaId === "OTHER" ? form.customUpazila : upazilas.find(u => u.value === form.upazilaId)?.label || "";
    
    let poName = "";
    if (form.postOfficeStr === "OTHER") {
      poName = form.customPostOffice;
    } else if (form.postOfficeStr) {
      const poObj = postOffices.find(p => p.postOffice + " - " + p.postCode === form.postOfficeStr);
      poName = poObj ? `${poObj.postOffice} (${poObj.postCode})` : form.postOfficeStr;
    }

    const locArray = [poName, upaName, distName, divName].filter(Boolean);
    const locString = locArray.join(", ");
    
    if (!locString) {
      alert("Please provide at least a District.");
      return;
    }

    setLoading(true);
    try {
      let photoUrls: string[] | undefined;
      if (photos.length > 0) {
        photoUrls = await Promise.all(photos.map(p => compressImage(p)));
      }
      
      const askP = form.priceType === "fixed" ? Number(form.finalPrice) : Number(form.askingPrice);

      await submitPriceReport({
        productName: form.productName,
        marketLocation: locString,
        district: distName,
        subDistrict: upaName,
        postOffice: poName,
        shopName: form.shopName || undefined,
        purchaseUrl: form.purchaseUrl || undefined,
        askingPrice: askP,
        finalPrice: Number(form.finalPrice),
        priceType: form.priceType,
        photoUrls,
        review: form.review || undefined,
        submittedBy: user.uid,
        submittedByName: profile.displayName,
        region: profile.primaryRegion,
      });
      onClose();
      setForm({
        productName: "", divisionId: "", districtId: "", upazilaId: "", postOfficeStr: "",
        customDivision: "", customDistrict: "", customUpazila: "", customPostOffice: "",
        shopName: "", purchaseUrl: "", priceType: "negotiated", askingPrice: "", finalPrice: "", review: "",
      });
      setPhotos([]);
    } catch (err) {
      setTimeout(() => alert("Failed to submit report: " + (err instanceof Error ? err.message : "Unknown error")), 50);
    } finally {
      setLoading(false);
    }
  };

  const useCurrentLocation = () => {
    if (navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
            const data = await res.json();
            const addr = data.address || {};
            setForm((f) => ({
              ...f,
              divisionId: "OTHER",
              districtId: "OTHER",
              upazilaId: "OTHER",
              postOfficeStr: "OTHER",
              customDivision: addr.state || "",
              customDistrict: addr.state_district || addr.county || "",
              customUpazila: addr.city_district || addr.suburb || addr.town || "",
              customPostOffice: (addr.city || addr.village || "") + (addr.postcode ? ` (${addr.postcode})` : "")
            }));
          } catch {
            alert("Failed to reverse geocode location.");
          } finally {
            setLoading(false);
          }
        },
        () => {
          alert("Could not get location. Please select manually.");
          setLoading(false);
        }
      );
    } else alert("Geolocation is not supported by your browser.");
  };

  const handlePriceChange = (field: "askingPrice" | "finalPrice", val: string) => {
    setForm({ ...form, [field]: val.replace(/[^0-9]/g, "") });
  };

  const upazilaName = upazilas.find(u => u.value === form.upazilaId)?.label;
  const filteredPostOffices = upazilaName 
    ? postOffices.filter(p => p.upazila?.toLowerCase() === upazilaName.toLowerCase())
    : postOffices;

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setPhotos(prev => [...prev, ...newFiles].slice(0, 5)); // Limit to 5 images
    }
  };

  const removePhoto = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotos(prev => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50">
      <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold">Report Market Price</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-gray-100 dark:hover:bg-gray-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="productName"
            label="Product Name"
            placeholder="e.g. iPhone 15 Pro 256GB"
            value={form.productName}
            onChange={(e) => setForm({ ...form, productName: e.target.value })}
            required
          />

          <div className="space-y-2 rounded-xl border p-4 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-800/20">
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-sm font-semibold">Location / Address</label>
              <Button type="button" variant="secondary" size="sm" className="h-8 gap-1 bg-white dark:bg-gray-800" onClick={useCurrentLocation} disabled={loading}>
                <MapPin className="h-3.5 w-3.5" /> Auto-fill GPS
              </Button>
            </div>
            
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Division */}
              <div className="space-y-1">
                <select 
                  className="input-field w-full"
                  value={form.divisionId}
                  onChange={(e) => setForm({...form, divisionId: e.target.value, districtId: "", upazilaId: "", postOfficeStr: ""})}
                  required
                >
                  <option value="">Division *</option>
                  {divisions.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  <option value="OTHER">Other / Custom</option>
                </select>
                {form.divisionId === "OTHER" && (
                  <Input placeholder="Custom Division" value={form.customDivision} onChange={e => setForm({...form, customDivision: e.target.value})} required />
                )}
              </div>

              {/* District */}
              <div className="space-y-1">
                {(form.divisionId && form.divisionId !== "OTHER") && (
                  <select 
                    className="input-field w-full"
                    value={form.districtId}
                    onChange={(e) => setForm({...form, districtId: e.target.value, upazilaId: "", postOfficeStr: ""})}
                    required
                  >
                    <option value="">District *</option>
                    {districts.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                    <option value="OTHER">Other / Custom</option>
                  </select>
                )}
                {form.districtId === "OTHER" && (
                   <Input placeholder="Custom District" value={form.customDistrict} onChange={e => setForm({...form, customDistrict: e.target.value})} required />
                )}
              </div>

              {/* Upazila */}
              <div className="space-y-1">
                {(form.districtId && form.districtId !== "OTHER") && (
                  <select 
                    className="input-field w-full"
                    value={form.upazilaId}
                    onChange={(e) => setForm({...form, upazilaId: e.target.value, postOfficeStr: ""})}
                  >
                    <option value="">Sub-district (Optional)</option>
                    {upazilas.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
                    <option value="OTHER">Other / Custom</option>
                  </select>
                )}
                {form.upazilaId === "OTHER" && (
                   <Input placeholder="Custom Sub-district" value={form.customUpazila} onChange={e => setForm({...form, customUpazila: e.target.value})} />
                )}
              </div>

              {/* Post Office */}
              <div className="space-y-1">
                {(form.districtId && form.districtId !== "OTHER" && form.upazilaId !== "OTHER") && (
                  <select 
                    className="input-field w-full"
                    value={form.postOfficeStr}
                    onChange={(e) => setForm({...form, postOfficeStr: e.target.value})}
                  >
                    <option value="">Post Office (Optional)</option>
                    {filteredPostOffices.map((p, idx) => (
                      <option key={idx} value={p.postOffice + " - " + p.postCode}>{p.postOffice} - {p.postCode}</option>
                    ))}
                    {filteredPostOffices.length === 0 && <option value="NONE" disabled>No post offices found</option>}
                    <option value="OTHER">Other / Custom</option>
                  </select>
                )}
                {form.postOfficeStr === "OTHER" && (
                   <Input placeholder="Custom Post Office" value={form.customPostOffice} onChange={e => setForm({...form, customPostOffice: e.target.value})} />
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="shopName"
              label="Shop Details (Optional)"
              placeholder="Shop name or stall number"
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
            />

            <Input
              id="purchaseUrl"
              label="Online Purchase Link (Optional)"
              placeholder="https://..."
              type="url"
              value={form.purchaseUrl}
              onChange={(e) => setForm({ ...form, purchaseUrl: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Transaction Type</label>
            <div className="flex gap-3">
              {(["fixed", "negotiated"] as PriceType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm({ ...form, priceType: type })}
                  className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium capitalize transition ${
                    form.priceType === type
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-gray-300 dark:border-border-dark hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {form.priceType === "negotiated" && (
              <Input
                id="askingPrice"
                label="Asking Price (BDT)"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="150000"
                value={form.askingPrice}
                onChange={(e) => handlePriceChange("askingPrice", e.target.value)}
                required
              />
            )}
            <div className={form.priceType === "fixed" ? "col-span-2" : ""}>
              <Input
                id="finalPrice"
                label={form.priceType === "fixed" ? "Price (BDT)" : "Final Paid Price (BDT)"}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="142000"
                value={form.finalPrice}
                onChange={(e) => handlePriceChange("finalPrice", e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium flex justify-between">
              <span>Photo / Receipt (Optional)</span>
              <span className="text-gray-500 font-normal text-xs">{photos.length}/5 images</span>
            </label>
            <div
              onClick={() => fileRef.current?.click()}
              className="relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-gray-300 bg-gray-50/50 p-6 transition hover:border-primary dark:border-gray-700 dark:bg-gray-800/20"
            >
              {photos.length > 0 ? (
                <div className="flex gap-2 overflow-x-auto max-w-full pb-2 scrollbar-hide">
                  {photos.map((p, idx) => (
                    <div key={idx} className="relative shrink-0">
                      <img src={URL.createObjectURL(p)} alt="Preview" className="h-24 w-24 object-cover rounded-md" />
                      <button 
                        type="button" 
                        onClick={(e) => removePhoto(idx, e)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600 shadow"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {photos.length < 5 && (
                    <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-md border border-dashed border-gray-300 text-gray-500 bg-white dark:bg-gray-800 dark:border-gray-700">
                      <span className="text-xl">+</span>
                    </div>
                  )}
                </div>
              ) : (
                <span className="text-sm text-gray-500">Click to upload photos</span>
              )}
            </div>
            <input
              type="file"
              ref={fileRef}
              className="hidden"
              accept="image/*"
              multiple
              onChange={handlePhotoSelect}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium" htmlFor="review">
              Review / Details (Optional)
            </label>
            <textarea
              id="review"
              rows={2}
              className="input-field resize-none"
              placeholder="Share your bargaining experience..."
              value={form.review}
              onChange={(e) => setForm({ ...form, review: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? "Submitting..." : "Submit Report"}
            </Button>
          </div>
        </form>
      </div>
    </div>
    </div>
  );
}
