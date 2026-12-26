import { useLocalSearchParams, useRouter } from 'expo-router';

import { ChecklistRun } from '@/components/checklist-run';
import { MissingList } from '@/components/missing-list';
import { useBack } from '@/hooks/use-back';
import { useChecklist } from '@/storage/store';

export default function ChecklistScreen() {
  const router = useRouter();
  const back = useBack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const checklist = useChecklist(id);
  const edit = () => router.push({ pathname: '/edit/[id]', params: { id } });

  if (!checklist) return <MissingList />;
  return <ChecklistRun checklist={checklist} onBack={back} onEdit={edit} />;
}
