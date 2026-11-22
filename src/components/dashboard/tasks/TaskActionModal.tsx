'use client';
import { useId, useState, type FormEvent } from 'react';
import { TaskDialog, taskInput, taskLabel } from './TaskPrimitives';
import type { TaskAssignment, TaskItem } from '@/types/tasks';
export type TaskAction = {kind:'add'} | {kind:'edit' | 'proof' | 'remove'; item:TaskItem} | {kind:'delete'};
export interface TaskActionValues { task_text:string; note:string | null; admin_photo_url:string | null; proof_photo_url:string | null; }
export default function TaskActionModal({action, assignment, busy, error, onClose, onSubmit}: {
  action:TaskAction; assignment:TaskAssignment; busy:boolean; error?:string | null; onClose:()=>void;
  onSubmit:(values:TaskActionValues)=>Promise<boolean>;
}) {
  const id = useId(); const item = 'item' in action ? action.item : null;
  const [text,setText]=useState(item?.task_text ?? ''); const [note,setNote]=useState(item?.note ?? '');
  const [image,setImage]=useState(item?.admin_photo_url ?? ''); const [proof,setProof]=useState(item?.proof_photo_url ?? '');
  const [validation,setValidation]=useState<string | null>(null);
  const editing=action.kind==='add' || action.kind==='edit';
  const title={add:'Add checklist item',edit:'Edit checklist item',proof:'Update proof image',remove:'Delete checklist item',delete:'Delete assignment'}[action.kind];
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(busy)return;
    if(editing && !text.trim()){setValidation('Enter the checklist instruction.');return;}
    const saved=await onSubmit({task_text:text.trim(),note:note.trim() || null,admin_photo_url:image.trim() || null,proof_photo_url:proof.trim() || null});
    if(saved)onClose();
  }
  return <TaskDialog title={title} busy={busy} onClose={onClose}><form onSubmit={(e)=>void submit(e)}>
    <fieldset disabled={busy} className="min-w-0 space-y-4 p-5">
      {editing && <>
        <div><label htmlFor={`${id}-text`} className={taskLabel}>Instruction</label><input id={`${id}-text`} required maxLength={1000} value={text} onChange={(e)=>setText(e.target.value)} className={taskInput}/></div>
        <div><label htmlFor={`${id}-note`} className={taskLabel}>Notes · optional</label><textarea id={`${id}-note`} maxLength={4000} rows={3} value={note} onChange={(e)=>setNote(e.target.value)} className={taskInput}/></div>
        <div><label htmlFor={`${id}-image`} className={taskLabel}>Reference image URL · optional</label><input id={`${id}-image`} type="url" value={image} onChange={(e)=>setImage(e.target.value)} className={taskInput}/></div>
      </>}
      {action.kind==='proof' && <><p className="text-[13px]">{item?.task_text}</p><div><label htmlFor={`${id}-proof`} className={taskLabel}>Proof image URL</label><input id={`${id}-proof`} type="url" value={proof} onChange={(e)=>setProof(e.target.value)} className={taskInput}/></div><p className="text-xs text-dashboard-muted">Clear the field to remove the proof image. Completion stays unchanged.</p></>}
      {action.kind==='remove' && <p className="text-[13px] leading-6">Delete checklist item “{item?.task_text}”? This cannot be undone. History remains saved.</p>}
      {action.kind==='delete' && <p className="text-[13px] leading-6">Delete “{assignment.title}” and all its checklist items? Login accounts are kept and audit history remains saved. This cannot be undone.</p>}
      {(validation || error) && <p role="alert" className="text-[13px] text-dashboard-red">{validation || error}</p>}
    </fieldset>
    <footer className="flex justify-end gap-3 border-t border-dashboard-border p-5"><button type="button" disabled={busy} onClick={onClose} className="dashboard-btn-secondary">Cancel</button><button type="submit" disabled={busy} className={action.kind==='remove'||action.kind==='delete'?'dashboard-btn-secondary text-dashboard-red':'dashboard-btn-primary'}>{busy?'Saving…':action.kind==='remove'||action.kind==='delete'?'Confirm deletion':'Save'}</button></footer>
  </form></TaskDialog>;
}
