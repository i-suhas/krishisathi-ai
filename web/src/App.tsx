import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import {
  Activity, ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, AudioLines, BookOpen, Calculator,
  Check, ChevronRight, CircleAlert, ClipboardCheck, CloudSun, Droplet, FileText, Globe2, Leaf, LoaderCircle, Menu, Mic,
  PawPrint, Plus, RefreshCw, Search, Sprout, Square, TrendingUp, X,
} from 'lucide-react';
import { askQuestion, AtlasRequestError, fetchSources, fetchStatus } from './api';
import type { ChatResult, Language, Source, SystemStatus, UploadedResource } from './api';
import EvidenceList, { sourceHref } from './EvidenceList';
import FieldBrief from './FieldBrief';
import MarketPrices from './MarketPrices';
import ResourceLibrary from './ResourceLibrary';
import WildlifeReport from './WildlifeReport';

type View = 'assistant' | 'brief' | 'market' | 'wildlife' | 'library' | 'system';
const questionLimit = 480;
type ChatTurn = { id: number; question: string; language: Language; documentId?: string; result?: ChatResult; error?: string; resourceMissing?: boolean };
type SpeechSession = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechSession;
  webkitSpeechRecognition?: new () => SpeechSession;
};

const nav = [
  { value: 'assistant', label: 'Field assistant', kannada: 'ಕೃಷಿ ಸಹಾಯಕ', icon: Sprout },
  { value: 'brief', label: 'Field Brief', kannada: 'ಹೊಲದ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ', icon: ClipboardCheck },
  { value: 'market', label: 'Market prices', kannada: 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು', icon: TrendingUp },
  { value: 'wildlife', label: 'Wildlife report', kannada: 'ವನ್ಯಜೀವಿ ವರದಿ', icon: PawPrint },
  { value: 'library', label: 'Source library', kannada: 'ಮೂಲಗಳ ಗ್ರಂಥಾಲಯ', icon: BookOpen },
  { value: 'system', label: 'System status', kannada: 'ಸಿಸ್ಟಮ್ ಸ್ಥಿತಿ', icon: Activity },
] as const;

const suggestions = [
  { icon: Droplet, label: 'Paddy irrigation', knLabel: 'ಭತ್ತದ ನೀರಾವರಿ', question: 'What is alternate wetting and drying for paddy irrigation?', kn: 'ಭತ್ತದ ನೀರಾವರಿಯಲ್ಲಿ ಪರ್ಯಾಯ ಒದ್ದೆ ಮತ್ತು ಒಣಗಿಸುವ ವಿಧಾನ ಎಂದರೇನು?' },
  { icon: Leaf, label: 'Soil health card', knLabel: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿ', question: 'What information is on a Soil Health Card?', kn: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿಯಲ್ಲಿ ಯಾವ ಮಾಹಿತಿ ಇರುತ್ತದೆ?' },
  { icon: CloudSun, label: 'Weather in Mysuru', knLabel: 'ಮೈಸೂರಿನ ಹವಾಮಾನ', question: 'What is the current weather in Mysuru?', kn: 'ಇಂದು ಮೈಸೂರು ಹವಾಮಾನ ಹೇಗಿದೆ?', requiresWeather: true },
  { icon: Calculator, label: 'Irrigation calculator', knLabel: 'ನೀರಾವರಿ ನೀರಿನ ಲೆಕ್ಕ', question: 'How many liters is 12 mm of water over 3500 m²?', kn: '3500 ಚದರ ಮೀಟರ್‌ಗೆ 12 ಮಿಮೀ ನೀರು ಎಷ್ಟು ಲೀಟರ್?' },
];

const copy = {
  en: {
    newSession: 'New session', heroEyebrow: 'KARNATAKA', heroTitle: 'Local knowledge.\nBetter farming decisions.',
    heroText: 'Ask in English or Kannada. Explore answers backed by agricultural reference material.',
    ask: 'Ask the field assistant', subtitle: 'Type a question or use your microphone.', placeholder: 'Ask about irrigation, soil health, or crops…',
    suggestions: 'Try asking', send: 'Send question', voice: 'Start voice input', stopVoice: 'Stop listening',
    listening: 'Listening…', search: 'Search sources by title or topic', documents: 'reference documents',
    working: 'Searching the reference library…', noSources: 'Sources cited in your answers will appear here.',
    evidence: 'Evidence', browse: 'Browse source library', tools: 'Tools & usage',
    clarify: 'What would help', addDetails: 'Add details to your question', declined: 'Question declined',
    insufficient: 'Insufficient evidence', reference: 'Reference excerpt', unavailable: 'Answer model unavailable',
    prices: 'Check market prices',
    documentScope: 'Searching only', clearDocument: 'Clear document focus', askDocument: 'Ask about this file…', missingDocument: 'This resource is unavailable. Choose another file or ask across the library.',
    libraryIntro: 'Browse agricultural references, add your own files, or upload a Soil Health Card to read its results.', builtIn: 'Built-in references',
  },
  kn: {
    newSession: 'ಹೊಸ ಸಂಭಾಷಣೆ', heroEyebrow: 'ಕರ್ನಾಟಕ', heroTitle: 'ಸ್ಥಳೀಯ ಜ್ಞಾನ.\nಉತ್ತಮ ಕೃಷಿ ನಿರ್ಧಾರಗಳು.',
    heroText: 'ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಕೇಳಿ. ಕೃಷಿ ಮೂಲಗಳನ್ನು ಆಧರಿಸಿದ ಉತ್ತರಗಳನ್ನು ಪಡೆಯಿರಿ.',
    ask: 'ಕೃಷಿ ಸಹಾಯಕನನ್ನು ಕೇಳಿ', subtitle: 'ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್ರೊಫೋನ್ ಬಳಸಿ.', placeholder: 'ನೀರಾವರಿ, ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಅಥವಾ ಬೆಳೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ…',
    suggestions: 'ಇದನ್ನು ಕೇಳಿ', send: 'ಪ್ರಶ್ನೆ ಕಳುಹಿಸಿ', voice: 'ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಪ್ರಾರಂಭಿಸಿ', stopVoice: 'ಆಲಿಸುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
    listening: 'ಆಲಿಸುತ್ತಿದೆ…', search: 'ಶೀರ್ಷಿಕೆ ಅಥವಾ ವಿಷಯದ ಮೂಲಕ ಹುಡುಕಿ', documents: 'ಉಲ್ಲೇಖ ದಾಖಲೆಗಳು',
    working: 'ಉಲ್ಲೇಖಗಳ ಗ್ರಂಥಾಲಯದಲ್ಲಿ ಹುಡುಕುತ್ತಿದೆ…', noSources: 'ಉತ್ತರಗಳಲ್ಲಿ ಬಳಸಿದ ಮೂಲಗಳು ಇಲ್ಲಿ ಕಾಣುತ್ತವೆ.',
    evidence: 'ಉಲ್ಲೇಖಗಳು', browse: 'ಮೂಲಗಳ ಗ್ರಂಥಾಲಯ ನೋಡಿ', tools: 'ಸಾಧನಗಳು ಮತ್ತು ಬಳಕೆ',
    clarify: 'ಬೇಕಾದ ಮಾಹಿತಿ', addDetails: 'ಪ್ರಶ್ನೆಗೆ ವಿವರಗಳನ್ನು ಸೇರಿಸಿ', declined: 'ಪ್ರಶ್ನೆಯನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ',
    insufficient: 'ಸಾಕಷ್ಟು ಆಧಾರವಿಲ್ಲ', reference: 'ಮೂಲದ ಆಯ್ದ ಭಾಗ', unavailable: 'ಉತ್ತರ ಮಾದರಿ ಲಭ್ಯವಿಲ್ಲ',
    prices: 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳನ್ನು ನೋಡಿ',
    documentScope: 'ಈ ಫೈಲ್‌ನಲ್ಲಿ ಮಾತ್ರ ಹುಡುಕಲಾಗುತ್ತದೆ', clearDocument: 'ಫೈಲ್ ಆಯ್ಕೆ ತೆರವುಗೊಳಿಸಿ', askDocument: 'ಈ ಫೈಲ್ ಬಗ್ಗೆ ಕೇಳಿ…', missingDocument: 'ಈ ಸಂಪನ್ಮೂಲ ಲಭ್ಯವಿಲ್ಲ. ಬೇರೊಂದು ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಗ್ರಂಥಾಲಯದಲ್ಲಿ ಕೇಳಿ.',
    libraryIntro: 'ಕೃಷಿ ಉಲ್ಲೇಖಗಳನ್ನು ನೋಡಿ, ನಿಮ್ಮ ಫೈಲ್‌ಗಳನ್ನು ಸೇರಿಸಿ ಅಥವಾ ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಫಲಿತಾಂಶ ಓದಿ.', builtIn: 'ಅಂತರ್ನಿರ್ಮಿತ ಉಲ್ಲೇಖಗಳು',
  },
};

const languageName = { en: 'English', kn: 'ಕನ್ನಡ' };

function currentView(): View {
  const hash = window.location.hash.slice(1);
  return hash === 'brief' || hash === 'market' || hash === 'wildlife' || hash === 'library' || hash === 'system' ? hash : 'assistant';
}

function initialLanguage(): Language {
  try { return localStorage.getItem('nela-language') === 'kn' ? 'kn' : 'en'; }
  catch { return 'en'; }
}

function statusLabel(status: SystemStatus | null, error: boolean) {
  if (error) return 'API unavailable';
  if (!status) return 'Checking system';
  if (status.status === 'ready') return 'System ready';
  return status.documents > 0 ? 'Source search available' : 'System warming up';
}

function SourceCard({ source, index, showExcerpt = true, language = 'en' }: { source: Source; index?: number; showExcerpt?: boolean; language?: Language }) {
  const href = sourceHref(source.url);
  const local = href === '/#library';
  return (
    <article className="source-card">
      <div className="source-icon" aria-hidden="true">{typeof index === 'number' ? `${index + 1}`.padStart(2, '0') : <FileText size={16} />}</div>
      <div className="source-copy">
        <h3>{href ? <a href={href} target={local ? undefined : '_blank'} rel={local ? undefined : 'noreferrer'}>{source.title}<ArrowUpRight size={14} aria-hidden="true" /></a> : source.title}</h3>
        <p>{languageName[source.language]}{source.page ? ` · ${language === 'kn' ? 'ಪುಟ' : 'Page'} ${source.page}` : ''}{source.origin === 'upload' ? (language === 'kn' ? ' · ಸೇರಿಸಿದ ಫೈಲ್' : ' · Uploaded resource') : ''}</p>
        {showExcerpt && source.excerpt && <details><summary>Read excerpt</summary><p>{source.excerpt}</p></details>}
      </div>
    </article>
  );
}

function ResponseBody({ answer }: { answer: string }) {
  const blocks = answer.trim().split(/\n\s*\n/);
  return <div className="response-body">{blocks.map((block, index) => (
    <p key={index}>{block.split(/(\*\*[^*]+\*\*)/).map((part, partIndex) => (
      part.startsWith('**') && part.endsWith('**') ? <strong key={partIndex}>{part.slice(2, -2)}</strong> : part
    ))}</p>
  ))}</div>;
}

function Answer({ result, onClarify }: { result: ChatResult; onClarify: () => void }) {
  const strings = copy[result.language];
  const evidence = result.evidence ?? [];
  const status = {
    answered: result.answer_mode === 'extractive' ? strings.reference : '',
    insufficient_evidence: strings.insufficient,
    rejected: strings.declined,
    model_unavailable: strings.unavailable,
  }[result.status];
  const abstained = result.status === 'insufficient_evidence' || result.status === 'rejected';

  return <>
    {status && <span className={`answer-status ${abstained ? 'answer-abstained' : ''}`}><CircleAlert size={14} aria-hidden="true" />{status}</span>}
    {evidence.length > 0 ? <EvidenceList items={evidence} sources={result.citations} language={result.language} /> : <>
      <ResponseBody answer={result.answer} />
      {result.citations.length > 0 && <details className="answer-citations"><summary>{result.citations.length} {result.citations.length === 1 ? 'source' : 'sources'}</summary><div>{result.citations.map((source, index) => <SourceCard key={`${source.id}-${index}`} source={source} index={index} language={result.language} />)}</div></details>}
    </>}
    {result.clarification && <div className="answer-clarification"><strong>{strings.clarify}</strong><p>{result.clarification}</p><button className="text-button" type="button" onClick={onClarify}>{strings.addDetails}<ArrowRight size={14} /></button></div>}
  </>;
}

function App() {
  const [language, setLanguage] = useState(initialLanguage);
  const [view, setView] = useState(currentView);
  const [menuOpen, setMenuOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [pending, setPending] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [systemError, setSystemError] = useState(false);
  const [systemLoading, setSystemLoading] = useState(true);
  const [sources, setSources] = useState<Source[] | null>(null);
  const [sourcesError, setSourcesError] = useState(false);
  const [sourceQuery, setSourceQuery] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState<'all' | Language>('all');
  const [focusedDocument, setFocusedDocument] = useState<Pick<UploadedResource, 'id' | 'title'> | null>(null);
  const session = useRef<SpeechSession | null>(null);
  const request = useRef<AbortController | null>(null);
  const statusRequest = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const input = useRef<HTMLTextAreaElement>(null);
  const mainContent = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const latestMessage = useRef<HTMLDivElement>(null);
  const strings = copy[language];
  const lastResult = [...turns].reverse().find((turn) => turn.result)?.result;
  const citations = lastResult?.citations ?? [];
  const currentStatus = statusLabel(system, systemError);
  const filteredSources = (sources ?? []).filter((source) => (
    (sourceLanguage === 'all' || sourceLanguage === source.language) &&
    `${source.title} ${source.excerpt ?? ''}`.toLocaleLowerCase().includes(sourceQuery.trim().toLocaleLowerCase())
  ));

  function reloadStatus() {
    statusRequest.current?.abort();
    const controller = new AbortController();
    statusRequest.current = controller;
    setSystemLoading(true);
    fetchStatus(controller.signal).then((result) => {
      setSystem(result);
      setSystemError(false);
    }).catch(() => {
      if (!controller.signal.aborted) setSystemError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setSystemLoading(false);
    });
  }

  useEffect(() => {
    function hashChanged() { setView(currentView()); setMenuOpen(false); }
    window.addEventListener('hashchange', hashChanged);
    reloadStatus();
    const timer = window.setInterval(reloadStatus, 45_000);
    return () => {
      window.removeEventListener('hashchange', hashChanged);
      window.clearInterval(timer);
      request.current?.abort();
      statusRequest.current?.abort();
      session.current?.abort();
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    try { localStorage.setItem('nela-language', language); } catch { /* Preferences remain active for this session. */ }
  }, [language]);

  useEffect(() => {
    const controller = new AbortController();
    if (view === 'library') {
      setSourcesError(false);
      fetchSources(controller.signal)
        .then(({ sources }) => setSources(sources))
        .catch(() => { if (!controller.signal.aborted) setSourcesError(true); });
    }
    return () => controller.abort();
  }, [view]);

  useEffect(() => {
    if (turns.length && view === 'assistant') latestMessage.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns.length, pending, view]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  function go(nextView: View) {
    window.location.hash = nextView === 'assistant' ? '' : nextView;
    setView(nextView);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (menuOpen) mainContent.current?.focus({ preventScroll: true });
  }

  function clarify(previousQuestion: string) {
    setQuestion((draft) => draft || `${previousQuestion.slice(0, questionLimit - 1)} `);
    window.requestAnimationFrame(() => {
      const field = input.current;
      field?.focus();
      if (field) field.setSelectionRange(field.value.length, field.value.length);
    });
  }

  function clearSession() {
    request.current?.abort();
    request.current = null;
    session.current?.abort();
    setTurns([]);
    setQuestion('');
    setVoiceError('');
    setPending(null);
    setFocusedDocument(null);
    go('assistant');
  }

  function focusResource(resource: UploadedResource) {
    setFocusedDocument({ id: resource.id, title: resource.title });
    go('assistant');
    window.requestAnimationFrame(() => input.current?.focus());
  }

  function clearDeletedFocus(id: string) {
    setFocusedDocument((previous) => previous?.id === id ? null : previous);
  }

  function changeLanguage(nextLanguage: Language) {
    if (language === nextLanguage) return;
    session.current?.stop();
    setVoiceError('');
    setLanguage(nextLanguage);
  }

  function toggleVoice() {
    if (listening) { session.current?.stop(); return; }
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError(language === 'kn' ? 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ. ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ.' : 'Voice input is unavailable in this browser. You can type your question.');
      input.current?.focus();
      return;
    }
    setVoiceError('');
    const recognition = new Recognition();
    const prefix = question.trim();
    session.current = recognition;
    recognition.lang = language === 'kn' ? 'kn-IN' : 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join(' ').trim();
      setQuestion([prefix, transcript].filter(Boolean).join(' ').slice(0, questionLimit));
    };
    recognition.onerror = ({ error }) => {
      if (error !== 'aborted') {
        const denied = error === 'not-allowed' || error === 'service-not-allowed';
        setVoiceError(language === 'kn'
          ? 'ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ. ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ.'
          : denied ? 'Allow microphone access in your browser to use voice input.' : 'Voice input stopped. Check your microphone or type your question.');
      }
      setListening(false);
    };
    recognition.onend = () => {
      if (session.current === recognition) session.current = null;
      setListening(false);
    };
    try { recognition.start(); setListening(true); }
    catch { session.current = null; setVoiceError('Could not start the microphone. You can type your question.'); }
  }

  async function submit(text: string, retry?: ChatTurn) {
    const clean = text.trim();
    if (!clean || request.current) return;
    session.current?.stop();
    setVoiceError('');
    const id = retry?.id ?? nextId.current++;
    const turnLanguage = retry?.language ?? language;
    const documentId = retry ? retry.documentId : focusedDocument?.id;
    const controller = new AbortController();
    request.current = controller;
    setPending(id);
    if (!retry) setQuestion('');
    setTurns((previous) => retry ? previous.map((turn) => turn.id === id ? { ...turn, error: undefined } : turn) : [...previous, { id, question: clean, language: turnLanguage, documentId }]);
    try {
      const result = await askQuestion(clean, turnLanguage, controller.signal, documentId);
      setTurns((previous) => previous.map((turn) => turn.id === id ? { ...turn, result } : turn));
    } catch (error) {
      const resourceMissing = Boolean(documentId && error instanceof AtlasRequestError && error.status === 404);
      if (resourceMissing && documentId) {
        clearDeletedFocus(documentId);
        setQuestion((previous) => previous || clean);
      }
      setTurns((previous) => previous.map((turn) => turn.id === id ? {
        ...turn,
        resourceMissing,
        error: resourceMissing ? copy[turnLanguage].missingDocument : controller.signal.aborted ? 'Request stopped.' : 'The assistant could not connect. Try sending your question again.',
      } : turn));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(null);
        input.current?.focus({ preventScroll: true });
      }
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(question);
  }

  function handleComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit(question);
    }
  }

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); mainContent.current?.focus(); }}>Skip to main content</a>
      {menuOpen && <button type="button" className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`} aria-label="Workspace navigation">
        <button type="button" className="brand" onClick={() => go('assistant')} aria-label="NelaNudi home">
          <span className="brand-icon"><Sprout size={23} strokeWidth={1.7} /></span>
          <span><strong>NelaNudi</strong><small>FIELD INTELLIGENCE</small></span>
        </button>
        <button type="button" className="new-session" onClick={clearSession}><Plus size={17} />{strings.newSession}</button>
        <div className="navigation-group">
          <p className="sidebar-heading">{language === 'kn' ? 'ಕಾರ್ಯಕ್ಷೇತ್ರ' : 'WORKSPACE'}</p>
          <nav aria-label="Primary navigation">
            {nav.map(({ icon: Icon, label, kannada, value }) => (
              <button key={value} type="button" onClick={() => go(value)} aria-current={view === value ? 'page' : undefined} className={`nav-item ${view === value ? 'nav-active' : ''}`}>
                <Icon size={18} strokeWidth={1.75} /><span>{language === 'kn' ? kannada : label}</span>{view === value && <ChevronRight className="nav-chevron" size={15} />}
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <button type="button" className="sidebar-status" onClick={() => go('system')}>
            <span className={`status-dot ${system?.status === 'ready' && !systemError ? 'status-ready' : 'status-pending'}`} />
            <span>{currentStatus}</span><ArrowUpRight size={14} />
          </button>
          <div className="sidebar-footnote">Karnataka, India <span>ಕನ್ನಡ</span></div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-context">
            <button ref={menuButton} type="button" className="mobile-menu icon-button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
            <span className="topbar-home">NelaNudi</span><ChevronRight size={13} className="topbar-divider" />
            <span>{language === 'kn' ? nav.find((item) => item.value === view)?.kannada : nav.find((item) => item.value === view)?.label}</span>
          </div>
          <div className="language-picker" role="group" aria-label="Answer and voice language">
            <Globe2 size={16} aria-hidden="true" />
            <button type="button" aria-pressed={language === 'en'} onClick={() => changeLanguage('en')}>English</button>
            <button type="button" lang="kn" aria-pressed={language === 'kn'} onClick={() => changeLanguage('kn')}>ಕನ್ನಡ</button>
          </div>
        </header>
        <main className="page" id="main-content" ref={mainContent} tabIndex={-1}>
          {view === 'assistant' && <>
            {!turns.length && <section className="hero" aria-labelledby="hero-title">
              <div className="hero-inner">
                <p className="hero-eyebrow"><span />{strings.heroEyebrow}</p>
                <h1 id="hero-title">{strings.heroTitle.split('\n').map((line, index) => index === 0 ? <span key={line}>{line}</span> : <em key={line}>{line}</em>)}</h1>
                <p className="hero-description">{strings.heroText}</p>
              </div>
            </section>}
            <div className={`assistant-grid ${turns.length ? 'assistant-engaged' : ''}`}>
              <section className="assistant-main" aria-label={strings.ask}>
                {!turns.length ? <div className="workspace-heading">
                  <span className="assistant-icon"><AudioLines size={22} strokeWidth={1.65} /></span>
                  <div><h2>{strings.ask}</h2><p>{strings.subtitle}</p></div>
                </div> : <div className="thread" aria-live="polite" aria-busy={pending !== null}>
                  {turns.map((turn) => <article className="turn" key={turn.id}>
                    <div className="user-message" lang={turn.language}>{turn.question}</div>
                    <div className="answer-row">
                      <span className="answer-icon"><Sprout size={19} /></span>
                      <div className="answer-content" lang={turn.result?.language ?? turn.language}>
                        <span className="answer-speaker">NelaNudi</span>
                        {turn.result && <Answer result={turn.result} onClarify={() => clarify(turn.question)} />}
                        {turn.id === pending && <p className="working"><LoaderCircle size={16} className="spinner" />{strings.working}</p>}
                        {turn.error && <p className="turn-error"><CircleAlert size={16} />{turn.error} {!turn.resourceMissing && <button type="button" disabled={pending !== null} onClick={() => void submit(turn.question, turn)}>Retry</button>}</p>}
                      </div>
                    </div>
                  </article>)}
                  <div ref={latestMessage} />
                </div>}
                {focusedDocument && <div className="document-focus">
                  <FileText size={16} aria-hidden="true" /><span>{strings.documentScope} <strong>{focusedDocument.title}</strong></span>
                  <button type="button" className="text-button" title={strings.clearDocument} aria-label={strings.clearDocument} onClick={() => { setFocusedDocument(null); input.current?.focus(); }}><X size={16} aria-hidden="true" /></button>
                </div>}
                <form className={`composer ${listening ? 'composer-listening' : ''}`} onSubmit={handleSubmit}>
                  <label className="sr-only" htmlFor="field-question">{strings.ask}</label>
                  <textarea ref={input} id="field-question" name="question" spellCheck rows={2} maxLength={questionLimit} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={handleComposerKey} placeholder={listening ? strings.listening : focusedDocument ? strings.askDocument : strings.placeholder} />
                  <div className="composer-actions">
                    <button className={`voice-button ${listening ? 'voice-active' : ''}`} type="button" onClick={toggleVoice} aria-pressed={listening} aria-label={listening ? strings.stopVoice : strings.voice} title={listening ? strings.stopVoice : strings.voice}>
                      {listening ? <Square size={15} fill="currentColor" /> : <Mic size={17} />}<span>{listening ? strings.listening : language === 'kn' ? 'ಧ್ವನಿ' : 'Voice'}</span>
                    </button>
                    {question.length > 400 && <span className="input-limit">{question.length}/{questionLimit}</span>}
                    {pending === null ? <button type="submit" className="send-button" disabled={!question.trim()} aria-label={strings.send} title={strings.send}><ArrowUp size={19} strokeWidth={2.6} /></button> : <button type="button" className="send-button" onClick={() => request.current?.abort()} aria-label="Stop request" title="Stop request"><Square size={13} fill="currentColor" /></button>}
                  </div>
                </form>
                {voiceError && <p className="voice-error" role="status"><CircleAlert size={15} />{voiceError}</p>}
                {!turns.length && !focusedDocument && <div className="suggestions">
                  <header><p>{strings.suggestions}</p><button type="button" className="text-button" onClick={() => go('market')}>{strings.prices}<ArrowRight size={14} /></button></header>
                  <div>{suggestions.filter((prompt) => !prompt.requiresWeather || system?.weather_available !== false).map(({ icon: Icon, label, knLabel, question: english, kn }) => <button key={label} type="button" onClick={() => void submit(language === 'kn' ? kn : english)}><Icon size={16} /><span>{language === 'kn' ? knLabel : label}</span><ArrowUpRight size={13} /></button>)}</div>
                </div>}
              </section>
              <aside className="context-panel" aria-label="Evidence and tools">
                <div className="context-heading"><span className="context-icon"><BookOpen size={17} /></span><h2>{strings.evidence}</h2></div>
                {citations.length ? <div className="context-sources">{citations.map((source, index) => <SourceCard key={`${source.id}-${index}`} source={source} index={index} showExcerpt={!lastResult?.evidence?.length} language={language} />)}</div> : <p className="context-description">{strings.noSources}</p>}
                <button type="button" className="text-button" onClick={() => go('library')}>{strings.browse} <ArrowRight size={15} /></button>
                <div className="context-divider" />
                <div className="context-heading"><span className="context-icon"><Activity size={17} /></span><h2>{strings.tools}</h2></div>
                {lastResult ? <>
                  {lastResult.tools.length > 0 && <ul className="tool-list">{lastResult.tools.map((tool, index) => <li key={`${tool.name}-${index}`}><span className={`tool-marker ${tool.status === 'error' ? 'tool-marker-error' : ''}`}>{tool.status === 'error' ? <CircleAlert size={12} /> : <Check size={12} />}</span><div><strong>{tool.name.replaceAll('_', ' ')}</strong>{tool.origin && <span>{tool.origin === 'model' ? 'Model tool call' : 'Rule-based routing'}</span>}<span>{tool.summary}</span></div></li>)}</ul>}
                  <dl className="usage"><div><dt>Latency</dt><dd>{Math.round(lastResult.latency_ms).toLocaleString()} ms</dd></div><div><dt>Input tokens</dt><dd>{lastResult.usage?.input_tokens?.toLocaleString() ?? '—'}</dd></div><div><dt>Output tokens</dt><dd>{lastResult.usage?.output_tokens?.toLocaleString() ?? '—'}</dd></div><div><dt>Context window</dt><dd>{lastResult.usage?.context_window?.toLocaleString() ?? '—'}</dd></div></dl>
                </> : <p className="context-description">{language === 'kn' ? 'ಮೊದಲ ಪ್ರಶ್ನೆಯ ನಂತರ ಪ್ರತಿಕ್ರಿಯೆ ಸಮಯ ಮತ್ತು ಟೋಕನ್ ಎಣಿಕೆ ಕಾಣುತ್ತದೆ.' : 'Response time and token counts appear after your first question.'}</p>}
              </aside>
            </div>
          </>}
          <div hidden={view !== 'brief'}><FieldBrief language={language} weatherAvailable={system?.weather_available} /></div>
          <div hidden={view !== 'market'}><MarketPrices language={language} active={view === 'market'} /></div>
          {view === 'wildlife' && <WildlifeReport language={language} />}
          {view === 'library' && <section className="utility-page" aria-labelledby="library-title">
            <div className="utility-heading"><span className="assistant-icon"><BookOpen size={24} /></span><div><h1 id="library-title">{language === 'kn' ? 'ಮೂಲಗಳ ಗ್ರಂಥಾಲಯ' : 'Source library'}</h1><p>{strings.libraryIntro}</p></div></div>
            <ResourceLibrary language={language} onAsk={focusResource} onDelete={clearDeletedFocus} />
            <h2 className="library-reference-title">{strings.builtIn}</h2>
            <div className="library-controls">
              <label className="search-field"><Search size={18} /><span className="sr-only">{strings.search}</span><input value={sourceQuery} onChange={(event) => setSourceQuery(event.target.value)} placeholder={strings.search} /></label>
              <div className="source-switch" role="group" aria-label="Filter source language">{(['all', 'en', 'kn'] as const).map((value) => <button key={value} type="button" aria-pressed={value === sourceLanguage} onClick={() => setSourceLanguage(value)}>{value === 'all' ? 'All languages' : languageName[value]}</button>)}</div>
            </div>
            {sourcesError ? <p className="utility-empty" role="status"><CircleAlert size={20} />The source library is unavailable. Return here once the API is ready.</p> : sources === null ? <p role="status" className="utility-empty"><LoaderCircle size={20} className="spinner" />Loading the source library…</p> : <>
              <p className="results-count">{filteredSources.length} {language === 'en' && filteredSources.length === 1 ? 'reference document' : strings.documents}</p>
              {filteredSources.length ? <div className="library-grid">{filteredSources.map((source) => <SourceCard key={source.id} source={source} language={language} />)}</div> : <p className="utility-empty">No sources match your filters.</p>}
            </>}
          </section>}
          {view === 'system' && <section className="utility-page" aria-labelledby="system-title">
            <div className="utility-heading"><span className="assistant-icon"><Activity size={24} /></span><div><h1 id="system-title">{language === 'kn' ? 'ಸಿಸ್ಟಮ್ ಸ್ಥಿತಿ' : 'System status'}</h1><p>Check the API, local models, and agricultural reference index.</p></div></div>
            <div className="system-summary"><div><span className={`status-dot ${system?.status === 'ready' && !systemError ? 'status-ready' : 'status-pending'}`} /><strong>{currentStatus}</strong></div><button type="button" className="refresh-button" disabled={systemLoading} onClick={reloadStatus}><RefreshCw size={16} className={systemLoading ? 'spinner' : ''} />Refresh</button></div>
            {system && !systemError && <div className="system-grid">
              <article><AudioLines size={20} /><h2>Answer model</h2><strong>{system.chat_model}</strong><p>{system.chat_model_available ? 'Available' : 'Waiting for local model'}</p></article>
              <article><Search size={20} /><h2>Embedding model</h2><strong>{system.embedding_model}</strong><p>{system.embedding_model_available ? 'Available' : 'Waiting for local model'}</p></article>
              <article><BookOpen size={20} /><h2>Reference index</h2><strong>{system.documents.toLocaleString()}</strong><p>{system.index_ready ? 'Indexed references' : 'References available · index builds on first search'}</p></article>
              <article><Activity size={20} /><h2>Ollama service</h2><strong>{system.ollama_available ? 'Connected' : 'Unavailable'}</strong><p>Local model runtime</p></article>
            </div>}
            {systemError && <p className="utility-empty" role="status"><CircleAlert size={20} />Could not reach the API. Refresh to try again.</p>}
          </section>}
        </main>
        <footer className="footer"><span><Sprout size={15} aria-hidden="true" /> NelaNudi</span><button type="button" className="text-button" onClick={() => view === 'assistant' && turns.length ? latestMessage.current?.scrollIntoView({ behavior: 'smooth' }) : go('assistant')}>{view === 'assistant' && turns.length ? <>Latest answer <ArrowDown size={14} /></> : <>Field assistant <ArrowUpRight size={14} /></>}</button></footer>
      </div>
    </div>
  );
}

export default App;
