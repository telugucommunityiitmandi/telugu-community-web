"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";

export default function PaymentQr({ value }: { value: string }) {
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  if (!desktop) return null;

  return (
    <figure className="w-fit border border-[var(--bd)] bg-white p-3">
      <QRCodeSVG value={value} size={176} level="M" />
      <figcaption className="mt-2 text-center text-xs text-[#1E1512]">Scan to pay with UPI</figcaption>
    </figure>
  );
}
