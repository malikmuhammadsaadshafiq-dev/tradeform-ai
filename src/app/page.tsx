import Navbar from '@/components/Navbar';
import { FileText, Zap, Shield, Clock, BarChart3, Globe, ArrowRight, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

const features = [
  {
    icon: FileText,
    title: 'Intelligent OCR Extraction',
    description: 'AWS Textract custom adapters trained specifically on commercial invoices to capture HS codes, Incoterms, and dutiable values with confidence scoring.'
  },
  {
    icon: Zap,
    title: 'Auto Customs Forms',
    description: 'Dynamic mapping engine transforms extracted data into structured CBP 7501, EUR.1 certificates, and commercial invoices via server-side PDF generation.'
  },
  {
    icon: Shield,
    title: 'Compliance Archive',
    description: 'Encrypted S3 storage with 5-year retention policies, immutable activity logging, and audit-ready documentation for trade compliance.'
  },
  {
    icon: Clock,
    title: 'Batch Processing',
    description: 'Background job queue handles Friday document dumps with WebSocket progress updates and email notifications upon completion.'
  },
  {
    icon: BarChart3,
    title: 'Accounting Sync',
    description: 'Automatic mapping to QuickBooks and Xero with duplicate detection, GL code matching, and vendor data reconciliation.'
  },
  {
    icon: Globe,
    title: 'Multi-Format Ingestion',
    description: 'Server-side virus scanning and PDF-to-image conversion supporting invoices, packing lists, bills of lading, and customs docs.'
  }
];

const stats = [
  { value: '99.2%', label: 'Extraction Accuracy' },
  { value: '85%', label: 'Time Reduction' },
  { value: '5yr', label: 'Audit Retention' },
  { value: '50+', label: 'Countries Supported' }
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-white to-blue-50/50" />
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-[#1e3a5f]/5 to-transparent" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#1e3a5f]/10 text-[#1e3a5f] text-sm font-medium">
                <span className="flex h-2 w-2 rounded-full bg-[#1e3a5f] mr-2"></span>
                Now with EUR.1 Certificate Support
              </div>
              
              <h1 className="text-4xl lg:text-6xl font-bold text-slate-900 leading-tight">
                Automate Import/Export{' '}
                <span className="text-[#1e3a5f]">Paperwork</span>
              </h1>
              
              <p className="text-lg lg:text-xl text-slate-600 leading-relaxed max-w-xl">
                OCR automation specifically for trade documents. Extract data from invoices and shipping docs, then auto-populate customs forms and accounting systems.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Link 
                  href="/auth" 
                  className="inline-flex items-center justify-center px-8 py-4 bg-[#1e3a5f] text-white rounded-xl font-semibold hover:bg-[#152a45] transition-all hover:shadow-lg hover:shadow-[#1e3a5f]/25"
                >
                  Start Free Trial
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
                <Link 
                  href="/pricing" 
                  className="inline-flex items-center justify-center px-8 py-4 bg-white text-slate-700 border border-slate-200 rounded-xl font-semibold hover:bg-slate-50 transition-all"
                >
                  View Pricing
                </Link>
              </div>
              
              <div className="flex items-center gap-6 text-sm text-slate-500">
                <div className="flex items-center">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mr-1.5" />
                  No credit card required
                </div>
                <div className="flex items-center">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mr-1.5" />
                  14-day free trial
                </div>
              </div>
            </div>
            
            <div className="relative lg:h-[600px] flex items-center justify-center">
              <div className="relative w-full max-w-lg">
                <div className="absolute -inset-4 bg-gradient-to-r from-[#1e3a5f]/20 to-blue-500/20 rounded-3xl blur-2xl" />
                <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-400" />
                      <div className="w-3 h-3 rounded-full bg-amber-400" />
                      <div className="w-3 h-3 rounded-full bg-green-400" />
                    </div>
                    <div className="ml-4 text-xs text-slate-400 font-medium">TradeForm AI - Document Processing</div>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                          <FileText className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">Commercial_Invoice.pdf</p>
                          <p className="text-xs text-green-600">Processed • 98% confidence</p>
                        </div>
                      </div>
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                        <p className="text-xs text-slate-500 mb-1">HS Code</p>
                        <p className="text-sm font-mono font-medium text-slate-900">8471.30.01</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                        <p className="text-xs text-slate-500 mb-1">Incoterm</p>
                        <p className="text-sm font-medium text-slate-900">FOB Shanghai</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                        <p className="text-xs text-slate-500 mb-1">Dutiable Value</p>
                        <p className="text-sm font-medium text-slate-900">$24,500.00</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                        <p className="text-xs text-slate-500 mb-1">Origin</p>
                        <p className="text-sm font-medium text-slate-900">CN</p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <div className="flex-1 py-2 px-3 bg-[#1e3a5f] text-white text-xs font-medium rounded-lg text-center">
                        Generate CBP 7501
                      </div>
                      <div className="flex-1 py-2 px-3 bg-slate-100 text-slate-700 text-xs font-medium rounded-lg text-center">
                        Sync to QB
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 bg-[#1e3a5f]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl lg:text-4xl font-bold text-white mb-1">{stat.value}</div>
                <div className="text-blue-200 text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-4">
              Built for Trade Compliance
            </h2>
            <p className="text-lg text-slate-600">
              Everything you need to automate document processing for import/export operations. From OCR extraction to accounting sync.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="group p-8 rounded-2xl bg-slate-50 border border-slate-100 hover:border-[#1e3a5f]/20 hover:shadow-lg hover:shadow-[#1e3a5f]/5 transition-all duration-300">
                <div className="w-12 h-12 bg-[#1e3a5f]/10 rounded-xl flex items-center justify-center mb-6 group-hover:bg-[#1e3a5f] transition-colors">
                  <feature.icon className="h-6 w-6 text-[#1e3a5f] group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof / Compliance */}
      <section id="compliance" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-6">
                Audit-Ready Compliance
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Maintain perfect records for customs audits. Our encrypted archive stores every document, extraction, and modification with immutable logging.
              </p>
              
              <div className="space-y-4">
                {[
                  'AES Direct integration for US customs',
                  'GDPR compliant data handling',
                  'SOC 2 Type II certified infrastructure',
                  'Automatic 5-year retention policies'
                ].map((item, i) => (
                  <div key={i} className="flex items-center">
                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center mr-3">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    </div>
                    <span className="text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-900">Exception Handling</h3>
                <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">2 Pending</span>
              </div>
              <div className="space-y-4">
                <div className="p-4 border border-amber-200 bg-amber-50 rounded-xl">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900">Low confidence: HS Code</p>
                      <p className="text-xs text-slate-600 mt-1">Invoice #2847 • 72% confidence</p>
                      <div className="mt-3 flex gap-2">
                        <button className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50">Review</button>
                        <button className="px-3 py-1.5 bg-[#1e3a5f] text-white rounded-lg text-xs font-medium hover:bg-[#152a45]">Approve</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl lg:text-5xl font-bold text-slate-900 mb-6">
            Ready to automate your trade docs?
          </h2>
          <p className="text-xl text-slate-600 mb-10">
            Join 500+ trading companies saving 20+ hours per week on documentation.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              href="/auth" 
              className="inline-flex items-center justify-center px-8 py-4 bg-[#1e3a5f] text-white rounded-xl font-semibold hover:bg-[#152a45] transition-all hover:shadow-lg hover:shadow-[#1e3a5f]/25"
            >
              Get Started Free
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
            <Link 
              href="/pricing" 
              className="inline-flex items-center justify-center px-8 py-4 bg-white text-slate-700 border border-slate-200 rounded-xl font-semibold hover:bg-slate-50 transition-all"
            >
              Compare Plans
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-2">
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                  <span className="text-[#1e3a5f] font-bold text-sm">TF</span>
                </div>
                <span className="text-xl font-bold text-white">TradeForm AI</span>
              </div>
              <p className="text-slate-400 max-w-sm">
                Automated OCR for import/export documentation. Trusted by trading companies worldwide.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-2">
                <li><Link href="/#features" className="hover:text-white transition-colors">Features</Link></li>
                <li><Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
                <li><Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-2">
                <li><Link href="/" className="hover:text-white transition-colors">About</Link></li>
                <li><Link href="/" className="hover:text-white transition-colors">Privacy</Link></li>
                <li><Link href="/" className="hover:text-white transition-colors">Terms</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8 text-sm text-slate-400">
            © 2024 TradeForm AI. All rights reserved.
          </div>
        </div>
      </footer>
    </main>
  );
}
