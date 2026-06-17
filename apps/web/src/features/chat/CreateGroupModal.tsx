import { FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '../../lib/api';
import { Button } from '../../components/Button';
import { useUIStore } from '../../store/ui';
import { conversationKeys } from './queries';

export function CreateGroupModal() {
  const queryClient = useQueryClient();
  const open = useUIStore((state) => state.isCreateGroupOpen);
  const setOpen = useUIStore((state) => state.setCreateGroupOpen);
  const setActive = useUIStore((state) => state.setActiveConversation);
  const [name, setName] = useState('Pastel Squad');
  const [memberEmailQuery, setMemberEmailQuery] = useState('');
  const mutation = useMutation({
    mutationFn: api.createGroup,
    onSuccess: ({ conversation }) => {
      queryClient.invalidateQueries({ queryKey: conversationKeys.all });
      setActive(conversation.id);
      setOpen(false);
    },
  });
  if (!open) return null;

  function submit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate({ name, avatarUrl: 'emoji:🥳', memberIds: [] });
  }

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-black/30 p-4">
      <form onSubmit={submit} className="soft-panel w-full max-w-md rounded-[1.5rem] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black">Create group</h2>
          <button type="button" aria-label="Close" className="rounded-xl p-2 hover:bg-[var(--surface-2)]" onClick={() => setOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <input className="mb-3 w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none" value={name} onChange={(e) => setName(e.target.value)} placeholder="Group name" />
        <input className="mb-4 w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none" value={memberEmailQuery} onChange={(e) => setMemberEmailQuery(e.target.value)} placeholder="Search members after MVP seed" />
        {mutation.error ? <p className="mb-3 text-sm text-red-600">{mutation.error.message}</p> : null}
        <Button className="w-full" disabled={mutation.isPending}>Create group</Button>
      </form>
    </div>
  );
}
