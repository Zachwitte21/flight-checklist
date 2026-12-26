import { useLocalSearchParams } from 'expo-router';

import { ListForm } from '@/components/list-form';
import { MissingList } from '@/components/missing-list';
import { updateChecklist, useChecklist } from '@/storage/store';

export default function EditListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const checklist = useChecklist(id);

  if (!checklist) return <MissingList />;
  return <ListForm title="Edit list" checklist={checklist} onSave={(name, items) => updateChecklist(id, name, items)} />;
}
