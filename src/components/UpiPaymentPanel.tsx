import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  MessageCircle,
  QrCode,
} from 'lucide-react';
import {
  buildUpiQrUri,
  formatINR,
  isValidUpiId,
  normalizeUpiId,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_NUMBER,
} from '../utils/commerce';

interface UpiPaymentPanelProps {
  upiId: string;
  storeName: string;
  amount: number;
  orderNumber: string;
  upiUri?: string;
  whatsappNumber?: string;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function UpiPaymentPanel({
  upiId,
  storeName,
  amount,
  orderNumber,
  whatsappNumber,
  onNotify,
}: UpiPaymentPanelProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedAmt, setCopiedAmt] = useState(false);

  const normalizedUpi = useMemo(() => normalizeUpiId(upiId), [upiId]);
  const validUpi = useMemo(() => isValidUpiId(normalizedUpi), [normalizedUpi]);
  const safeAmount = Math.max(0, Number(amount) || 0);
  const exactAmount = safeAmount.toFixed(2);

  const qrUri = useMemo(
    () =>
      validUpi && safeAmount > 0
        ? buildUpiQrUri({
            upiId: normalizedUpi,
            merchantName: storeName,
            amount: safeAmount,
            orderNumber,
          })
        : '',
    [validUpi, normalizedUpi, storeName, safeAmount, orderNumber]
  );

  useEffect(() => {
    if (!qrUri) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(qrUri, {
      width: 400,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [qrUri]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(normalizedUpi);
      setCopiedUpi(true);
      onNotify(`UPI ID copied: ${normalizedUpi}`, 'success');
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      onNotify(`Copy manually: ${normalizedUpi}`, 'info');
    }
  };

  const handleCopyAmount = async () => {
    try {
      await navigator.clipboard.writeText(exactAmount);
      setCopiedAmt(true);
      onNotify(`Amount copied: ₹${exactAmount}`, 'success');
      window.setTimeout(() => setCopiedAmt(false), 1800);
    } catch {
      onNotify(`Exact amount: ₹${exactAmount}`, 'info');
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `DEVITEX-UPI-${orderNumber || 'QR'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('QR saved! Note: GPay may cap gallery scans; live scan or Buy Now works best.', 'info');
  };

  const waClean = (whatsappNumber || SUPPORT_WHATSAPP_NUMBER).replace(/\D/g, '') || SUPPORT_WHATSAPP_NUMBER;
  const waMessage = `Hi ${storeName}, I paid for order ${orderNumber} (${formatINR(amount)}) via UPI (${normalizedUpi}). Sharing my payment screenshot here.`;

  return (
    <div className="p-4 rounded-2xl border border-[#BFDBFE] dark:border-[#1E3A8A] bg-[#F8FAFC] dark:bg-[#020617] space-y-4 text-xs text-left">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
            <QrCode className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            Scan QR or Tap Buy Now
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            Scan live with GPay, PhonePe, or Paytm — exact amount is pre-filled.
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-[10px] uppercase tracking-wider text-[#64748B] block">Amount</span>
          <span className="font-mono-num text-base font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
            {formatINR(safeAmount)}
          </span>
        </div>
      </div>

      {!validUpi && (
        <div className="p-3 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 flex items-start gap-2 text-[11px]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            UPI ID <strong>{normalizedUpi}</strong> looks incomplete (missing <code>@bank</code> handle like <code>@sib</code>). Please update it in Admin Settings before scanning in GPay.
          </p>
        </div>
      )}

      {/* Scannable QR Code Card */}
      <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-xs">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`UPI QR code to pay ${formatINR(safeAmount)} to ${normalizedUpi}`}
            className="w-60 h-60 object-contain bg-white"
            style={{ imageRendering: 'pixelated' }}
          />
        ) : (
          <div className="w-60 h-60 flex items-center justify-center rounded-lg bg-[#F8FAFC] text-[#64748B] text-[11px] text-center px-4">
            {!validUpi
              ? 'Valid @bank UPI ID required for QR'
              : safeAmount <= 0
              ? 'Order amount must be greater than ₹0'
              : 'Generating QR…'}
          </div>
        )}
        <div className="text-center space-y-2 w-full">
          <p className="text-[11px] font-semibold text-[#0F172A]">
            {storeName} · <span className="font-mono-num">{orderNumber}</span>
          </p>
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8]">
              <span className="font-mono-num font-semibold text-[11px]">{normalizedUpi}</span>
              <button
                type="button"
                onClick={handleCopyUpi}
                aria-label="Copy UPI ID"
                className="p-0.5 hover:text-[#1E40AF] cursor-pointer"
              >
                {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopyAmount}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#0F172A] font-mono-num text-[11px] font-semibold cursor-pointer"
            >
              {copiedAmt ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              ₹{exactAmount}
            </button>
            {qrDataUrl && (
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#334155] text-[11px] font-semibold cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Save QR
              </button>
            )}
          </div>
          <p className="text-[10px] text-[#64748B] leading-snug">
            On mobile? Tap <strong>Buy Now</strong> below to open GPay directly. If GPay asks to enter amount, type <strong>₹{exactAmount}</strong>.
          </p>
        </div>
      </div>

      {/* Optional WhatsApp screenshot link */}
      <a
        href={`https://wa.me/${waClean}?text=${encodeURIComponent(waMessage)}`}
        target="_blank"
        rel="noreferrer"
        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-[11px] font-semibold transition-colors"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        Need Help? WhatsApp ({SUPPORT_PHONE_DISPLAY})
      </a>
    </div>
  );
}
