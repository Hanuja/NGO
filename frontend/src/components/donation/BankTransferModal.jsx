import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, Upload, FileText, Image, Check, Copy, AlertCircle, Eye, RefreshCw, Trash2, Building2 } from 'lucide-react';
import { bankAccountService } from '../../services/bankAccountService';
import { API_BASE_URL } from '../../services/api';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];

export default function BankTransferModal({ isOpen, onClose, onViewStatus, donationId: donationReference, amount, currency }) {
  const reducedMotion = useReducedMotion();
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [submissionDetails, setSubmissionDetails] = useState(null);
  const [transactionReference, setTransactionReference] = useState('');
  const [transferAmount, setTransferAmount] = useState(String(amount || ''));
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10));
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen && currency) {
      fetchBankAccounts();
    }
  }, [isOpen, currency]);

  useEffect(() => {
    setTransferAmount(String(amount || ''));
  }, [amount, isOpen]);

  const fetchBankAccounts = async () => {
    try {
      const response = await bankAccountService.getByCurrency(currency?.toUpperCase());
      const accounts = response.data || [];
      // Show exactly 3 accounts if available
      setBankAccounts(accounts.slice(0, 3));
      if (accounts.length > 0) {
        setSelectedAccount(accounts[0]);
      }
    } catch (err) {
      setError('Failed to load bank accounts');
    }
  };

  const validateFile = (selectedFile) => {
    if (!selectedFile) return { valid: false, error: 'No file selected' };
    
    // Check file type by MIME type
    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      return { valid: false, error: 'Only JPG, JPEG, PNG and PDF files are allowed' };
    }
    
    // Check file extension
    const extension = selectedFile.name.split('.').pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return { valid: false, error: 'Invalid file extension' };
    }
    
    // Check file size
    if (selectedFile.size > MAX_FILE_SIZE) {
      return { valid: false, error: 'Maximum file size is 10MB' };
    }
    
    // Check if file is empty
    if (selectedFile.size === 0) {
      return { valid: false, error: 'File is empty' };
    }
    
    return { valid: true };
  };

  const handleFileSelect = (selectedFile) => {
    setError('');
    
    const validation = validateFile(selectedFile);
    if (!validation.valid) {
      setError(validation.error);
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
    setShowPreview(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const replaceFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleSubmit = async () => {
    if (!selectedAccount) {
      setError('Please select a bank account');
      return;
    }
    if (!file) {
      setError('Please upload your bank receipt');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError('');

    try {
      const formData = new FormData();
      formData.append('donation_reference', donationReference);
      formData.append('bank_account_id', selectedAccount.id);
      formData.append('transaction_reference', donationReference);
      formData.append('transfer_amount', String(amount || '0'));
      formData.append('transfer_date', new Date().toISOString().split('T')[0]);
      formData.append('receipt', file);

      const response = await fetch(`${API_BASE_URL}/receipt-submissions`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        setSubmissionDetails({
          reference: data.data?.donation_reference || 'N/A',
          bankName: selectedAccount.bank_name,
          submittedDate: data.data?.submitted_at ? new Date(data.data.submitted_at).toLocaleDateString() : new Date().toLocaleDateString(),
          receiptFilename: file.name,
        });
        setSuccess(true);
      } else {
        setError(data.message || 'Receipt upload failed. Please try again.');
      }
    } catch (err) {
      setError('Something went wrong. Please contact support.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const getFileIcon = () => {
    if (!file) return null;
    if (file.type.startsWith('image/')) {
      return <Image className="w-6 h-6 text-[#172B4D]" />;
    }
    return <FileText className="w-6 h-6 text-[#172B4D]" />;
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!isOpen) return null;

  return (
    <>
      <AnimatePresence>
        <motion.div
          key="bank-transfer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B4D]/50 backdrop-blur-sm"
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
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-[#E7ECF2] bg-white">
              <h2 className="text-xl font-semibold text-[#172B4D]">Bank Transfer Donation</h2>
              <button
                onClick={onClose}
                className="p-2 text-[#24344D] hover:bg-[#F5F8FC] rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-8">
              {success ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-8"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                    className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#F5F8FC] flex items-center justify-center"
                  >
                    <Check className="w-10 h-10 text-[#172B4D]" />
                  </motion.div>
                  <h3 className="text-2xl font-semibold text-[#172B4D] mb-3">Receipt Submitted Successfully</h3>
                  <p className="text-[#24344D] mb-6">
                    Your receipt is waiting for an administrator to verify the actual bank credit. Uploading a receipt does not confirm that funds were received.
                  </p>
                  
                  <div className="bg-[#F5F8FC] rounded-lg p-4 mb-6 text-left">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-[#24344D]">Donation Reference:</span>
                        <span className="font-semibold text-[#172B4D]">{submissionDetails?.reference}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#24344D]">Selected Bank:</span>
                        <span className="font-semibold text-[#172B4D]">{submissionDetails?.bankName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#24344D]">Submitted Date:</span>
                        <span className="font-semibold text-[#172B4D]">{submissionDetails?.submittedDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#24344D]">Receipt File:</span>
                        <span className="font-semibold text-[#172B4D]">{submissionDetails?.receiptFilename}</span>
                      </div>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#F4C95D]/20 text-[#172B4D] rounded-full text-sm font-medium mb-6">
                    <span className="w-2 h-2 bg-[#F4C95D] rounded-full"></span>
                    Status: Receipt Submitted – Pending Verification
                  </div>

                  <button
                    onClick={onViewStatus}
                    className="w-full py-3 px-6 bg-[#172B4D] text-white font-semibold rounded-lg hover:bg-[#24344D] transition"
                  >
                    View Payment Status
                  </button>
                </motion.div>
              ) : (
                <>
                  {/* Bank Account Details */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold text-[#172B4D]">Bank Account Details</h3>
                      <p className="text-sm text-[#24344D] mt-1">Choose your preferred bank account and transfer your donation directly.</p>
                    </div>
                    
                    {bankAccounts.length > 0 ? (
                      <div className="grid gap-4">
                        {bankAccounts.map((account, index) => (
                          <motion.div
                            key={account.id || `account-${index}`}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className={`p-5 rounded-xl border-2 cursor-pointer transition-all duration-300 ${
                              selectedAccount?.id === account.id
                                ? 'border-[#172B4D] bg-[#F5F8FC] shadow-lg'
                                : 'border-[#E7ECF2] hover:border-[#172B4D]/50 hover:shadow-md'
                            }`}
                            onClick={() => setSelectedAccount(account)}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                  selectedAccount?.id === account.id
                                    ? 'bg-[#172B4D] text-white'
                                    : 'bg-[#F5F8FC] text-[#172B4D]'
                                }`}>
                                  <Building2 className="w-6 h-6" />
                                </div>
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold text-[#172B4D] text-lg">{account.bank_name}</p>
                                    {selectedAccount?.id === account.id && (
                                      <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        className="w-2 h-2 bg-[#F4C95D] rounded-full"
                                      />
                                    )}
                                  </div>
                                  <p className="text-sm text-[#24344D]">{account.account_holder_name}</p>
                                  <p className="text-lg font-bold text-[#172B4D]">{account.account_number}</p>
                                  {account.branch_name && (
                                    <p className="text-sm text-[#24344D]">Branch: {account.branch_name}</p>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyToClipboard(account.account_number);
                                }}
                                className={`p-2 rounded-lg transition ${
                                  copied
                                    ? 'bg-[#F4C95D]/20 text-[#172B4D]'
                                    : 'text-[#24344D] hover:bg-[#F5F8FC]'
                                }`}
                              >
                                {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 bg-[#F5F8FC] rounded-xl text-center">
                        <p className="text-[#24344D]">No bank accounts available for this currency. Please contact our support team.</p>
                      </div>
                    )}
                  </div>

                  {/* Upload Receipt */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold text-[#172B4D]">Upload Receipt</h3>
                      <p className="text-sm text-[#24344D] mt-1">Provide the transfer details shown on your receipt. These details are not treated as verified until an administrator checks the bank credit.</p>
                    </div>

                    
                    {!file ? (
                      <motion.div
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                        animate={dragActive ? { scale: 1.02 } : { scale: 1 }}
                        transition={{ duration: 0.2 }}
                        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
                          dragActive
                            ? 'border-[#172B4D] bg-[#F5F8FC]'
                            : 'border-[#E7ECF2] hover:border-[#172B4D]/50 hover:bg-[#F5F8FC]/50'
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={handleFileInput}
                          className="hidden"
                        />
                        
                        <motion.div
                          animate={dragActive ? { y: [0, -5, 0] } : {}}
                          transition={{ duration: 1, repeat: dragActive ? Infinity : 0 }}
                          className="space-y-4"
                        >
                          <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
                            dragActive ? 'bg-[#F4C95D]/20' : 'bg-[#F5F8FC]'
                          }`}>
                            <Upload className={`w-8 h-8 ${dragActive ? 'text-[#172B4D]' : 'text-[#172B4D]'}`} />
                          </div>
                          <div>
                            <p className="text-[#172B4D] font-semibold text-lg">
                              {dragActive ? 'Drop Your File Here' : 'Drag & Drop Your Receipt'}
                            </p>
                            <p className="text-sm text-[#24344D] mt-2">
                              Drop your image or PDF file here, or{' '}
                              <button
                                onClick={() => fileInputRef.current?.click()}
                                className="text-[#172B4D] font-semibold hover:underline"
                              >
                                browse files
                              </button>
                            </p>
                          </div>
                          <p className="text-xs text-[#24344D]">
                            JPG · JPEG · PNG · PDF · Max 10MB
                          </p>
                        </motion.div>
                      </motion.div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="border border-[#E7ECF2] rounded-xl p-4 bg-[#F5F8FC]"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {filePreview ? (
                              <img src={filePreview} alt="Receipt" className="w-12 h-12 object-cover rounded-lg" />
                            ) : (
                              <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                                {getFileIcon()}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[#172B4D]">{file.name}</p>
                              <p className="text-sm text-[#24344D]">{formatFileSize(file.size)}</p>
                              <p className="text-xs text-[#24344D]">{file.type}</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {filePreview && (
                              <button
                                onClick={() => setShowPreview(true)}
                                className="p-2 text-[#24344D] hover:bg-white rounded-lg transition"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={replaceFile}
                              className="p-2 text-[#24344D] hover:bg-white rounded-lg transition"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                            <button
                              onClick={removeFile}
                              className="p-2 text-[#24344D] hover:bg-white rounded-lg transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Upload Progress */}
                  {uploading && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[#24344D]">Uploading...</span>
                        <span className="text-[#24344D]">{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-[#E7ECF2] rounded-full h-2">
                        <motion.div
                          className="bg-[#172B4D] h-2 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${uploadProgress}%` }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    </div>
                  )}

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
                    className="w-full py-4 px-6 bg-[#172B4D] text-white font-semibold rounded-xl hover:bg-[#24344D] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2 group"
                  >
                    {uploading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        Submit Donation
                        <span className="group-hover:translate-x-1 transition-transform">→</span>
                      </>
                    )}
                  </button>
                  
                  <p className="text-center text-xs text-[#24344D]">
                    Your receipt will be reviewed by our admin team.
                  </p>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreview && filePreview && (
          <motion.div
            key="receipt-preview-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80"
            onClick={() => setShowPreview(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-4xl max-h-[90vh] overflow-auto bg-white rounded-lg p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowPreview(false)}
                className="absolute top-4 right-4 p-2 bg-white rounded-full shadow-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
              <img src={filePreview} alt="Receipt Preview" className="max-w-full h-auto" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
