import type { LabPanel } from './nutrition';

export type LabField = Exclude<keyof LabPanel, 'id' | 'clientId' | 'date' | 'note'>;

/** Blood values kept on the web panel, in the order a dietitian reads them. */
export const LAB_FIELDS: readonly { key: LabField; label: string; unit: string }[] = [
  { key: 'fastingGlucoseMgDl', label: 'Açlık glukozu', unit: 'mg/dL' },
  { key: 'fastingInsulinUiuMl', label: 'Açlık insülini', unit: 'µIU/mL' },
  { key: 'hba1cPct', label: 'HbA1c', unit: '%' },
  { key: 'triglyceridesMgDl', label: 'Trigliserid', unit: 'mg/dL' },
  { key: 'hdlMgDl', label: 'HDL', unit: 'mg/dL' },
  { key: 'ldlMgDl', label: 'LDL', unit: 'mg/dL' },
  { key: 'ferritinNgMl', label: 'Ferritin', unit: 'ng/mL' },
  { key: 'vitaminDNgMl', label: 'D vitamini', unit: 'ng/mL' },
  { key: 'vitaminB12PgMl', label: 'B12 vitamini', unit: 'pg/mL' },
  { key: 'tshMiuL', label: 'TSH', unit: 'mIU/L' },
  { key: 'uricAcidMgDl', label: 'Ürik asit', unit: 'mg/dL' },
  { key: 'crpMgL', label: 'CRP', unit: 'mg/L' },
];
