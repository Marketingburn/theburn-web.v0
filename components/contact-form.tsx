'use client';

import { usePathname } from 'next/navigation';
import { CalBooking } from '@/components/cal-booking';

// Antes era un formulario; ahora se agenda directo con Cal.com en todo el sitio.
interface ContactFormProps {
  isModal?: boolean;
  onSuccess?: () => void;
  defaultNecesidad?: string;
}

export function ContactForm(_props: ContactFormProps) {
  const pathname = usePathname();
  const landing = pathname.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home';
  return <CalBooking landing={landing} />;
}
