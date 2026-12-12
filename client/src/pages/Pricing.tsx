import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { appPlans } from '../assets/types';
import Footer from '../components/Footer';
import { createCheckoutSession } from '../lib/api';
import { getApiErrorMessage, getStoredToken, isAuthError } from '../lib/axios';

interface Plan {
  id: string;
  name: string;
  price: string;
  credits: number;
  description: string;
  features: string[];
}

const Pricing: React.FC = () => {
  const navigate = useNavigate();
  const [plans] = useState<Plan[]>(appPlans);
  const [purchasingPlanId, setPurchasingPlanId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      toast.success('Payment successful! Your credits will be added shortly.');
      window.dispatchEvent(new Event('auth-changed'));
      setSearchParams({}, { replace: true });
    } else if (searchParams.get('canceled') === 'true') {
      toast.info('Payment was canceled.');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Handle Stripe checkout purchase
  const handlePurchase = async (planId: string) => {
    const selectedPlan = plans.find((p) => p.id === planId);
    if (!selectedPlan || purchasingPlanId) return;

    if (!getStoredToken()) {
      navigate('/auth', {
        state: { from: '/pricing', checkoutPlan: selectedPlan.id, mode: 'sign-in' },
      });
      return;
    }

    setPurchasingPlanId(planId);
    setErrorMsg(null);

    try {
      const checkoutUrl = await createCheckoutSession({
        planId: selectedPlan.id,
      });
      window.location.assign(checkoutUrl);
    } catch (err) {
      if (isAuthError(err)) return;
      const msg = getApiErrorMessage(err, 'Failed to start Stripe checkout');
      setErrorMsg(msg);
      toast.error(msg);
      setPurchasingPlanId(null);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between pt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Choose your plan
          </h2>
          <p className="text-gray-400 text-base sm:text-lg">
            Select a plan that best fits your needs. Get instant access to AI website generation credits.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mx-auto mt-8 flex max-w-xl items-center gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <AlertCircle className="size-4 shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Pricing Cards Grid */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {plans.map((plan) => {
            const isPurchasing = purchasingPlanId === plan.id;

            return (
              <div
                key={plan.id}
                className="relative bg-gray-900/60 border border-gray-800 rounded-2xl p-8 flex flex-col justify-between hover:border-indigo-600/80 transition duration-300 shadow-xl"
              >
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-white">{plan.name}</h3>

                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-white">{plan.price}</span>
                    <span className="text-gray-400 text-sm">/ {plan.credits} credits</span>
                  </div>

                  <p className="text-gray-400 text-sm">{plan.description}</p>

                  <ul className="space-y-3 pt-4 border-t border-gray-800 text-sm text-gray-300">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-3">
                        <span className="text-indigo-500 font-bold">✓</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => void handlePurchase(plan.id)}
                  disabled={Boolean(purchasingPlanId)}
                  className="mt-8 inline-flex w-full items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPurchasing ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Redirecting...</span>
                    </>
                  ) : (
                    'Buy Now'
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Credit Note */}
        <p className="mt-12 text-center text-xs text-gray-400 max-w-2xl mx-auto">
          Project <span className="text-white font-medium">creation/revision</span> consumes{' '}
          <span className="text-white font-medium">5 credits</span>. You can purchase more credits to create more projects.
        </p>
      </div>

      <Footer/>
    </div>
  );
};

export default Pricing;
