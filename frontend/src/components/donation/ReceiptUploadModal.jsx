import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, Upload, FileText, Image, Check, Copy, AlertCircle } from 'lucide-react';
import { bankAccountService } from '../../services/bankAccountService';
import { API_BASE_URL } from '../../services/api';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

export default function ReceiptUploadModal({ isOpen, onClose, donationId, amount, currency }) {
  const reducedMotion = useReducedMotion();
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen && donationId) {
      fetchBankAccounts();
    }
  }, [isOpen, donationId, currency]);

  const fetchBankAccounts = async () => {
    try {
      const response = await bankAccountService.getByCurrency(currency);
      setBankAccounts(response.data || []);
      if (response.data?.length > 0) {
        setSelectedAccount(response.data[0]);
      }
    } catch (err) {
      setError('Failed to load bank accounts');
    }
  };

  const handleFileSelect = (selectedFile) => {
    setError('');
    
    if (!selectedFile) return;
    
    // Validate file type
    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setError('Please select a JPG, JPEG, PNG, or PDF file');
      return;
    }
    
    // Validate file size
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('File size must be less than 5MB');
      return;
    }
    
    setFile(selectedFile);
    
    // Create preview for images
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFilePreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setFilePreview(null);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setFile(null);
    setFilePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const copyAllDetails = () => {
    if (!selectedAccount) return;
    const details = `Bank Name: ${selectedAccount.bank_name}\nAccount Holder: ${selectedAccount.account_holder_name}\nAccount Number: ${selectedAccount.account_number}\nBranch: ${selectedAccount.branch_name || 'N/A'}\nCurrency: ${selectedAccount.currency}`;
    copyToClipboard(details);
  };

  const handleSubmit = async () => {
    if (!file || !selectedAccount) {
      setError('Please select a bank account and upload a receipt');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('donation_id', donationId);
      formData.append('bank_account_id', selectedAccount.id);
      formData.append('receipt', file);

      const response = await fetch(`${API_BASE_URL}/receipt-submissions`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        setTimeout(() => {
          onClose();
        }, 3000);
      } else {
        setError(data.message || 'Failed to submit receipt');
      }
    } catch (err) {
      setError('Failed to submit receipt. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#17365D]/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: reducedMotion ? 0 : 0.3 }}
          className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-[#EAF1F8] bg-white">
            <h2 className="text-xl font-semibold text-[#17365D]">Physical Bank Transfer</h2>
            <button
              onClick={onClose}
              className="p-2 text-[#254B73] hover:bg-[#EAF1F8] rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {success ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-8"
              >
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#EAF1F8] flex items-center justify-center">
                  <Check className="w-8 h-8 text-[#17365D]" />
                </div>
                <h3 className="text-lg font-semibold text-[#17365D] mb-2">Receipt Submitted Successfully</h3>
                <p className="text-[#254B73]">
                  Your bank transfer receipt has been submitted. Our team will verify your payment and notify you once it is approved.
                </p>
              </motion.div>
            ) : (
              <>
                {/* Bank Account Details */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-[#17365D]">Bank Account Details</h3>
                  
                  {bankAccounts.length > 0 ? (
                    <div className="space-y-3">
                      {bankAccounts.map((account) => (
                        <div
                          key={account.id}
                          className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                            selectedAccount?.id === account.id
                              ? 'border-[#17365D] bg-[#EAF1F8]'
                              : 'border-[#EAF1F8] hover:border-[#254B73]'
                          }`}
                          onClick={() => setSelectedAccount(account)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="space-y-1">
                              <p className="font-medium text-[#17365D]">{account.bank_name}</p>
                              <p className="text-sm text-[#254B73]">{account.account_holder_name}</p>
                              <p className="text-sm text-[#254B73]">Account: {account.account_number}</p>
                              {account.branch_name && (
                                <p className="text-sm text-[#254B73]">Branch: {account.branch_name}</p>
                              )}
                              <p className="text-sm text-[#254B73]">Currency: {account.currency}</p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                copyToClipboard(account.account_number);
                              }}
                              className="p-2 text-[#254B73] hover:bg-white rounded-lg transition"
                            >
                              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      ))}
                      
                      <button
                        onClick={copyAllDetails}
                        className="w-full py-2 px-4 bg-[#17365D] text-white rounded-lg hover:bg-[#254B73] transition flex items-center justify-center gap-2"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        Copy All Details
                      </button>
                    </div>
                  ) : (
                    <p className="text-[#254B73]">No bank accounts available for this currency.</p>
                  )}
                </div>

                {/* Donation Amount */}
                <div className="p-4 bg-[#F5F8FC] rounded-lg">
                  <p className="text-sm text-[#254B73]">Donation Amount</p>
                  <p className="text-2xl font-semibold text-[#17365D]">
                    {amount} {currency}
                  </p>
                </div>

                {/* File Upload */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-[#17365D]">Physical Bank Transfer</h3>
                  
                  {!file ? (
                    <div
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                      className={`relative border-2 border-dashed rounded-lg p-8 text-center transition ${
                        dragActive
                          ? 'border-[#17365D] bg-[#EAF1F8]'
                          : 'border-[#EAF1F8] hover:border-[#254B73]'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={handleFileInput}
                        className="hidden"
                      />
                      
                      <div className="space-y-3">
                        <Upload className="w-12 h-12 mx-auto text-[#254B73]" />
                        <p className="text-[#254B73]">
                          Drag and drop your receipt here, or{' '}
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="text-[#17365D] font-medium hover:underline"
                          >
                            browse files
                          </button>
                        </p>
                        <p className="text-xs text-[#254B73]">
                          Supports JPG, JPEG, PNG, PDF (Max 5MB)
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-[#EAF1F8] rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {filePreview ? (
                            <img src={filePreview} alt="Receipt" className="w-12 h-12 object-cover rounded" />
                          ) : (
                            <FileText className="w-12 h-12 text-[#254B73]" />
                          )}
                          <div>
                            <p className="font-medium text-[#17365D]">{file.name}</p>
                            <p className="text-sm text-[#254B73]">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="px-3 py-1 text-sm text-[#254B73] hover:bg-[#EAF1F8] rounded transition"
                          >
                            Replace
                          </button>
                          <button
                            onClick={removeFile}
                            className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded transition"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Error Message */}
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  onClick={handleSubmit}
                  disabled={!file || !selectedAccount || uploading}
                  className="w-full py-3 px-6 bg-[#17365D] text-white font-semibold rounded-lg hover:bg-[#254B73] disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Bank Receipt'
                  )}
                </button>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
