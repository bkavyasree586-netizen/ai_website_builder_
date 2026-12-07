
import React, { useState } from 'react';
// import { toast } from 'sonner';
// import API from '../config/axios';
// import { authClient } from '../lib/authclient';
// import Footer from '../components/Footer';
import { appPlans } from '../assets/types';
import Footer from '../components/Footer';

interface Plan {
  id: string;
  name: string;
  price: string;
  credits: number;
  description: string;
  features: string[];
}

const Pricing: React.FC = () => {
  const [plans] = useState<Plan[]>(appPlans);

  // Fetch session data from Better Auth client
//   const { data: session } = authClient.useSession();

  // Handle Stripe checkout purchase
  const handlePurchase = async (planId: string) => {
    // try {
    //   if (!session?.user) {
    //     toast.error('Please login to purchase credits');
    //     return;
    //   }

    //   const { data } = await API.post('/api/user/purchase-credits', { planId });

    //   if (data?.paymentLink) {
    //     window.location.href = data.paymentLink;
    //   }
    // } catch (error: any) {
    //   toast.error(
    //     error?.response?.data?.message || error.message || 'Failed to initiate purchase'
    //   );
    //   console.log(error);
    // }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between pt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl md:xl sm:text-5xl font-bold tracking-tight text-white">
            Choose your plan
          </h2>
          <p className="text-gray-400 text-base sm:text-lg">
            Select a plan that best fits your needs. Get instant access to AI website generation credits.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="relative bg-gray-900/60 border border-gray-800 rounded-2xl p-8 flex flex-col justify-between hover:border-indigo-600/80 transition duration-300 shadow-xl"
            >
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-white">{plan.name}</h3>

                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-white">${plan.price}</span>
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
                onClick={() => handlePurchase(plan.id)}
                className="mt-8 w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition cursor-pointer"
              >
                Buy Now
              </button>
            </div>
          ))}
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
