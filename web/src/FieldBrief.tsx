import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, ClipboardCheck, CloudSun, Copy, Droplet, Leaf, LoaderCircle, MapPin, Sprout, Wheat } from 'lucide-react';
import { createFieldBrief } from './api';
import type { FieldBriefResult, FieldCity, FieldTopic, Language } from './api';
import EvidenceList, { sourceHref, sourceLabel } from './EvidenceList';

const topics = [
  { key: 'paddy_water', en: 'Paddy water', kn: 'ಭತ್ತದ ನೀರಾವರಿ', icon: Droplet },
  { key: 'ragi_soil', en: 'Ragi and drainage', kn: 'ರಾಗಿ ಮತ್ತು ನೀರು ಬಸಿಯುವಿಕೆ', icon: Wheat },
  { key: 'drip_check', en: 'Drip irrigation', kn: 'ಹನಿ ನೀರಾವರಿ', icon: Droplet },
  { key: 'soil_test', en: 'Soil testing', kn: 'ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ', icon: Leaf },
  { key: 'compost_check', en: 'Farm compost', kn: 'ಹೊಲದ ಕಾಂಪೋಸ್ಟ್', icon: Sprout },
] as const;

const cities = [
  { key: 'bengaluru', en: 'Bengaluru', kn: 'ಬೆಂಗಳೂರು' },
  { key: 'mysuru', en: 'Mysuru', kn: 'ಮೈಸೂರು' },
  { key: 'mandya', en: 'Mandya', kn: 'ಮಂಡ್ಯ' },
  { key: 'dharwad', en: 'Dharwad', kn: 'ಧಾರವಾಡ' },
  { key: 'shivamogga', en: 'Shivamogga', kn: 'ಶಿವಮೊಗ್ಗ' },
] as const;

const labels = {
  en: {
    title: 'Field Brief', intro: 'Make a checklist for your next field visit using agricultural references.',
    topic: 'Crop or practice', city: 'Nearby city', cityHint: 'Optional. Adds estimated current conditions for the selected city.',
    none: 'Skip weather', build: 'Build field brief', busy: 'Preparing your brief…',
    emptyTitle: 'Your field brief', empty: 'Choose a crop or practice to get a checklist with a source for each check.',
    checks: 'Sourced field checks', copy: 'Copy brief', copied: 'Brief copied.', progress: 'complete',
    weather: 'Weather estimate', unavailable: 'Weather is unavailable for this city. The sourced checklist is ready.',
    validTime: 'Valid at', temperature: 'Temperature', precipitation: 'Precipitation', wind: 'Wind',
    regional: 'Conditions in your field may differ from this city estimate.', sources: 'Sources',
    failure: 'Could not load a field brief. Try again.', copyHelp: 'Select this text and copy it to share the field brief.',
  },
  kn: {
    title: 'ಹೊಲದ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ', intro: 'ಕೃಷಿ ಉಲ್ಲೇಖಗಳ ಆಧಾರದಲ್ಲಿ ಮುಂದಿನ ಹೊಲದ ಭೇಟಿಗೆ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ ಸಿದ್ಧಪಡಿಸಿ.',
    topic: 'ಬೆಳೆ ಅಥವಾ ಕೃಷಿ ವಿಧಾನ', city: 'ಹತ್ತಿರದ ನಗರ', cityHint: 'ಐಚ್ಛಿಕ. ಆಯ್ದ ನಗರದ ಪ್ರಸ್ತುತ ಹವಾಮಾನದ ಅಂದಾಜನ್ನು ಸೇರಿಸುತ್ತದೆ.',
    none: 'ಹವಾಮಾನ ಮಾಹಿತಿ ಬೇಡ', build: 'ಪರಿಶೀಲನಾ ಪಟ್ಟಿ ರಚಿಸಿ', busy: 'ಪಟ್ಟಿ ಸಿದ್ಧಪಡಿಸುತ್ತಿದೆ…',
    emptyTitle: 'ನಿಮ್ಮ ಹೊಲದ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ', empty: 'ಮೂಲಗಳೊಂದಿಗೆ ಪರಿಶೀಲನಾ ಪಟ್ಟಿಯನ್ನು ಪಡೆಯಲು ಬೆಳೆ ಅಥವಾ ಕೃಷಿ ವಿಧಾನ ಆಯ್ಕೆಮಾಡಿ.',
    checks: 'ಮೂಲಾಧಾರಿತ ಹೊಲದ ಪರಿಶೀಲನೆಗಳು', copy: 'ಪಟ್ಟಿಯನ್ನು ನಕಲಿಸಿ', copied: 'ಪಟ್ಟಿಯನ್ನು ನಕಲಿಸಲಾಗಿದೆ.', progress: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    weather: 'ಹವಾಮಾನದ ಅಂದಾಜು', unavailable: 'ಈ ನಗರದ ಹವಾಮಾನ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ. ಮೂಲಾಧಾರಿತ ಪಟ್ಟಿ ಸಿದ್ಧವಾಗಿದೆ.',
    validTime: 'ಅನ್ವಯಿಸುವ ಸಮಯ', temperature: 'ತಾಪಮಾನ', precipitation: 'ಮಳೆ', wind: 'ಗಾಳಿ',
    regional: 'ನಿಮ್ಮ ಹೊಲದ ಪರಿಸ್ಥಿತಿ ಈ ನಗರದ ಅಂದಾಜಿಗಿಂತ ಭಿನ್ನವಾಗಿರಬಹುದು.', sources: 'ಮೂಲಗಳು',
    failure: 'ಪರಿಶೀಲನಾ ಪಟ್ಟಿಯನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', copyHelp: 'ಪಟ್ಟಿಯನ್ನು ಹಂಚಿಕೊಳ್ಳಲು ಈ ಪಠ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ ನಕಲಿಸಿ.',
  },
};

function weatherTime(time: string) {
  return `${time.replace('T', ' ')} IST`;
}

function exportBrief(brief: FieldBriefResult, checked: ReadonlySet<string>) {
  const text = labels[brief.language];
  const topic = topics.find((item) => item.key === brief.topic)?.[brief.language] ?? brief.topic;
  const references = new Map<string, { index: number; line: string }>();
  const steps = brief.steps.map((step) => {
    let reference = references.get(step.source_id);
    if (!reference) {
      const index = references.size + 1;
      const href = sourceHref(step.url);
      reference = { index, line: `[${index}] ${sourceLabel(step, brief.language)}${href ? ` — ${href}` : ''}` };
      references.set(step.source_id, reference);
    }
    return `${checked.has(step.id) ? '[x]' : '[ ]'} ${step.text} [${reference.index}]`;
  });
  const lines = [`${text.title} · ${topic}`, '', text.checks, ...steps];
  if (brief.weather) {
    const weather = brief.weather;
    lines.push('', text.weather, `${weather.city} · ${text.validTime} ${weatherTime(weather.time)}`, `${text.temperature} ${weather.temperature_c} °C · ${text.precipitation} ${weather.precipitation_mm} mm · ${text.wind} ${weather.wind_kmh} km/h`, text.regional);
    const weatherSource = brief.sources.find((source) => source.id === 'open-meteo');
    if (weatherSource) lines.push(`${weatherSource.title} — ${sourceHref(weatherSource.url) ?? weatherSource.url}`);
  } else if (brief.weather_status === 'unavailable') {
    lines.push('', text.weather, text.unavailable);
  }
  if (references.size) lines.push('', text.sources, ...Array.from(references.values(), (reference) => reference.line));
  return lines.join('\n');
}

export default function FieldBrief({ language, weatherAvailable }: { language: Language; weatherAvailable?: boolean }) {
  const [topic, setTopic] = useState<FieldTopic>('paddy_water');
  const [city, setCity] = useState<FieldCity | ''>('');
  const [brief, setBrief] = useState<FieldBriefResult | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState('');
  const request = useRef<AbortController | null>(null);
  const copyArea = useRef<HTMLTextAreaElement>(null);
  const output = useRef<HTMLElement>(null);
  const text = labels[language];
  const resultText = labels[brief?.language ?? language];
  const resultTopic = brief && topics.find((item) => item.key === brief.topic)?.[brief.language];
  const weather = brief?.weather;
  const weatherSource = brief?.sources.find((source) => source.id === 'open-meteo');
  const weatherHref = weatherSource && sourceHref(weatherSource.url);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (manualCopy) {
      copyArea.current?.focus();
      copyArea.current?.select();
    }
  }, [manualCopy]);
  useEffect(() => {
    if (brief && window.matchMedia('(max-width: 850px)').matches) output.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [brief]);

  async function build(event: FormEvent) {
    event.preventDefault();
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError(false);
    setCopied(false);
    setManualCopy('');
    try {
      setBrief(await createFieldBrief(topic, weatherAvailable === false ? '' : city, language, controller.signal));
      setChecked(new Set());
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  function toggleCheck(id: string) {
    setCopied(false);
    setManualCopy('');
    setChecked((previous) => {
      const updated = new Set(previous);
      if (updated.has(id)) updated.delete(id);
      else updated.add(id);
      return updated;
    });
  }

  async function copyBrief() {
    if (!brief) return;
    const content = exportBrief(brief, checked);
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
    } catch {
      setManualCopy(content);
    }
  }

  return <section className="utility-page" aria-labelledby="brief-title">
    <div className="utility-heading"><span className="assistant-icon"><ClipboardCheck size={24} /></span><div><h1 id="brief-title">{text.title}</h1><p>{text.intro}</p></div></div>
    <div className="brief-grid">
      <form className="brief-form" onSubmit={build}>
        <fieldset disabled={pending}>
          <legend>{text.topic}</legend>
          <div className="brief-options">{topics.map(({ key, icon: Icon, ...title }) => <label key={key}>
            <input type="radio" name="brief-topic" value={key} checked={topic === key} onChange={() => setTopic(key)} />
            <span><Icon size={17} />{title[language]}</span>
          </label>)}</div>
        </fieldset>
        {weatherAvailable !== false && <div className="brief-location">
          <label htmlFor="brief-city"><MapPin size={16} />{text.city}</label>
          <select id="brief-city" value={city} disabled={pending} aria-describedby="brief-city-hint" onChange={(event) => setCity(event.target.value as FieldCity | '')}>
            <option value="">{text.none}</option>
            {cities.map(({ key, ...name }) => <option value={key} key={key}>{name[language]}</option>)}
          </select>
          <p id="brief-city-hint">{text.cityHint}</p>
        </div>}
        <button className="brief-submit" type="submit" disabled={pending}>{pending ? <LoaderCircle className="spinner" size={17} /> : <ArrowRight size={17} />}{pending ? text.busy : text.build}</button>
        {error && <p className="brief-error" role="alert">{text.failure}</p>}
      </form>
      <section className="brief-result" ref={output} aria-labelledby="brief-result-title" aria-busy={pending}>
        {brief ? <div lang={brief.language}>
          <div className="brief-result-heading">
            <div><p>{resultText.checks}</p><h2 id="brief-result-title">{resultTopic}</h2></div>
            <button type="button" className="copy-brief" onClick={() => void copyBrief()}><Copy size={15} />{resultText.copy}</button>
          </div>
          <div className="brief-result-body">
            <div className="brief-progress"><progress value={checked.size} max={Math.max(1, brief.steps.length)} aria-label={resultText.progress} /><span>{checked.size}/{brief.steps.length} {resultText.progress}</span></div>
            <EvidenceList items={brief.steps} sources={brief.sources} language={brief.language} checked={checked} onCheck={toggleCheck} />
            {brief.weather_status !== 'not_requested' && <section className="brief-weather" aria-label={resultText.weather}>
              <h3><CloudSun size={19} />{resultText.weather}</h3>
              {weather ? <>
                <p>{cities.find((item) => item.en === weather.city)?.[brief.language] ?? weather.city} · {resultText.validTime} {weatherTime(weather.time)}</p>
                <dl><div><dt>{resultText.temperature}</dt><dd>{weather.temperature_c} °C</dd></div><div><dt>{resultText.precipitation}</dt><dd>{weather.precipitation_mm} mm</dd></div><div><dt>{resultText.wind}</dt><dd>{weather.wind_kmh} km/h</dd></div></dl>
                <p>{resultText.regional}{weatherSource && weatherHref && <> <a href={weatherHref} target="_blank" rel="noreferrer">{weatherSource.title}</a></>}</p>
              </> : <p>{resultText.unavailable}</p>}
            </section>}
            {copied && <p className="copy-feedback" role="status">{resultText.copied}</p>}
            {manualCopy && <label className="copy-fallback">{resultText.copyHelp}<textarea ref={copyArea} value={manualCopy} readOnly rows={5} /></label>}
          </div>
        </div> : <div className="brief-empty"><ClipboardCheck size={31} strokeWidth={1.65} /><h2 id="brief-result-title">{text.emptyTitle}</h2><p>{pending ? text.busy : text.empty}</p></div>}
      </section>
    </div>
  </section>;
}
