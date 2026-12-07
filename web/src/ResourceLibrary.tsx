import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { CircleAlert, FileText, FlaskConical, LoaderCircle, LockKeyhole, MessageSquare, Plus, Trash2, Upload } from 'lucide-react';
import { AtlasRequestError, deleteResource, fetchUploads, uploadResource } from './api';
import type { Language, UploadedResource } from './api';
import SoilCardReader from './SoilCardReader';

const maxBytes = 5 * 1024 * 1024;
const maxDocuments = 10;

const labels = {
  en: {
    heading: 'Your resources', add: 'Add resource', close: 'Close upload form',
    privacy: 'Access to these files is tied to this browser.',
    file: 'File', formats: 'Searchable PDF, TXT, or Markdown. Up to 5 MiB and 30 PDF pages.',
    title: 'Title (optional)', titlePlaceholder: 'Uses the filename by default', language: 'Document language', auto: 'Detect automatically',
    saving: 'Adding resource…', loading: 'Loading your resources…', retry: 'Retry', empty: 'Add a file to use it as a source in the assistant.',
    uploadError: 'Could not add this resource. Try again.', loadError: 'Could not load your resources.',
    deleteError: 'Could not delete this resource. Try again.', storageError: 'Enable browser storage and use a secure connection to add resources.',
    badFile: 'Choose a searchable PDF, TXT, or Markdown file.', badSize: 'Choose a nonempty file up to 5 MiB.',
    limit: 'Your library holds 10 resources. Delete one to add another.',
    ask: 'Ask about this file', delete: 'Delete', deletePrefix: 'Delete', cancel: 'Cancel', removing: 'Deleting…', deleted: 'Resource deleted.', added: 'Resource added.',
    readSoilCard: 'Read soil card', closeSoilCard: 'Close soil card',
    confirm: 'Delete this resource from your library?', page: 'page', pages: 'pages',
  },
  kn: {
    heading: 'ನಿಮ್ಮ ಸಂಪನ್ಮೂಲಗಳು', add: 'ಸಂಪನ್ಮೂಲ ಸೇರಿಸಿ', close: 'ಅಪ್‌ಲೋಡ್ ಫಾರ್ಮ್ ಮುಚ್ಚಿ',
    privacy: 'ಈ ಫೈಲ್‌ಗಳನ್ನು ಈ ಬ್ರೌಸರ್‌ನಿಂದ ತೆರೆಯಬಹುದು.',
    file: 'ಫೈಲ್', formats: 'ಹುಡುಕಬಹುದಾದ PDF, TXT ಅಥವಾ Markdown. ಗರಿಷ್ಠ 5 MiB ಮತ್ತು 30 PDF ಪುಟಗಳು.',
    title: 'ಶೀರ್ಷಿಕೆ (ಐಚ್ಛಿಕ)', titlePlaceholder: 'ಪೂರ್ವನಿಯೋಜಿತವಾಗಿ ಫೈಲ್ ಹೆಸರು ಬಳಕೆಯಾಗುತ್ತದೆ', language: 'ದಾಖಲೆಯ ಭಾಷೆ', auto: 'ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಗುರುತಿಸಿ',
    saving: 'ಸಂಪನ್ಮೂಲವನ್ನು ಸೇರಿಸಲಾಗುತ್ತಿದೆ…', loading: 'ನಿಮ್ಮ ಸಂಪನ್ಮೂಲಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ…', retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', empty: 'ಸಹಾಯಕದಲ್ಲಿ ಮೂಲವಾಗಿ ಬಳಸಲು ಫೈಲ್ ಸೇರಿಸಿ.',
    uploadError: 'ಸಂಪನ್ಮೂಲವನ್ನು ಸೇರಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', loadError: 'ನಿಮ್ಮ ಸಂಪನ್ಮೂಲಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗಲಿಲ್ಲ.',
    deleteError: 'ಸಂಪನ್ಮೂಲವನ್ನು ಅಳಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', storageError: 'ಸಂಪನ್ಮೂಲಗಳನ್ನು ಸೇರಿಸಲು ಬ್ರೌಸರ್ ಸಂಗ್ರಹಣೆಯನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ ಮತ್ತು ಸುರಕ್ಷಿತ ಸಂಪರ್ಕ ಬಳಸಿ.',
    badFile: 'ಹುಡುಕಬಹುದಾದ PDF, TXT ಅಥವಾ Markdown ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ.', badSize: '5 MiB ವರೆಗಿನ ಖಾಲಿಯಲ್ಲದ ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ.',
    limit: 'ನಿಮ್ಮ ಗ್ರಂಥಾಲಯದಲ್ಲಿ 10 ಸಂಪನ್ಮೂಲಗಳನ್ನು ಇಡಬಹುದು. ಹೊಸದನ್ನು ಸೇರಿಸಲು ಒಂದನ್ನು ಅಳಿಸಿ.',
    ask: 'ಈ ಫೈಲ್ ಬಗ್ಗೆ ಕೇಳಿ', delete: 'ಅಳಿಸಿ', deletePrefix: 'ಅಳಿಸಿ', cancel: 'ರದ್ದುಮಾಡಿ', removing: 'ಅಳಿಸಲಾಗುತ್ತಿದೆ…', deleted: 'ಸಂಪನ್ಮೂಲವನ್ನು ಅಳಿಸಲಾಗಿದೆ.', added: 'ಸಂಪನ್ಮೂಲವನ್ನು ಸೇರಿಸಲಾಗಿದೆ.',
    readSoilCard: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿ ಓದಿ', closeSoilCard: 'ಮಣ್ಣಿನ ಚೀಟಿ ಮುಚ್ಚಿ',
    confirm: 'ಈ ಸಂಪನ್ಮೂಲವನ್ನು ನಿಮ್ಮ ಗ್ರಂಥಾಲಯದಿಂದ ಅಳಿಸಬೇಕೇ?', page: 'ಪುಟ', pages: 'ಪುಟಗಳು',
  },
};

const languageName = { en: 'English', kn: 'ಕನ್ನಡ' };
type Notice = 'added' | 'deleted' | null;

export default function ResourceLibrary({ language, onAsk, onDelete }: {
  language: Language;
  onAsk: (resource: UploadedResource) => void;
  onDelete: (id: string) => void;
}) {
  const [documents, setDocuments] = useState<UploadedResource[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [open, setOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [soilCardId, setSoilCardId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<Notice>(null);
  const mutation = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const strings = labels[language];
  const full = (documents?.length ?? 0) >= maxDocuments;

  useEffect(() => {
    const controller = new AbortController();
    fetchUploads(controller.signal).then(({ documents }) => {
      if (!controller.signal.aborted) setDocuments(documents);
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError(true);
    });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => () => mutation.current?.abort(), []);

  function retry() {
    setLoadError(false);
    setRevision((value) => value + 1);
  }

  function openForm() {
    setError('');
    setNotice(null);
    setOpen((previous) => !previous);
    if (!open) window.requestAnimationFrame(() => fileInput.current?.focus());
  }

  function failure(error: unknown, fallback: string) {
    if (error instanceof AtlasRequestError) {
      if (error.status === 0) return strings.storageError;
      if (language === 'en' && error.status < 500) return error.message;
    }
    return fallback;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.current || full) return;
    setError('');
    setNotice(null);
    const data = new FormData(event.currentTarget);
    const file = data.get('file');
    if (!(file instanceof File) || !/\.(pdf|txt|md)$/i.test(file.name)) {
      setError(strings.badFile);
      return;
    }
    if (file.size === 0 || file.size > maxBytes) {
      setError(strings.badSize);
      return;
    }
    const controller = new AbortController();
    mutation.current = controller;
    setBusy('upload');
    const documentLanguage = data.get('language');
    try {
      const resource = await uploadResource(file, String(data.get('title') ?? ''), documentLanguage === 'en' || documentLanguage === 'kn' ? documentLanguage : 'auto', controller.signal);
      if (!controller.signal.aborted) {
        setDocuments((previous) => [resource, ...(previous ?? [])]);
        setOpen(false);
        setNotice('added');
        addButton.current?.focus();
      }
    } catch (error) {
      if (!controller.signal.aborted) setError(failure(error, strings.uploadError));
    } finally {
      mutation.current = null;
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  async function remove(id: string) {
    if (mutation.current) return;
    setError('');
    setNotice(null);
    const controller = new AbortController();
    mutation.current = controller;
    setBusy(id);
    try {
      await deleteResource(id, controller.signal);
      if (!controller.signal.aborted) {
        setDocuments((previous) => previous?.filter((resource) => resource.id !== id) ?? []);
        setConfirmId(null);
        setSoilCardId((previous) => previous === id ? null : previous);
        setNotice('deleted');
        onDelete(id);
        addButton.current?.focus();
      }
    } catch (error) {
      if (!controller.signal.aborted) setError(failure(error, strings.deleteError));
    } finally {
      mutation.current = null;
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  return <section className="resource-library" aria-labelledby="resource-library-title">
    <header className="resource-header">
      <div><h2 id="resource-library-title">{strings.heading}</h2><p><LockKeyhole size={14} aria-hidden="true" />{strings.privacy}</p></div>
      <button type="button" ref={addButton} className="resource-primary" aria-expanded={open} aria-controls="resource-upload" disabled={full || busy === 'upload'} onClick={openForm}>
        <Plus size={16} aria-hidden="true" />{open ? strings.close : strings.add}
      </button>
    </header>
    {full && <p className="resource-note">{strings.limit}</p>}
    {open && <form id="resource-upload" className="resource-upload" onSubmit={(event) => void submit(event)}>
      <fieldset disabled={busy !== null}>
        <div className="resource-upload-file">
          <label htmlFor="resource-file">{strings.file}</label>
          <input id="resource-file" ref={fileInput} name="file" type="file" accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown" required aria-describedby="resource-formats" />
          <p id="resource-formats">{strings.formats}</p>
        </div>
        <div>
          <label htmlFor="resource-title">{strings.title}</label>
          <input id="resource-title" name="title" type="text" maxLength={120} placeholder={strings.titlePlaceholder} />
        </div>
        <div>
          <label htmlFor="resource-language">{strings.language}</label>
          <select id="resource-language" name="language" defaultValue="auto">
            <option value="auto">{strings.auto}</option><option value="en">English</option><option value="kn">ಕನ್ನಡ</option>
          </select>
        </div>
      </fieldset>
      <button type="submit" className="resource-primary" disabled={busy !== null || full || (documents === null && !loadError)}>
        {busy === 'upload' ? <LoaderCircle size={15} className="spinner" aria-hidden="true" /> : <Upload size={15} aria-hidden="true" />}{busy === 'upload' ? strings.saving : strings.add}
      </button>
    </form>}
    {error && <p className="resource-feedback resource-error" role="alert"><CircleAlert size={16} aria-hidden="true" />{error}</p>}
    {notice && <p className="resource-feedback" role="status">{strings[notice]}</p>}
    {loadError ? <p className="resource-feedback resource-error" role="alert"><CircleAlert size={16} aria-hidden="true" />{strings.loadError} <button type="button" onClick={retry} className="text-button">{strings.retry}</button></p>
      : documents === null ? <p className="resource-feedback" role="status"><LoaderCircle size={16} className="spinner" aria-hidden="true" />{strings.loading}</p>
      : documents.length === 0 && !open ? <p className="resource-note">{strings.empty}</p> : null}
    {documents && documents.length > 0 && <ul className="resource-list">{documents.map((resource) => <li key={resource.id}>
      <span className="source-icon" aria-hidden="true"><FileText size={16} /></span>
      <div className="resource-details">
        <strong>{resource.title}</strong>
        {resource.filename !== resource.title && <p>{resource.filename}</p>}
        <p>{languageName[resource.language]} · {Math.ceil(resource.bytes / 1024).toLocaleString(language === 'kn' ? 'kn-IN' : 'en-IN')} KiB{resource.media_type === 'application/pdf' ? ` · ${resource.page_count} ${resource.page_count === 1 ? strings.page : strings.pages}` : ''}</p>
      </div>
      {confirmId === resource.id ? <div className="resource-actions resource-confirm">
        <span>{strings.confirm}</span>
        <button type="button" className="text-button resource-delete" onClick={() => void remove(resource.id)} disabled={busy !== null}>{busy === resource.id ? strings.removing : strings.delete}</button>
        <button type="button" className="text-button" onClick={() => setConfirmId(null)} disabled={busy !== null}>{strings.cancel}</button>
      </div> : <div className="resource-actions">
        <button type="button" className="text-button" onClick={() => onAsk(resource)} disabled={busy !== null}><MessageSquare size={15} aria-hidden="true" />{strings.ask}</button>
        <button type="button" className="text-button" aria-expanded={soilCardId === resource.id} aria-controls={`soil-card-${resource.id}`} onClick={() => setSoilCardId((previous) => previous === resource.id ? null : resource.id)} disabled={busy !== null}><FlaskConical size={15} aria-hidden="true" />{soilCardId === resource.id ? strings.closeSoilCard : strings.readSoilCard}</button>
        <button type="button" className="text-button resource-delete" aria-label={`${strings.deletePrefix} ${resource.title}`} onClick={() => { setConfirmId(resource.id); setError(''); setNotice(null); }} disabled={busy !== null}><Trash2 size={15} aria-hidden="true" />{strings.delete}</button>
      </div>}
      {soilCardId === resource.id && <SoilCardReader documentId={resource.id} panelId={`soil-card-${resource.id}`} language={language} />}
    </li>)}</ul>}
  </section>;
}
