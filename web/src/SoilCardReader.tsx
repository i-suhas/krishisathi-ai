import { useEffect, useState } from 'react';
import { CircleAlert, FileText, FlaskConical, LoaderCircle } from 'lucide-react';
import { AtlasRequestError, fetchSoilCard } from './api';
import type { Language, SoilCardResult, SoilMeasurementName } from './api';
import { sourceLabel } from './EvidenceList';
import './soil-card.css';

const labels = {
  en: {
    title: 'Soil Health Card Reader',
    loading: 'Reading reported measurements…',
    description: 'Open a source excerpt to verify a reported value.',
    unavailable: 'This file is unavailable in your library.',
    failed: 'Could not read this soil card. Try again.',
    retry: 'Retry',
    empty: 'No clear measurements found. Use a searchable soil card with labels next to the reported values.',
    evidence: 'View source excerpt',
    missing: 'Measurements not found',
    ambiguous: 'Measurements that need review',
  },
  kn: {
    title: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿ ಓದುಗ',
    loading: 'ವರದಿಯಲ್ಲಿರುವ ಅಳತೆಗಳನ್ನು ಓದುತ್ತಿದೆ…',
    description: 'ವರದಿಯ ಮೌಲ್ಯವನ್ನು ಪರಿಶೀಲಿಸಲು ಮೂಲದ ಭಾಗವನ್ನು ತೆರೆಯಿರಿ.',
    unavailable: 'ಈ ಫೈಲ್ ನಿಮ್ಮ ಗ್ರಂಥಾಲಯದಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ.',
    failed: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿಯನ್ನು ಓದಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    empty: 'ಸ್ಪಷ್ಟ ಅಳತೆಗಳು ಸಿಗಲಿಲ್ಲ. ವರದಿಯ ಮೌಲ್ಯಗಳ ಪಕ್ಕದಲ್ಲಿ ಹೆಸರುಗಳಿರುವ, ಹುಡುಕಬಹುದಾದ ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿಯನ್ನು ಬಳಸಿ.',
    evidence: 'ಮೂಲದ ಭಾಗವನ್ನು ನೋಡಿ',
    missing: 'ಸಿಗದ ಅಳತೆಗಳು',
    ambiguous: 'ಪರಿಶೀಲಿಸಬೇಕಾದ ಅಳತೆಗಳು',
  },
};

const measurementNames: Record<SoilMeasurementName, Record<Language, string>> = {
  ph: { en: 'pH', kn: 'pH' },
  ec: { en: 'Electrical conductivity (EC)', kn: 'ವಿದ್ಯುತ್ ವಾಹಕತೆ (EC)' },
  organic_carbon: { en: 'Organic carbon', kn: 'ಸಾವಯವ ಇಂಗಾಲ' },
  nitrogen: { en: 'Nitrogen (N)', kn: 'ಸಾರಜನಕ (N)' },
  phosphorus: { en: 'Phosphorus (P)', kn: 'ರಂಜಕ (P)' },
  potassium: { en: 'Potassium (K)', kn: 'ಪೊಟ್ಯಾಸಿಯಂ (K)' },
};

type ReaderState = { status: 'loading' | 'unavailable' | 'failed' } | { status: 'ready'; result: SoilCardResult };

export default function SoilCardReader({ documentId, panelId, language }: {
  documentId: string;
  panelId: string;
  language: Language;
}) {
  const [state, setState] = useState<ReaderState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const strings = labels[language];
  const measurementName = (name: SoilMeasurementName, fallback: string = name) => measurementNames[name]?.[language] ?? fallback;

  useEffect(() => {
    const controller = new AbortController();
    fetchSoilCard(documentId, controller.signal).then((result) => {
      if (!controller.signal.aborted) setState({ status: 'ready', result });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setState({ status: error instanceof AtlasRequestError && error.status === 404 ? 'unavailable' : 'failed' });
      }
    });
    return () => controller.abort();
  }, [documentId, attempt]);

  function retry() {
    setState({ status: 'loading' });
    setAttempt((previous) => previous + 1);
  }

  return <section className="soil-reader" id={panelId} aria-labelledby={`${panelId}-title`} aria-busy={state.status === 'loading'}>
    <h3 id={`${panelId}-title`}><FlaskConical size={17} aria-hidden="true" />{strings.title}</h3>
    {state.status === 'loading' && <p className="soil-reader-status" role="status"><LoaderCircle size={15} className="spinner" aria-hidden="true" />{strings.loading}</p>}
    {(state.status === 'unavailable' || state.status === 'failed') && <div className="soil-reader-status resource-error" role="alert">
      <CircleAlert size={15} aria-hidden="true" />{strings[state.status]}
      {state.status === 'failed' && <button type="button" className="text-button" onClick={retry}>{strings.retry}</button>}
    </div>}
    {state.status === 'ready' && <>
      {state.result.measurements.length > 0 ? <>
        <p className="soil-reader-status">{strings.description}</p>
        <dl className="soil-measurements">{state.result.measurements.map((measurement) => <div key={measurement.name}>
          <dt>{measurementName(measurement.name, measurement.label)}</dt>
          <dd className="soil-reading"><strong>{measurement.value}</strong>{measurement.unit && <span>{measurement.unit}</span>}</dd>
          <dd className="soil-reading-source">
            <details>
              <summary><FileText size={14} aria-hidden="true" />{strings.evidence}</summary>
              <p className="soil-source-label">{sourceLabel(measurement.source, language)}</p>
              {measurement.source.excerpt && <blockquote lang={measurement.source.language}>{measurement.source.excerpt}</blockquote>}
            </details>
          </dd>
        </div>)}</dl>
      </> : <p className="soil-reader-status" role="status">{strings.empty}</p>}
      {(state.result.ambiguous.length > 0 || state.result.missing.length > 0) && <dl className="soil-coverage">
        {state.result.ambiguous.length > 0 && <div><dt>{strings.ambiguous}</dt><dd>{state.result.ambiguous.map((name) => measurementName(name)).join(', ')}</dd></div>}
        {state.result.missing.length > 0 && <div><dt>{strings.missing}</dt><dd>{state.result.missing.map((name) => measurementName(name)).join(', ')}</dd></div>}
      </dl>}
    </>}
  </section>;
}
