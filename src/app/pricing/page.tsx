'use client';

import { useState } from 'react';
import Navbar from '@/components/Navbar';
import PricingCard from '@/components/PricingCard';
import { Check, X } from 'lucide-react';

const plans = [
  {
    title: 'Free',
    price: '$0',
    description: 'Perfect for trying out TradeForm AI with limited monthly volume.',
    features: [
      '20 documents/month',
      'Basic OCR extraction',
      'CBP 7501 form generation',
      '7-day retention',
      'Email support',
      'Single user'
    ],
    ctaText: 'Get Started Free',
    popular: false
  },
  {
    title: 'Pro',
    price: '$12',
    description: 'For growing trading companies with regular documentation needs.',
    features: [
      '500 documents/month',
      'Advanced OCR with confidence scoring',
      'CBP 7501 & EUR.1 forms',
      'QuickBooks/Xero sync',
      'Exception handling dashboard',
      '1-year retention',
      'Priority email support',
      'Up to 3 users'
    ],
    ctaText: 'Start Pro Trial',
    popular: true
  },
  {
    title: 'Business',
    price: '$49',
    description: 'For established importers/exporters with high volume and compliance needs.',
    features: [
      'Unlimited documents',
      'Custom OCR adapters',
      'All customs forms + API access',
      'Advanced accounting sync',
      'Batch processing queue',
      '5-year compliance archive',
      'Role-based access control',
      'Dedicated support',
      'Unlimited users'
    ],
    ctaText: 'Contact Sales',
    popular: false
  }
];

const comparisonFeatures = [
  { name: 'Monthly documents', free: '20', pro: '500', business: 'Unlimited' },
  { name: 'OCR confidence scoring', free: false, pro: true, business: true },
  { name: 'Customs form types', free: 'CBP 7501', pro: 'CBP 7501, EUR.1', business: 'All + Custom' },
  { name: 'Accounting sync', free: false, pro: 'QB & Xero', business: 'Full API' },
  { name: 'Data retention', free: '7 days', pro: '1 year', business: '5 years' },
  { name: 'Batch processing', free: false, pro: true, business: true },
  { name: 'Exception handling', free: false, pro: true, business: true },
  { name: 'User seats', free: '1', pro: '3', business: 'Unlimited' },
  { name: 'Role-based access', free: false, pro: false, business: true },
  { name: 'Priority support', free: false, pro: true, business: 'Dedicated' }
];

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  return (
    <main className="min-h-screen bg-slate-50">
      <Navbar />
      
      <div className="pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h1 className="text-4xl lg:text-5xl font-bold text-slate-900 mb-4">
              Simple, transparent pricing
            </h1>
            <p className="text-lg text-slate-600 mb-8">
              Choose the plan that fits your trade documentation volume. All plans include virus scanning and secure processing.
            </p>
            
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${billingCycle === 'monthly' ? 'bg-[#1e3a5f] text-white' : 'text-slate-600 hover:bg-slate-200'}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${billingCycle === 'annual' ? 'bg-[#1e3a5f] text-white' : 'text-slate-600 hover:bg-slate-200'}`}
              >
                Annual <span className="text-xs opacity-80">(Save 20%)</span>
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {plans.map((plan) => (
              <PricingCard
                key={plan.title}
                {...plan}
                price={billingCycle === 'annual' && plan.price !== '$0' 
                  ? `$${Math.floor(parseInt(plan.price.slice(1)) * 0.8)}` 
                  : plan.price}
                period={plan.price === '$0' ? '' : '/month'}
                onCtaClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.href = '/auth';
                  }
                }}
              />
            ))}
          </div>

          {/* Comparison Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">Feature Comparison</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left px-8 py-4 font-semibold text-slate-900">Feature</th>
                    <th className="text-center px-8 py-4 font-semibold text-slate-900">Free</th>
                    <th className="text-center px-8 py-4 font-semibold text-[#1e3a5f]">Pro</th>
                    <th className="text-center px-8 py-4 font-semibold text-slate-900">Business</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {comparisonFeatures.map((feature, index) => (
                    <tr key={index} className="hover:bg-slate-50/50">
                      <td className="px-8 py-4 text-slate-700">{feature.name}</td>
                      <td className="px-8 py-4 text-center">
                        {typeof feature.free === 'boolean' ? (
                          feature.free ? (
                            <Check className="h-5 w-5 text-green-500 mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-slate-300 mx-auto" />
                          )
                        ) : (
                          <span className="text-slate-600">{feature.free}</span>
                        )}
                      </td>
                      <td className="px-8 py-4 text-center bg-[#1e3a5f]/5">
                        {typeof feature.pro === 'boolean' ? (
                          feature.pro ? (
                            <Check className="h-5 w-5 text-green-500 mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-slate-300 mx-auto" />
                          )
                        ) : (
                          <span className="text-slate-900 font-medium">{feature.pro}</span>
                        )}
                      </td>
                      <td className="px-8 py-4 text-center">
                        {typeof feature.business === 'boolean' ? (
                          feature.business ? (
                            <Check className="h-5 w-5 text-green-500 mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-slate-300 mx-auto" />
                          )
                        ) : (
                          <span className="text-slate-600">{feature.business}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* FAQ */}
          <div className="mt-20 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900 text-center mb-8">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {[
                {
                  q: 'Can I upgrade or downgrade at any time?',
                  a: 'Yes, you can change your plan at any time. Changes take effect immediately, and we\'ll prorate any payments.'
                },
                {
                  q: 'What happens to my documents if I cancel?',
                  a: 'You can export all your data before cancellation. After cancellation, documents are retained according to your plan\'s retention policy, then securely deleted.'
                },
                {
                  q: 'Do you offer custom enterprise plans?',
                  a: 'Yes, for high-volume traders or those needing custom integrations, contact our sales team for a tailored solution.'
                }
              ].map((faq, i) => (
                <div key={i} className="bg-white p-6 rounded-xl border border-slate-200">
                  <h3 className="font-semibold text-slate-900 mb-2">{faq.q}</h3>
                  <p className="text-slate-600">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
