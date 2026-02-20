'use client';

import { Check } from 'lucide-react';

interface PricingCardProps {
  title: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  popular?: boolean;
  ctaText: string;
  onCtaClick?: () => void;
  disabled?: boolean;
}

export default function PricingCard({
  title,
  price,
  period = '/month',
  description,
  features,
  popular = false,
  ctaText,
  onCtaClick,
  disabled = false
}: PricingCardProps) {
  return (
    <div className={`relative rounded-2xl border ${popular ? 'border-[#1e3a5f] ring-1 ring-[#1e3a5f] shadow-lg' : 'border-slate-200'} bg-white p-8 transition-all duration-200 hover:shadow-md flex flex-col`}>
      {popular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
          <span className="bg-[#1e3a5f] text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wider">
            Most Popular
          </span>
        </div>
      )}
      
      <div className="mb-6">
        <h3 className="text-xl font-bold text-slate-900">{title}</h3>
        <p className="text-slate-500 text-sm mt-2 leading-relaxed">{description}</p>
      </div>

      <div className="mb-8">
        <span className="text-5xl font-bold text-slate-900 tracking-tight">{price}</span>
        <span className="text-slate-500 font-medium ml-1">{period}</span>
      </div>

      <button
        onClick={onCtaClick}
        disabled={disabled}
        className={`w-full py-3 px-4 rounded-xl font-semibold transition-all duration-200 mb-8 ${
          popular
            ? 'bg-[#1e3a5f] text-white hover:bg-[#152a45] hover:shadow-lg hover:shadow-[#1e3a5f]/25'
            : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {ctaText}
      </button>

      <div className="flex-1">
        <p className="text-sm font-semibold text-slate-900 mb-4 uppercase tracking-wider">Features</p>
        <ul className="space-y-4">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start">
              <div className="flex-shrink-0 w-5 h-5 rounded-full bg-[#1e3a5f]/10 flex items-center justify-center mt-0.5">
                <Check className="h-3 w-3 text-[#1e3a5f]" />
              </div>
              <span className="text-slate-600 text-sm ml-3 leading-relaxed">{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
