'use client';

import { useState, useEffect } from 'react';
import DashboardSidebar from '@/components/DashboardSidebar';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  RefreshCw,
  MoreVertical,
  Download,
  Eye,
  Trash2,
  Filter,
  Search,
  ChevronDown,
  X
} from 'lucide-react';

interface Document {
  id: string;
  name: string;
  type: string;
  status: 'processing' | 'completed' | 'exception' | 'synced';
  confidence: number;
  date: string;
  size: string;
  extractedData?: {
    hsCode?: string;
    incoterm?: string;
    value?: string;
    origin?: string;
  };
}

const mockDocuments: Document[] = [
  {
    id: '1',
    name: 'Commercial_Invoice_2847.pdf',
    type: 'Commercial Invoice',
    status: 'completed',
    confidence: 98,
    date: '2024-01-15 14:30',
    size: '2.4 MB',
    extractedData: {
      hsCode: '8471.30.01',
      incoterm: 'FOB',
      value: '$24,500.00',
      origin: 'CN'
    }
  },
  {
    id: '2',
    name: 'Packing_List_9921.pdf',
    type: 'Packing List',
    status: 'synced',
    confidence: 95,
    date: '2024-01-15 13:15',
    size: '1.1 MB',
    extractedData: {
      hsCode: '8471.30.01',
      incoterm: 'CIF',
      value: '$12,300.00',
      origin: 'DE'
    }
  },
  {
    id: '3',
    name: 'Bill_of_Lading_4452.pdf',
    type: 'Bill of Lading',
    status: 'exception',
    confidence: 72,
    date: '2024-01-15 11:00',
    size: '3.2 MB',
    extractedData: {
      hsCode: undefined,
      incoterm: 'EXW',
      value: '$8,900.00'
    }
  },
  {
    id: '4',
    name: 'Invoice_Shanghai_8842.pdf',
    type: 'Commercial Invoice',
    status: 'processing',
    confidence: 0,
    date: '2024-01-15 10:45',
    size: '1.8 MB'
  }
];

export default function DashboardPage() {
  const [documents, setDocuments] = useState<Document[]>(mockDocuments);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showExceptionModal, setShowExceptionModal] = useState(false);

  const stats = {
    processed: documents.filter(d => d.status !== 'processing').length,
    accuracy: Math.round(documents.filter(d => d.confidence > 0).reduce((acc, d) => acc + d.confidence, 0) / documents.filter(d => d.confidence > 0).length) || 0,
    exceptions: documents.filter(d => d.status === 'exception').length,
    synced: documents.filter(d => d.status === 'synced').length
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;

    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 200));
      setUploadProgress(i);
    }

    // Add new document
    const newDoc: Document = {
      id: Date.now().toString(),
      name: files[0].name,
      type: 'Commercial Invoice',
      status: 'processing',
      confidence: 0,
      date: new Date().toLocaleString(),
      size: (files[0].size / 1024 / 1024).toFixed(1) + ' MB'
    };

    setDocuments([newDoc, ...documents]);
    setIsUploading(false);
    setUploadProgress(0);

    // Simulate processing completion
    setTimeout(() => {
      setDocuments(prev => prev.map(d => 
        d.id === newDoc.id 
          ? { ...d, status: 'completed', confidence: 94, extractedData: { hsCode: '8471.30.01', incoterm: 'FOB', value: '$15,000.00', origin: 'CN' }}
          : d
      ));
    }, 3000);
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || doc.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700 border-green-200';
      case 'processing': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'exception': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'synced': return 'bg-purple-100 text-purple-700 border-purple-200';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="h-4 w-4" />;
      case 'processing': return <RefreshCw className="h-4 w-4 animate-spin" />;
      case 'exception': return <AlertCircle className="h-4 w-4" />;
      case 'synced': return <CheckCircle2 className="h-4 w-4" />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <DashboardSidebar />
      
      <main className="flex-1 lg:ml-64">
        <div className="pt-16 lg:pt-0">
          {/* Header */}
          <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
            <div className="px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
                <p className="text-sm text-slate-500 mt-1">Manage your trade documents and extractions</p>
              </div>
              <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#152a45] transition-colors font-medium text-sm">
                <Upload className="h-4 w-4 mr-2" />
                Upload Documents
                <input type="file" className="hidden" onChange={handleUpload} accept=".pdf,.png,.jpg,.tiff" multiple />
              </label>
            </div>
          </header>

          <div className="p-4 sm:p-6 lg:p-8 space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Documents Processed', value: stats.processed, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Avg. Confidence', value: `${stats.accuracy}%`, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
                { label: 'Needs Review', value: stats.exceptions, icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
                { label: 'Synced to QB', value: stats.synced, icon: RefreshCw, color: 'text-purple-600', bg: 'bg-purple-50' }
              ].map((stat, i) => (
                <div key={i} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">{stat.label}</p>
                      <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${stat.bg}`}>
                      <stat.icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Upload Progress */}
            {isUploading && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 animate-fade-in">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-blue-900">Uploading documents...</span>
                  <span className="text-sm font-medium text-blue-900">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-blue-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Exception Alert */}
            {stats.exceptions > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="font-semibold text-amber-900">{stats.exceptions} document{stats.exceptions > 1 ? 's' : ''} need manual review</h3>
                  <p className="text-sm text-amber-800 mt-1">Extractions below 90% confidence require verification before customs submission.</p>
                </div>
                <button 
                  onClick={() => setFilterStatus('exception')}
                  className="px-4 py-2 bg-amber-100 text-amber-800 rounded-lg text-sm font-medium hover:bg-amber-200 transition-colors"
                >
                  View Exceptions
                </button>
              </div>
            )}

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search documents..."
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-[#1e3a5f]"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <select 
                  className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-[#1e3a5f] bg-white"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="processing">Processing</option>
                  <option value="completed">Completed</option>
                  <option value="exception">Exception</option>
                  <option value="synced">Synced</option>
                </select>
                <button className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Filter
                </button>
              </div>
            </div>

            {/* Documents Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-semibold text-slate-900">Recent Documents</h2>
                <button className="text-sm text-[#1e3a5f] font-medium hover:text-[#152a45]">View All</button>
              </div>
              
              {filteredDocuments.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FileText className="h-8 w-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-medium text-slate-900 mb-1">No documents found</h3>
                  <p className="text-slate-500">Upload your first document to get started</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Document</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Confidence</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredDocuments.map((doc) => (
                        <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center mr-3">
                                <FileText className="h-5 w-5 text-slate-500" />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-900">{doc.name}</p>
                                <p className="text-xs text-slate-500">{doc.size}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-slate-600">{doc.type}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(doc.status)}`}>
                              {getStatusIcon(doc.status)}
                              {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {doc.confidence > 0 ? (
                              <div className="flex items-center">
                                <div className="w-16 bg-slate-200 rounded-full h-2 mr-2">
                                  <div 
                                    className={`h-2 rounded-full ${doc.confidence >= 90 ? 'bg-green-500' : doc.confidence >= 70 ? 'bg-amber-500' : 'bg-red-500'}`}
                                    style={{ width: `${doc.confidence}%` }}
                                  />
                                </div>
                                <span className={`text-sm font-medium ${doc.confidence >= 90 ? 'text-green-600' : doc.confidence >= 70 ? 'text-amber-600' : 'text-red-600'}`}>
                                  {doc.confidence}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-sm text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600">
                            {doc.date}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {doc.status === 'exception' && (
                                <button 
                                  onClick={() => { setSelectedDoc(doc); setShowExceptionModal(true); }}
                                  className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Review Exception"
                                >
                                  <AlertCircle className="h-4 w-4" />
                                </button>
                              )}
                              <button 
                                onClick={() => setSelectedDoc(doc)}
                                className="p-2 text-slate-400 hover:text-[#1e3a5f] hover:bg-[#1e3a5f]/10 rounded-lg transition-colors"
                                title="View Details"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button className="p-2 text-slate-400 hover:text-[#1e3a5f] hover:bg-[#1e3a5f]/10 rounded-lg transition-colors" title="Download">
                                <Download className="h-4 w-4" />
                              </button>
                              <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-semibold text-slate-900 mb-2">Generate CBP 7501</h3>
                <p className="text-sm text-slate-600 mb-4">Create customs entry forms from extracted invoice data.</p>
                <button className="text-[#1e3a5f] font-medium text-sm hover:underline">Generate Form →</button>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-semibold text-slate-900 mb-2">Sync to QuickBooks</h3>
                <p className="text-sm text-slate-600 mb-4">Push vendor bills and expenses to your accounting system.</p>
                <button className="text-[#1e3a5f] font-medium text-sm hover:underline">Sync Now →</button>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-semibold text-slate-900 mb-2">Compliance Archive</h3>
                <p className="text-sm text-slate-600 mb-4">Access 5-year document history for trade audits.</p>
                <button className="text-[#1e3a5f] font-medium text-sm hover:underline">View Archive →</button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Document Detail Modal */}
      {selectedDoc && !showExceptionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedDoc.name}</h2>
                <p className="text-sm text-slate-500">{selectedDoc.type} • {selectedDoc.date}</p>
              </div>
              <button 
                onClick={() => setSelectedDoc(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 uppercase mb-1">HS Code</p>
                  <p className="text-lg font-mono font-semibold text-slate-900">{selectedDoc.extractedData?.hsCode || '—'}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 uppercase mb-1">Incoterm</p>
                  <p className="text-lg font-semibold text-slate-900">{selectedDoc.extractedData?.incoterm || '—'}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 uppercase mb-1">Dutiable Value</p>
                  <p className="text-lg font-semibold text-slate-900">{selectedDoc.extractedData?.value || '—'}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 uppercase mb-1">Origin</p>
                  <p className="text-lg font-semibold text-slate-900">{selectedDoc.extractedData?.origin || '—'}</p>
                </div>
              </div>

              <div className="flex gap-3">
                <button className="flex-1 py-2.5 bg-[#1e3a5f] text-white rounded-lg font-medium hover:bg-[#152a45] transition-colors">
                  Generate CBP 7501
                </button>
                <button className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors">
                  Sync to QB
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exception Handling Modal */}
      {showExceptionModal && selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-amber-50">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-6 w-6 text-amber-600" />
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Manual Review Required</h2>
                  <p className="text-sm text-amber-800">Confidence score below 90% threshold</p>
                </div>
              </div>
              <button 
                onClick={() => { setShowExceptionModal(false); setSelectedDoc(null); }}
                className="p-2 hover:bg-amber-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-slate-900 mb-4">Original Document</h3>
                  <div className="aspect-[3/4] bg-slate-100 rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center">
                    <div className="text-center p-8">
                      <FileText className="h-12 w-12 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">PDF Preview</p>
                      <p className="text-xs text-slate-400 mt-1">{selectedDoc.name}</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900">Extracted Data</h3>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">HS Code</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          defaultValue={selectedDoc.extractedData?.hsCode || ''}
                          className="flex-1 px-3 py-2 border border-amber-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-amber-50"
                          placeholder="Enter HS Code"
                        />
                        <span className="px-2 py-2 text-amber-600 text-sm font-medium">72%</span>
                      </div>
                      <p className="text-xs text-amber-600 mt-1">Low confidence - please verify</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Incoterm</label>
                      <input 
                        type="text" 
                        defaultValue={selectedDoc.extractedData?.incoterm || ''}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-[#1e3a5f]"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Value</label>
                      <input 
                        type="text" 
                        defaultValue={selectedDoc.extractedData?.value || ''}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-[#1e3a5f]"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button 
                      onClick={() => { setShowExceptionModal(false); setSelectedDoc(null); }}
                      className="flex-1 py-2.5 bg-[#1e3a5f] text-white rounded-lg font-medium hover:bg-[#152a45] transition-colors"
                    >
                      Confirm & Approve
                    </button>
                    <button 
                      onClick={() => { setShowExceptionModal(false); setSelectedDoc(null); }}
                      className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
