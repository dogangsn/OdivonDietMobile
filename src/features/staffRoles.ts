import type { StaffRoleKey } from '@/api/types';
import type { IconName } from '@/ui/Icon';

export const STAFF_ROLES: { key: StaffRoleKey; label: string; hint: string; icon: IconName }[] = [
  { key: 'diet-dietitian', label: 'Uzman Diyetisyen', hint: 'Danışan, plan, ölçüm ve raporların tamamı', icon: 'medkit-outline' },
  { key: 'diet-assistant', label: 'Asistan diyetisyen', hint: 'Ölçüm, plan ve görüşmeler; danışan silemez', icon: 'school-outline' },
  { key: 'diet-reception', label: 'Ön büro / sekreter', hint: 'Randevu ve mesajlar; sağlık verilerini görmez', icon: 'call-outline' },
];
