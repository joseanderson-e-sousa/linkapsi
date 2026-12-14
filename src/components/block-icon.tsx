import { CalendarDays, Globe, HeartHandshake, Camera, Link, Mail, MapPin, MessageCircle, Phone, FileText, Video } from 'lucide-react';
import type { IconId } from '@/lib/domain/appearance';
export const iconCatalog = {
  none: { label: 'Sem ícone', component: null },
  link: { label: 'Link', component: Link },
  phone: { label: 'Telefone', component: Phone },
  instagram: { label: 'Instagram', component: Camera },
  contact: { label: 'WhatsApp / contato', component: MessageCircle },
  calendar: { label: 'Agendamento', component: CalendarDays },
  location: { label: 'Localização', component: MapPin },
  website: { label: 'Site', component: Globe },
  email: { label: 'E-mail', component: Mail },
  video: { label: 'Vídeo', component: Video },
  content: { label: 'Conteúdo', component: FileText },
  care: { label: 'Atendimento', component: HeartHandshake },
};
export function BlockIcon({ id, size = 24 }: { id: IconId; size?: number }) {
  const Icon = iconCatalog[id]?.component;
  return Icon ? <Icon size={size} aria-hidden="true"/> : null;
}
