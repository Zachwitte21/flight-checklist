import emergency from '../../content/checklists/sample-emergency.json';
import landing from '../../content/checklists/sample-landing.json';
import preflight from '../../content/checklists/sample-preflight.json';
import takeoff from '../../content/checklists/sample-takeoff.json';

import type { IconName } from '@/constants/icons';

type Bundled = {
  icon: IconName;
  checklist: {
    id: string;
    title: string;
    sample?: boolean;
    sections: { items: { id: string; challenge: string; response: string }[] }[];
  };
};

// Shown in this order, emergency first.
export const BUNDLED: Bundled[] = [
  { icon: 'siren', checklist: emergency },
  { icon: 'plane-takeoff', checklist: takeoff },
  { icon: 'plane-landing', checklist: landing },
  { icon: 'clipboard-check', checklist: preflight },
];
