"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { submitRechargeRequest } from "@/lib/firestore";
import { useAuth } from "@/contexts/AuthContext";

interface RechargeModalProps {
  onClose: () => void;
}

const PACKAGES = [
  { amount: 500, price: "৳50" },
  { amount: 1000, price: "৳90" },
  { amount: 2000, price: "৳170" },
  { amount: 10000, price: "৳800" },
];

const MFS_METHODS = [
  { id: "bkash", name: "bKash", number: "017XXXXXXXX (Personal)" },
  { id: "rocket", name: "Rocket", number: "019XXXXXXXX (Personal)" },
  { id: "nagad", name: "Nagad", number: "018XXXXXXXX (Personal)" },
];

export function RechargeModal({ onClose }: RechargeModalProps) {
  const { user, profile } = useAuth();
  const [selectedPkg, setSelectedPkg] = useState<{amount: number, price: string} | null>(null);
  const [method, setMethod] = useState(MFS_METHODS[0].id);
  const [transactionId, setTransactionId] = useState("");
  const [step, setStep] = useState<"select" | "payment" | "success">("select");
  const [loading, setLoading] = useState(false);

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !selectedPkg || !transactionId) return;
    setLoading(true);
    
    try {
      await submitRechargeRequest({
        userId: user.uid,
        userName: profile.displayName || profile.username,
        amount: selectedPkg.amount,
        price: selectedPkg.price,
        method,
        transactionId
      });
      setStep("success");
    } catch (err) {
      alert("Failed to submit recharge request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const selectedMFS = MFS_METHODS.find(m => m.id === method);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-800 p-6 space-y-6 max-h-[90vh] overflow-y-auto">
        {step === "select" && (
          <>
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2">Recharge Coins</h2>
              <p className="text-gray-500">Select a package to continue</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {PACKAGES.map((pkg) => (
                <button
                  key={pkg.amount}
                  onClick={() => setSelectedPkg(pkg)}
                  className={`p-4 rounded-xl border-2 transition text-center flex flex-col items-center justify-center gap-2 ${
                    selectedPkg?.amount === pkg.amount 
                      ? "border-primary bg-primary/5" 
                      : "border-gray-200 dark:border-gray-700 hover:border-primary/50"
                  }`}
                >
                  <span className="text-2xl font-bold text-amber-500">{pkg.amount}</span>
                  <span className="text-sm font-medium text-gray-500">{pkg.price}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2 justify-end mt-6">
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button disabled={!selectedPkg} onClick={() => setStep("payment")}>
                Continue to Payment
              </Button>
            </div>
          </>
        )}

        {step === "payment" && selectedPkg && (
          <form onSubmit={handlePayment} className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-bold mb-2">Manual MFS Payment</h2>
              <p className="text-sm text-gray-500">
                Purchasing {selectedPkg.amount} Coins for {selectedPkg.price}
              </p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {MFS_METHODS.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`p-2 text-sm rounded-lg border text-center transition ${
                        method === m.id ? "bg-primary text-primary-foreground border-primary" : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Please Send Money to this number:</p>
                <p className="text-lg font-mono font-bold text-center text-primary">{selectedMFS?.number}</p>
                <p className="text-sm text-center text-red-500 font-medium mt-2">Exact amount: {selectedPkg.price}</p>
              </div>

              <Input
                label="Transaction ID (TrxID)"
                placeholder="e.g. 8A5G92J1K"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                required
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="secondary" onClick={() => setStep("select")} disabled={loading}>
                Back
              </Button>
              <Button type="submit" disabled={loading || !transactionId} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {loading ? "Submitting..." : "Verify Payment"}
              </Button>
            </div>
          </form>
        )}

        {step === "success" && (
          <div className="text-center py-6 space-y-4">
            <div className="mx-auto w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4 text-3xl">
              🕒
            </div>
            <h2 className="text-2xl font-bold">Request Submitted!</h2>
            <p className="text-gray-500">Your recharge request has been sent to the admin. Your coins will be added to your account once the transaction is verified.</p>
            <Button onClick={onClose} className="w-full mt-4">Close</Button>
          </div>
        )}
      </div>
    </div>
  );
}
