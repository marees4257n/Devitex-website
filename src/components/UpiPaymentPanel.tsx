import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  QrCode,
  Send,
  Smartphone,
} from 'lucide-react';
import {
  buildUpiAppLinks,
  formatINR,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_NUMBER,
} from '../utils/commerce';

interface UpiPaymentPanelProps {
  upiId: string;
  storeName: string;
  amount: number;
  orderNumber: string;
  upiUri?: string;
  upiRef: string;
  onUpiRefChange: (val: string) => void;
  onSubmitUpiRef?: () => void;
  savingRef?: boolean;
  refSaved?: boolean;
  whatsappNumber?: string;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function UpiPaymentPanel({
  upiId,
  storeName,
  amount,
  orderNumber,
  upiUri,
  upiRef,
  onUpiRefChange,
  onSubmitUpiRef,
  savingRef = false,
  refSaved = false,
  whatsappNumber,
  onNotify,
}: UpiPaymentPanelProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const isAndroid = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /android/i.test(navigator.userAgent);
  }, []);

  const appLinks = useMemo(
    () =>
      buildUpiAppLinks({
        upiId,
        merchantName: storeName,
        amount,
        orderNumber,
      }),
    [upiId, storeName, amount, orderNumber]
  );

  const qrUri = upiUri || appLinks.universal;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrUri, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F172A',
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
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      onNotify(`UPI ID copied: ${upiId}`, 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify(`Copy manually: ${upiId}`, 'info');
    }
  };

  const waClean = (whatsappNumber || SUPPORT_WHATSAPP_NUMBER).replace(/\D/g, '') || SUPPORT_WHATSAPP_NUMBER;
  const waMessage = `Hi ${storeName}, I placed order ${orderNumber} for ${formatINR(amount)}. ${
    upiRef.trim() ? `My UPI UTR/Ref is: ${upiRef.trim()}.` : 'Sharing my UPI payment screenshot shortly.'
  }`;

  const upiApps = [
    {
      label: 'GPay',
      href: isAndroid ? appLinks.gpayAndroid : appLinks.gpay,
      aria: 'Pay with Google Pay',
    },
    {
      label: 'PhonePe',
      href: isAndroid ? appLinks.phonepeAndroid : appLinks.phonepe,
      aria: 'Pay with PhonePe',
    },
    {
      label: 'Paytm',
      href: isAndroid ? appLinks.paytmAndroid : appLinks.paytm,
      aria: 'Pay with Paytm',
    },
    {
      label: 'Any UPI',
      href: appLinks.universal,
      aria: 'Open any installed UPI payment app',
    },
  ];

  return (
    <div className="p-4 rounded-2xl border border-[#BFDBFE] dark:border-[#1E3A8A] bg-[#F8FAFC] dark:bg-[#020617] space-y-4 text-xs text-left">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
            <QrCode className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            Complete UPI Payment
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            Scan QR or tap below to open GPay, PhonePe, Paytm or any UPI app.
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-[10px] uppercase tracking-wider text-[#64748B] block">Payable</span>
          <span className="font-mono-num text-base font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
            {formatINR(amount)}
          </span>
        </div>
      </div>

      {/* Scannable QR Code Card */}
      <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-xs">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`UPI QR code to pay ${formatINR(amount)} to ${upiId}`}
            className="w-44 h-44 object-contain"
          />
        ) : (
          <div className="w-44 h-44 flex items-center justify-center rounded-lg bg-[#F8FAFC] text-[#64748B] text-[11px]">
            Generating QR…
          </div>
        )}
        <div className="text-center space-y-1">
          <p className="text-[11px] font-semibold text-[#0F172A]">
            {storeName} · <span className="font-mono-num">{orderNumber}</span>
          </p>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8]">
            <span className="font-mono-num font-semibold text-[11px]">{upiId}</span>
            <button
              type="button"
              onClick={handleCopyUpi}
              aria-label="Copy UPI ID"
              className="p-0.5 hover:text-[#1E40AF] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Direct Open UPI App CTA */}
      <div className="space-y-2">
        <a
          href={appLinks.universal}
          onClick={() => {
            onNotify('Opening UPI app chooser… On desktop, please scan the QR code above.', 'info');
          }}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <Smartphone className="w-4 h-4" />
          Open UPI App &amp; Pay {formatINR(amount)}
          <ExternalLink className="w-3.5 h-3.5 opacity-80" />
        </a>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {upiApps.map((app) => (
            <a
              key={app.label}
              href={app.href}
              aria-label={app.aria}
              onClick={() => {
                onNotify(`Opening ${app.label} for ${formatINR(amount)}…`, 'info');
              }}
              className="py-2 px-2 text-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1] transition-colors"
            >
              {app.label}
            </a>
          ))}
        </div>
        <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] text-center">
          On mobile, tapping opens your installed UPI app directly. On desktop, scan the QR code with GPay / PhonePe / Paytm.
        </p>
      </div>

      {/* Optional UTR Reference */}
      <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
        <label className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] block">
          UTR / Transaction Reference (after paying)
        </label>
        <div className="flex gap-2">
          <input
            value={upiRef}
            onChange={(e) => onUpiRefChange(e.target.value)}
            placeholder="e.g. 12-digit UPI Ref / UTR number"
            className="flex-1 min-w-0 px-3 py-2 text-xs font-mono-num rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155]"
          />
          {onSubmitUpiRef && (
            <button
              type="button"
              disabled={savingRef || upiRef.trim().length < 6}
              onClick={onSubmitUpiRef}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] disabled:opacity-40 text-[11px] font-semibold cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {savingRef ? 'Saving…' : 'Save UTR'}
            </button>
          )}
        </div>
        {refSaved ? (
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            UTR saved for store verification. Thank you!
          </p>
        ) : (
          <p className="text-[10px] text-[#64748B]">
            Enter your 6+ digit UTR number after payment so our store team can verify &amp; dispatch quickly.
          </p>
        )}
      </div>

      {/* WhatsApp confirmation link */}
      <a
        href={`https://wa.me/${waClean}?text=${encodeURIComponent(waMessage)}`}
        target="_blank"
        rel="noreferrer"
        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-[11px] font-semibold transition-colors"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        Share Payment Screenshot on WhatsApp ({SUPPORT_PHONE_DISPLAY})
      </a>
    </div>
  );
}
