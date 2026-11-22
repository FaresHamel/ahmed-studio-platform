'use client';
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useTaskResource, taskError } from '@/hooks/tasks/useTaskResource';
import { usersService } from '@/services/users.service';
import { tasksService } from '@/services/tasks.service';
import { useAuthStore } from '@/store/auth.store';
import { TaskDialog, taskInput, taskLabel } from './TaskPrimitives';
import type { TaskAssignment, TaskItemInput } from '@/types/tasks';

export default function TaskAssignmentModal({assignment, onClose, onSaved}: {
  assignment?: TaskAssignment; onClose: () => void; onSaved: () => Promise<boolean>;
}) {
  const id = useId(); const mounted = useRef(false); const lock = useRef(false);
  const [title, setTitle] = useState(assignment?.title ?? '');
  const [due, setDue] = useState(assignment?.due_date?.slice(0, 10) ?? '');
  const [operator, setOperator] = useState<{id: string; name: string} | null>(assignment ? {id:assignment.assigned_to, name:assignment.assignee.profiles?.display_name || assignment.assignee.email} : null);
  const [items, setItems] = useState<Array<TaskItemInput & {key:string}>>([{key:'initial', task_text:'', note:'', admin_photo_url:''}]);
  const [search, setSearch] = useState(''); const query = useDebouncedValue(search.trim());
  const [pagination, setPagination] = useState({query:'', page:1}); const page = pagination.query === query ? pagination.page : 1;
  const loader = useCallback((signal: AbortSignal) => usersService.list({page, limit:5, search:query || undefined, role:'operator'}, signal), [page, query]);
  const accounts = useTaskResource(`task-operators:${query}:${page}`, loader);
  const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => { mounted.current = true; return () => {mounted.current = false;}; }, []);
  function changeItem(key: string, field: keyof TaskItemInput, value: string) {
    setItems((old) => old.map((item) => item.key === key ? {...item, [field]:value} : item));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const actor = useAuthStore.getState().user;
    if (lock.current || !actor?.roles.includes('admin')) return;
    setError(null);
    if (!title.trim() || !operator || (!assignment && items.some((item) => !item.task_text.trim()))) {setError('Enter a title, select an Operator and fill every checklist item.'); return;}
    const actorId = actor.id;
    const current = () => mounted.current && useAuthStore.getState().user?.id === actorId && Boolean(useAuthStore.getState().user?.roles.includes('admin'));
    lock.current = true; setSaving(true);
    try {
      try {
        const body = {title:title.trim(), assigned_to:operator.id, due_date:due || null};
        if (assignment) await tasksService.update(assignment.id, body);
        else await tasksService.create({...body, tasks:items.map((item) => ({task_text:item.task_text.trim(), note:item.note?.trim() || null, admin_photo_url:item.admin_photo_url?.trim() || null}))});
      } catch (failure) {if (current()) setError(taskError(failure)); return;}
      if (!current()) return;
      toast.success(assignment ? 'Assignment updated.' : 'Assignment created.');
      const success = await onSaved().catch(() => false);
      if (!current()) return;
      if (!success) toast.error('Saved, but the page could not refresh.');
      onClose();
    } finally {lock.current = false; if (mounted.current) setSaving(false);}
  }
  const lastPage = Math.max(1, accounts.data?.meta.totalPages ?? 1);
  useEffect(() => { if (accounts.data && page > lastPage) setPagination({query, page:lastPage}); }, [accounts.data, lastPage, page, query]);
  return <TaskDialog title={assignment ? 'Edit assignment' : 'Create assignment'} busy={saving} onClose={() => {if (!lock.current) onClose();}}>
    <form onSubmit={(event) => void submit(event)}>
      <fieldset disabled={saving} className="min-w-0 space-y-5 p-5">
        <p className="text-xs leading-5 text-dashboard-muted">General staff work only. This does not create tape stages or start a production timer.</p>
        <div><label htmlFor={`${id}-title`} className={taskLabel}>Title</label><input id={`${id}-title`} required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={taskInput}/></div>
        <div><label htmlFor={`${id}-due`} className={taskLabel}>Due date · optional</label><input id={`${id}-due`} type="date" value={due} onChange={(e) => setDue(e.target.value)} className={taskInput}/></div>
        <div><label htmlFor={`${id}-operator`} className={taskLabel}>Search Operator accounts</label><input id={`${id}-operator`} type="search" value={search} onChange={(e) => setSearch(e.target.value)} className={taskInput}/></div>
        {operator && <p className="rounded-lg bg-dashboard-hover p-3 text-[13px]">Selected: {operator.name}</p>}
        <div className="space-y-2" aria-busy={accounts.loading}>
          {accounts.loading ? <p role="status" className="text-xs text-dashboard-muted">Loading Operators…</p> : accounts.error ? <div role="alert"><p className="text-dashboard-red">{accounts.error}</p><button type="button" onClick={() => void accounts.refresh()} className="dashboard-btn-secondary">Try again</button></div> : accounts.data?.data.map((user) => {
            const name = user.profiles?.display_name?.trim() || user.email;
            return <label key={user.id} className="flex items-start gap-3 rounded-lg border border-dashboard-border p-3 text-[13px]"><input type="radio" name={`${id}-assignee`} checked={operator?.id === user.id} disabled={user.status !== 'active'} onChange={() => setOperator({id:user.id, name})}/><span className="min-w-0 break-words">{name}<span className="mt-1 block text-xs text-dashboard-muted">{user.email}{user.status !== 'active' ? ' · Inactive' : ''}</span></span></label>;
          })}
          {!accounts.loading && !accounts.error && accounts.data?.data.length === 0 && <p className="text-xs text-dashboard-muted">No Operators found.</p>}
        </div>
        <div className="flex justify-end gap-3 text-xs"><button type="button" disabled={accounts.refreshing || page <= 1} onClick={() => setPagination({query, page:page-1})} className="dashboard-btn-secondary">Previous</button><span>{page} / {lastPage}</span><button type="button" disabled={accounts.refreshing || page >= lastPage} onClick={() => setPagination({query, page:page+1})} className="dashboard-btn-secondary">Next</button></div>
        {!assignment && <section className="space-y-4 border-t border-dashboard-border pt-4"><h3 className="text-[13px] font-semibold">Checklist</h3>
          {items.map((item, index) => <div key={item.key} className="space-y-3 rounded-lg border border-dashboard-border p-3">
            <div><label htmlFor={`${id}-${item.key}-text`} className={taskLabel}>Item {index+1}</label><input id={`${id}-${item.key}-text`} required maxLength={1000} value={item.task_text} onChange={(e) => changeItem(item.key,'task_text',e.target.value)} className={taskInput}/></div>
            <div><label htmlFor={`${id}-${item.key}-note`} className={taskLabel}>Instructions · optional</label><textarea id={`${id}-${item.key}-note`} maxLength={4000} rows={2} value={item.note || ''} onChange={(e) => changeItem(item.key,'note',e.target.value)} className={taskInput}/></div>
            <div><label htmlFor={`${id}-${item.key}-image`} className={taskLabel}>Reference image URL · optional</label><input id={`${id}-${item.key}-image`} type="url" value={item.admin_photo_url || ''} onChange={(e) => changeItem(item.key,'admin_photo_url',e.target.value)} className={taskInput}/></div>
            <button type="button" disabled={items.length <= 1} onClick={() => setItems((old) => old.filter((entry) => entry.key !== item.key))} className="text-xs text-dashboard-red">Remove item</button>
          </div>)}
          <button type="button" disabled={items.length >= 100} onClick={() => setItems((old) => [...old,{key:crypto.randomUUID(), task_text:'', note:'', admin_photo_url:''}])} className="dashboard-btn-secondary">Add checklist item</button>
        </section>}
        {assignment && <p className="text-xs text-dashboard-muted">Reassigning preserves the existing checklist and its completion history.</p>}
      </fieldset>
      {error && <p role="alert" className="px-5 pb-4 text-[13px] text-dashboard-red">{error}</p>}
      <footer className="flex justify-end gap-3 border-t border-dashboard-border p-5"><button type="button" disabled={saving} onClick={onClose} className="dashboard-btn-secondary">Cancel</button><button type="submit" disabled={saving || !operator} className="dashboard-btn-primary">{saving ? 'Saving…' : assignment ? 'Save changes' : 'Create assignment'}</button></footer>
    </form>
  </TaskDialog>;
}
