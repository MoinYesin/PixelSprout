import React, { useEffect, useRef, useState } from 'react';
import { FolderOpen, History } from 'lucide-react';
import { listLibraryProjects, listProjectBackups, readLibraryProject, saveLibraryProject } from './libraryStorage';

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function ProjectLibrary({ current, openProject }) {
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState(current.libraryId);
  const [backups, setBackups] = useState([]);
  const [pending, setPending] = useState(true);
  const [confirmation, setConfirmation] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const initialSave = useRef(null);
  const project = projects.find(item => item.id === selected);
  const isCurrent = selected === current.libraryId;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setPending(true);
      setError('');
      setStatus('');
      setConfirmation(null);
      try {
        initialSave.current ||= saveLibraryProject(current);
        await initialSave.current;
        const [catalog, snapshots] = await Promise.all([listLibraryProjects(), listProjectBackups(selected)]);
        if (cancelled) return;
        setProjects(catalog);
        setBackups(snapshots);
      } catch {
        if (!cancelled) setError('The project library is unavailable in this browser. You can still download an editable project file.');
      } finally {
        if (!cancelled) setPending(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [current, selected]);

  async function run(action) {
    setPending(true);
    setError('');
    setStatus('');
    try { await action(); }
    catch { setError('The project could not be loaded or saved. Try again, or download an editable copy of your current project.'); }
    finally { setPending(false); }
  }

  async function loadProject() {
    const next = await readLibraryProject(selected);
    if (!next) throw new Error('Project unavailable.');
    await saveLibraryProject(current, true);
    openProject(next);
  }

  async function restore(backup) {
    const latest = isCurrent ? current : await readLibraryProject(selected);
    if (!latest) throw new Error('Project unavailable.');
    if (!isCurrent) await saveLibraryProject(current, true);
    await saveLibraryProject(latest, true);
    await saveLibraryProject(backup.project);
    openProject(backup.project);
  }

  return <div className="library-ui">
    <p>Projects and backups are saved in this browser. Download an editable project to keep a copy elsewhere.</p>
    {error && <p role="alert" className="studio-error">{error}</p>}
    {pending && <p role="status">Working with your saved projects…</p>}
    <div className="library-layout">
      <div className="library-list" role="group" aria-label="Saved projects">
        {projects.map(item => <button key={item.id} type="button" className="library-project" disabled={pending}
          aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
          <strong>{item.name}</strong>
          <small>{item.w} × {item.h} · {item.animations} {item.animations === 1 ? 'animation' : 'animations'}</small>
          {item.id === current.libraryId && <small>Currently open</small>}
        </button>)}
      </div>
      {project && <div className="library-detail">
        <h3>{project.name}</h3>
        <p>Last saved {date.format(project.updatedAt)}</p>
        <div className="library-actions">
          <button className="primary-button" onClick={() => run(loadProject)} disabled={pending || isCurrent}>
            <FolderOpen size={15} /> Open project
          </button>
          {isCurrent && <button className="secondary-button" disabled={pending} onClick={() => run(async () => {
            await saveLibraryProject(current, true);
            setBackups(await listProjectBackups(selected));
            setStatus('Backup saved.');
          })}><History size={15} /> Back up now</button>}
        </div>
        <h3>Backups</h3>
        <p>Up to 10 recent versions, with automatic backups as you work.</p>
        {status && <p role="status">{status}</p>}
        <div className="library-backups">
          {backups.map(item => <div className="library-backup" key={item.id}>
            <span><strong>{date.format(item.createdAt)}</strong><small>{item.project.name} · {item.project.w} × {item.project.h}</small></span>
            <button className="secondary-button" disabled={pending}
              aria-label={'Restore backup from ' + date.format(item.createdAt)}
              onClick={() => setConfirmation(item)}>Restore</button>
          </div>)}
        </div>
        {confirmation && <div className="library-confirmation">
          <p>Restore the version from {date.format(confirmation.createdAt)}? Your latest version will be kept as a backup.</p>
          <div className="library-actions">
            <button className="secondary-button" disabled={pending} onClick={() => setConfirmation(null)}>Cancel</button>
            <button className="primary-button" disabled={pending} onClick={() => run(() => restore(confirmation))}>Restore this version</button>
          </div>
        </div>}
      </div>}
    </div>
  </div>;
}
