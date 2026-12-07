import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, CircleAlert, Copy, LoaderCircle, LocateFixed, MapPin, MessageCircle, PawPrint, Phone, X } from 'lucide-react';
import { createWildlifeReport, fetchWildlifeContact } from './api';
import type { Language, WildlifeContact, WildlifeReportInput, WildlifeReportResult } from './api';
import './wildlife.css';

const animals = [
  { value: 'elephant', en: 'Elephant', kn: 'ಆನೆ' },
  { value: 'leopard', en: 'Leopard', kn: 'ಚಿರತೆ' },
  { value: 'cheetah', en: 'Cheetah', kn: 'ಚೀತಾ' },
  { value: 'bear', en: 'Bear', kn: 'ಕರಡಿ' },
  { value: 'unknown', en: 'Other / not sure', kn: 'ಬೇರೆ ಪ್ರಾಣಿ / ಖಚಿತವಾಗಿಲ್ಲ' },
] as const;

const labels = {
  en: {
    title: 'Report a wildlife sighting', intro: 'Share what you saw and where with the Karnataka Forest Department.',
    safety: 'Keep a safe distance and move to a secure place.', emergency: 'Immediate danger', forestCall: 'Call Forest Department',
    contactSource: 'Official contact source', contactError: 'Could not load the official contact.', retry: 'Try again',
    species: 'What did you see?', location: 'Where did you see it?', locate: 'Use my location', locating: 'Getting location…',
    locationHint: 'Use your location if you are at the sighting site. A village or nearby landmark also works.',
    locationError: 'Location is unavailable. Enter a nearby landmark instead.', locationAccuracy: 'Estimated accuracy',
    locationAdded: 'Location added', captured: 'Captured', removeLocation: 'Remove location', landmark: 'Village or landmark',
    landmarkPlaceholder: 'Village name, road, or nearby landmark', notes: 'What happened? (optional)',
    notePlaceholder: 'Animal name, where it was heading, or other details',
    time: 'Time of sighting (optional)',
    ready: 'Review report', preparing: 'Preparing report…', review: 'Your report', draft: 'Draft ready to share',
    draftOnly: 'Review and tap Send in WhatsApp to share the report with the Forest Department.',
    portalHint: 'Use the official portal to register and track a grievance. You can copy this report into the portal form.',
    copy: 'Copy report', copied: 'Report copied.', manualCopy: 'Select and copy this report.',
    officialSite: 'Official complaint portal', whatsapp: 'Open WhatsApp draft',
    prepareError: 'Could not prepare the report. Try again.',
    locationRequired: 'Enter a landmark or attach your location to continue.',
  },
  kn: {
    title: 'ವನ್ಯಜೀವಿ ಕಂಡ ಬಗ್ಗೆ ವರದಿ ಮಾಡಿ', intro: 'ನೀವು ಕಂಡ ಪ್ರಾಣಿ ಮತ್ತು ಸ್ಥಳದ ವಿವರವನ್ನು ಕರ್ನಾಟಕ ಅರಣ್ಯ ಇಲಾಖೆಗೆ ನೀಡಿ.',
    safety: 'ಸುರಕ್ಷಿತ ಅಂತರ ಕಾಯ್ದುಕೊಂಡು ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ಹೋಗಿ.', emergency: 'ತಕ್ಷಣದ ಅಪಾಯ', forestCall: 'ಅರಣ್ಯ ಇಲಾಖೆಗೆ ಕರೆ ಮಾಡಿ',
    contactSource: 'ಅಧಿಕೃತ ಸಂಪರ್ಕದ ಮೂಲ', contactError: 'ಅಧಿಕೃತ ಸಂಪರ್ಕವನ್ನು ಪಡೆಯಲಾಗಲಿಲ್ಲ.', retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    species: 'ಯಾವ ಪ್ರಾಣಿಯನ್ನು ಕಂಡಿರಿ?', location: 'ಎಲ್ಲಿ ಕಂಡಿರಿ?', locate: 'ನನ್ನ ಸ್ಥಳ ಬಳಸಿ', locating: 'ಸ್ಥಳ ಪಡೆಯಲಾಗುತ್ತಿದೆ…',
    locationHint: 'ಪ್ರಾಣಿಯನ್ನು ಕಂಡ ಸ್ಥಳದಲ್ಲಿದ್ದರೆ ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಬಳಸಿ. ಹತ್ತಿರದ ಊರು ಅಥವಾ ಗುರುತು ಸ್ಥಳವನ್ನೂ ನಮೂದಿಸಬಹುದು.',
    locationError: 'ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ಹತ್ತಿರದ ಗುರುತು ಸ್ಥಳವನ್ನು ನಮೂದಿಸಿ.', locationAccuracy: 'ಅಂದಾಜು ನಿಖರತೆ',
    locationAdded: 'ಸ್ಥಳ ಸೇರಿಸಲಾಗಿದೆ', captured: 'ಪಡೆದ ಸಮಯ', removeLocation: 'ಸ್ಥಳ ತೆಗೆದುಹಾಕಿ', landmark: 'ಊರು ಅಥವಾ ಗುರುತು ಸ್ಥಳ',
    landmarkPlaceholder: 'ಊರಿನ ಹೆಸರು, ರಸ್ತೆ ಅಥವಾ ಹತ್ತಿರದ ಗುರುತು ಸ್ಥಳ', notes: 'ಏನಾಯಿತು? (ಐಚ್ಛಿಕ)',
    notePlaceholder: 'ಪ್ರಾಣಿಯ ಹೆಸರು, ಅದು ಹೋದ ದಿಕ್ಕು ಅಥವಾ ಇತರ ವಿವರಗಳು',
    time: 'ಪ್ರಾಣಿಯನ್ನು ಕಂಡ ಸಮಯ (ಐಚ್ಛಿಕ)',
    ready: 'ವರದಿ ಪರಿಶೀಲಿಸಿ', preparing: 'ವರದಿ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ…', review: 'ನಿಮ್ಮ ವರದಿ', draft: 'ಹಂಚಿಕೊಳ್ಳಲು ಕರಡು ಸಿದ್ಧವಾಗಿದೆ',
    draftOnly: 'ವರದಿಯನ್ನು ಪರಿಶೀಲಿಸಿ, ಅರಣ್ಯ ಇಲಾಖೆಗೆ ಹಂಚಿಕೊಳ್ಳಲು WhatsApp ನಲ್ಲಿ ಕಳುಹಿಸಿ ಒತ್ತಿರಿ.',
    portalHint: 'ದೂರು ದಾಖಲಿಸಲು ಮತ್ತು ಅದರ ಸ್ಥಿತಿ ತಿಳಿಯಲು ಅಧಿಕೃತ ತಾಣ ಬಳಸಿ. ಈ ವರದಿಯನ್ನು ತಾಣದ ಅರ್ಜಿಗೆ ನಕಲಿಸಬಹುದು.',
    copy: 'ವರದಿ ನಕಲಿಸಿ', copied: 'ವರದಿ ನಕಲಿಸಲಾಗಿದೆ.', manualCopy: 'ಈ ವರದಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ನಕಲಿಸಿ.',
    officialSite: 'ಅಧಿಕೃತ ದೂರು ತಾಣ', whatsapp: 'WhatsApp ಕರಡು ತೆರೆಯಿರಿ',
    prepareError: 'ವರದಿ ಸಿದ್ಧಪಡಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    locationRequired: 'ಮುಂದುವರೆಯಲು ಗುರುತು ಸ್ಥಳವನ್ನು ನಮೂದಿಸಿ ಅಥವಾ ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಸೇರಿಸಿ.',
  },
} as const;

interface AttachedLocation {
  latitude: number;
  longitude: number;
  accuracy_m: number;
  capturedAt: number;
}

function officialUrl(url?: string | null) {
  if (!url) return undefined;
  try {
    const link = new URL(url);
    return link.protocol === 'https:' || link.protocol === 'http:' ? link.href : undefined;
  } catch {
    return undefined;
  }
}

function phoneHref(phone: string) {
  return `tel:${phone.replace(/[^+0-9]/g, '')}`;
}

export default function WildlifeReport({ language }: { language: Language }) {
  const text = labels[language];
  const [contact, setContact] = useState<WildlifeContact | null>(null);
  const [contactError, setContactError] = useState(false);
  const [contactVersion, setContactVersion] = useState(0);
  const [species, setSpecies] = useState<WildlifeReportInput['species'] | ''>('');
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');
  const [observedAt, setObservedAt] = useState('');
  const [position, setPosition] = useState<AttachedLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const [pending, setPending] = useState(false);
  const [report, setReport] = useState<WildlifeReportResult | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const geolocationAttempt = useRef(0);
  const submission = useRef<AbortController | null>(null);
  const copyArea = useRef<HTMLTextAreaElement>(null);
  const reportHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchWildlifeContact(controller.signal).then((result) => {
      if (!controller.signal.aborted) setContact(result);
    }).catch(() => {
      if (!controller.signal.aborted) setContactError(true);
    });
    return () => controller.abort();
  }, [contactVersion]);

  useEffect(() => () => {
    geolocationAttempt.current += 1;
    submission.current?.abort();
  }, []);

  useEffect(() => {
    if (manualCopy) {
      copyArea.current?.focus();
      copyArea.current?.select();
    }
  }, [manualCopy]);

  useEffect(() => {
    if (report) reportHeading.current?.focus();
  }, [report]);

  function clearDraft() {
    setReport(null);
    setError(false);
    setCopied(false);
    setManualCopy(false);
  }

  function locate() {
    if (!navigator.geolocation) {
      setLocationError(true);
      return;
    }
    const attempt = ++geolocationAttempt.current;
    setLocationError(false);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords, timestamp }) => {
      if (attempt !== geolocationAttempt.current) return;
      setPosition({
        latitude: Number(coords.latitude.toFixed(5)),
        longitude: Number(coords.longitude.toFixed(5)),
        accuracy_m: Math.round(coords.accuracy),
        capturedAt: timestamp,
      });
      setLocating(false);
      clearDraft();
    }, () => {
      if (attempt !== geolocationAttempt.current) return;
      setLocationError(true);
      setLocating(false);
    }, { enableHighAccuracy: false, maximumAge: 0, timeout: 12000 });
  }

  function removeLocation() {
    setPosition(null);
    clearDraft();
  }

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!species || (!landmark.trim() && !position) || submission.current || locating) return;
    const controller = new AbortController();
    submission.current = controller;
    setError(false);
    setPending(true);
    try {
      const sighting: WildlifeReportInput = {
        species,
        landmark: landmark.trim(),
        latitude: position?.latitude,
        longitude: position?.longitude,
        accuracy_m: position?.accuracy_m,
        notes: notes.trim() || undefined,
        observed_at: observedAt ? new Date(observedAt).toISOString() : undefined,
      };
      const result = await createWildlifeReport(sighting, controller.signal);
      if (!controller.signal.aborted) {
        setCopied(false);
        setManualCopy(false);
        setReport(result);
      }
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      submission.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  async function copyReport() {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(report.summary);
      setCopied(true);
    } catch {
      setManualCopy(true);
    }
  }

  const forestPhone = report?.phone ?? contact?.phone;
  const portal = officialUrl(report?.portal_url ?? contact?.portal_url);
  const source = officialUrl(report?.source_url ?? contact?.source_url);
  const whatsapp = officialUrl(report?.whatsapp_url);

  return <section className="utility-page wildlife-page" aria-labelledby="wildlife-title">
    <header className="utility-heading">
      <span className="assistant-icon"><PawPrint size={24} aria-hidden="true" /></span>
      <div><h1 id="wildlife-title">{text.title}</h1><p>{text.intro}</p></div>
    </header>

    <div className="wildlife-contact">
      <CircleAlert size={21} aria-hidden="true" />
      <div><p>{text.safety}</p>
        {contactError && !forestPhone && <p className="wildlife-contact-retry" role="status">{text.contactError}{' '}
          <button type="button" className="text-button" onClick={() => {
            setContactError(false);
            setContactVersion((version) => version + 1);
          }}>{text.retry}</button></p>}
        {source && <a href={source} target="_blank" rel="noreferrer" className="wildlife-source">{text.contactSource}<ArrowUpRight size={13} aria-hidden="true" /></a>}
      </div>
      <div className="wildlife-contact-actions">
        {forestPhone && <a className="wildlife-button" href={phoneHref(forestPhone)}><Phone size={17} aria-hidden="true" />{text.forestCall} · {forestPhone}</a>}
        {contact?.emergency_phone && <a className="wildlife-button wildlife-emergency" href={phoneHref(contact.emergency_phone)}>{text.emergency} · {contact.emergency_phone}</a>}
      </div>
    </div>

    <div className="wildlife-grid">
      <form className="wildlife-form wildlife-panel" onSubmit={review}>
        <fieldset disabled={pending}>
          <legend>{text.species}</legend>
          <div className="wildlife-options">
            {animals.map((animal) => <label key={animal.value}>
              <input type="radio" name="wildlife-species" value={animal.value} checked={species === animal.value} onChange={() => {
                setSpecies(animal.value);
                clearDraft();
              }} required />
              <span>{animal[language]}</span>
            </label>)}
          </div>
          <div className="wildlife-location">
            <h2>{text.location}</h2>
            <p id="wildlife-location-hint">{text.locationHint}</p>
            {position ? <div className="wildlife-position" role="status">
              <MapPin size={17} aria-hidden="true" />
              <div><strong>{text.locationAdded}</strong><span>{position.latitude}, {position.longitude} · {text.locationAccuracy} ±{position.accuracy_m} m</span>
                <span>{text.captured} {new Intl.DateTimeFormat(language === 'kn' ? 'kn-IN' : 'en-IN', { timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(position.capturedAt)} IST</span></div>
              <button type="button" onClick={removeLocation} className="wildlife-remove" aria-label={text.removeLocation}><X size={17} aria-hidden="true" /></button>
            </div> : <button type="button" className="wildlife-button" onClick={locate} disabled={locating} aria-describedby="wildlife-location-hint">
              {locating ? <LoaderCircle className="spinner" size={17} aria-hidden="true" /> : <LocateFixed size={17} aria-hidden="true" />}{locating ? text.locating : text.locate}
            </button>}
            {locationError && <p className="wildlife-error" role="status">{text.locationError}</p>}
            <label htmlFor="wildlife-landmark">{text.landmark}</label>
            <input id="wildlife-landmark" placeholder={text.landmarkPlaceholder} maxLength={140} value={landmark} onChange={(event) => {
              setLandmark(event.target.value);
              clearDraft();
            }} aria-describedby="wildlife-location-hint" />
          </div>
          <div className="wildlife-extra">
            <label htmlFor="wildlife-time">{text.time}</label>
            <input id="wildlife-time" type="datetime-local" value={observedAt} onChange={(event) => {
              setObservedAt(event.target.value);
              clearDraft();
            }} />
            <label htmlFor="wildlife-notes">{text.notes}</label>
            <textarea id="wildlife-notes" placeholder={text.notePlaceholder} rows={3} maxLength={400} value={notes} onChange={(event) => {
              setNotes(event.target.value);
              clearDraft();
            }} />
          </div>
          <button type="submit" className="wildlife-button wildlife-primary" disabled={locating || !species || (!position && !landmark.trim())}>
            {pending ? <LoaderCircle size={17} className="spinner" aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
            {pending ? text.preparing : text.ready}
          </button>
          {!position && !landmark.trim() && <p className="wildlife-form-hint">{text.locationRequired}</p>}
          {error && <p className="wildlife-error" role="alert">{text.prepareError}</p>}
        </fieldset>
      </form>

      {report && <section className="wildlife-panel wildlife-preview" aria-labelledby="wildlife-review" aria-busy={pending}>
        <h2 id="wildlife-review" tabIndex={-1} ref={reportHeading}>{text.review}</h2>
        <p className="wildlife-status" role="status">{text.draft}</p>
        <pre className="wildlife-summary">{report.summary}</pre>
        <p className="wildlife-detail">{text.draftOnly}</p>
        <div className="wildlife-preview-actions">
          {whatsapp && <a className="wildlife-button wildlife-primary" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden="true" />{text.whatsapp}</a>}
          <button type="button" className="wildlife-button" onClick={() => void copyReport()}><Copy size={16} aria-hidden="true" />{text.copy}</button>
          {portal && <a className="wildlife-button" href={portal} target="_blank" rel="noreferrer">{text.officialSite}<ArrowUpRight size={14} aria-hidden="true" /></a>}
        </div>
        {portal && <p className="wildlife-detail">{text.portalHint}</p>}
        {copied && <p className="wildlife-feedback" role="status">{text.copied}</p>}
        {manualCopy && <label className="wildlife-copy-fallback">{text.manualCopy}<textarea ref={copyArea} rows={5} readOnly value={report.summary} /></label>}
      </section>}
    </div>
  </section>;
}
