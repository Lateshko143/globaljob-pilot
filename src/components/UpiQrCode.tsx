import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface UpiQrCodeProps {
  upiLink: string;
  size?: number;
  label?: string;
}

export function UpiQrCode({ upiLink, size = 212, label = 'Scan with Paytm, GPay, PhonePe or BHIM' }: UpiQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [err, setErr] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiLink, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setErr('');
        }
      })
      .catch(() => {
        if (active) setErr('Could not generate QR code');
      });
    return () => {
      active = false;
    };
  }, [upiLink, size]);

  if (err) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-center text-xs text-red-700">
        {err}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={label}
          width={size}
          height={size}
          className="h-auto max-w-full rounded-lg"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="animate-pulse rounded-lg bg-slate-100"
        />
      )}
      <p className="text-center text-[11px] font-medium text-slate-600">{label}</p>
    </div>
  );
}
