import { ListForm } from '@/components/list-form';
import { createChecklist } from '@/storage/store';

export default function NewListScreen() {
  return <ListForm title="New list" onSave={createChecklist} />;
}
