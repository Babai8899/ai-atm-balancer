import {
  Activity,
  Banknote,
  CheckCircle2,
  Database,
  Gauge,
  Loader2,
  Upload,
  WalletCards
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { api, toErrorMessage } from './api.js';

const DEFAULT_ATM_ID = 'ATM-001';

function emptyCounts() {
  return { notes_100: 0, notes_200: 0, notes_500: 0 };
}

function cashValue(counts = emptyCounts()) {
  return counts.notes_100 * 100 + counts.notes_200 * 200 + counts.notes_500 * 500;
}

function CountInput({ label, name, value, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        min="0"
        name={name}
        type="number"
        value={value}
        onChange={onChange}
      />
    </label>
  );
}

function NoteGrid({ counts }) {
  const notes = [
    ['Rs 100', counts?.notes_100 ?? 0],
    ['Rs 200', counts?.notes_200 ?? 0],
    ['Rs 500', counts?.notes_500 ?? 0]
  ];

  return (
    <div className="note-grid">
      {notes.map(([label, value]) => (
        <div className="note-tile" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function App() {
  const [session, setSession] = useState(null);
  const [atmId, setAtmId] = useState(DEFAULT_ATM_ID);
  const [openingCounts, setOpeningCounts] = useState({
    notes_100: 80,
    notes_200: 80,
    notes_500: 80
  });
  const [inventory, setInventory] = useState(null);
  const [amount, setAmount] = useState(1700);
  const [recommendation, setRecommendation] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [activity, setActivity] = useState([]);
  const [status, setStatus] = useState({ type: 'idle', message: 'Ready' });
  const [loading, setLoading] = useState(false);

  const currentCounts = inventory?.currentCounts || emptyCounts();
  const totalCash = useMemo(() => cashValue(currentCounts), [currentCounts]);

  useEffect(() => {
    api
      .get('/api/session')
      .then((response) => {
        setSession(response.data);
        setAtmId(response.data.atmId || DEFAULT_ATM_ID);
      })
      .catch((error) => setStatus({ type: 'error', message: toErrorMessage(error) }));
  }, []);

  function updateOpeningCounts(event) {
    const { name, value } = event.target;
    setOpeningCounts((current) => ({
      ...current,
      [name]: Math.max(0, Number.parseInt(value || '0', 10))
    }));
  }

  async function startDay(event) {
    event.preventDefault();
    setLoading(true);
    setRecommendation(null);

    try {
      const response = await api.post('/api/atm/start-day', {
        atmId,
        openingCounts
      });
      setInventory(response.data.inventory);
      setStatus({ type: 'success', message: 'ATM inventory started for today.' });
    } catch (error) {
      setStatus({ type: 'error', message: toErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }

  async function uploadHistory(event) {
    event.preventDefault();

    if (!uploadFile) {
      setStatus({ type: 'error', message: 'Choose a CSV file first.' });
      return;
    }

    setLoading(true);

    try {
      const form = new FormData();
      form.append('file', uploadFile);
      form.append('atmId', atmId);
      const response = await api.post('/api/data/upload', form);
      setStatus({
        type: 'success',
        message: `Imported ${response.data.imported} rows. AI training: ${
          response.data.aiTraining.ok ? 'complete' : 'queued for retry'
        }.`
      });
    } catch (error) {
      setStatus({ type: 'error', message: toErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }

  async function recommendWithdrawal(event) {
    event.preventDefault();
    setLoading(true);
    setRecommendation(null);

    try {
      const response = await api.post('/api/withdrawals/recommend', {
        atmId,
        amount: Number.parseInt(amount, 10)
      });
      setRecommendation(response.data);
      setStatus({ type: 'success', message: 'Recommendation generated.' });
    } catch (error) {
      setStatus({ type: 'error', message: toErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }

  async function confirmWithdrawal() {
    if (!recommendation) {
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/api/withdrawals/confirm', {
        atmId,
        recommendationId: recommendation.recommendationId
      });
      setInventory(response.data.inventory);
      setActivity((current) => [
        {
          amount,
          notes: {
            notes_100: recommendation.notes_100,
            notes_200: recommendation.notes_200,
            notes_500: recommendation.notes_500
          },
          riskScore: recommendation.riskScore,
          timestamp: new Date().toLocaleTimeString()
        },
        ...current
      ].slice(0, 6));
      setRecommendation(null);
      setStatus({ type: 'success', message: 'Withdrawal confirmed and inventory updated.' });
    } catch (error) {
      setStatus({ type: 'error', message: toErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">AI ATM Operations</p>
          <h1>Cash denomination balancer</h1>
        </div>
        <div className="status-pill" data-tone={status.type}>
          {loading ? <Loader2 className="spin" size={16} /> : <Activity size={16} />}
          <span>{status.message}</span>
        </div>
      </header>

      <section className="metrics-band">
        <div className="metric">
          <Database size={20} />
          <span>Store</span>
          <strong>{session?.persistence || 'checking'}</strong>
        </div>
        <div className="metric">
          <WalletCards size={20} />
          <span>ATM</span>
          <strong>{atmId}</strong>
        </div>
        <div className="metric">
          <Banknote size={20} />
          <span>Total cash</span>
          <strong>Rs {totalCash.toLocaleString('en-IN')}</strong>
        </div>
        <div className="metric">
          <Gauge size={20} />
          <span>Last risk</span>
          <strong>{recommendation ? `${Math.round(recommendation.riskScore * 100)}%` : 'None'}</strong>
        </div>
      </section>

      <section className="workspace-grid">
        <form className="panel" onSubmit={uploadHistory}>
          <div className="panel-heading">
            <Upload size={20} />
            <h2>Historical data</h2>
          </div>
          <label className="file-picker">
            <input
              accept=".csv"
              type="file"
              onChange={(event) => setUploadFile(event.target.files?.[0] || null)}
            />
            <span>{uploadFile ? uploadFile.name : 'Choose CSV file'}</span>
          </label>
          <button disabled={loading} type="submit">
            Train from CSV
          </button>
        </form>

        <form className="panel" onSubmit={startDay}>
          <div className="panel-heading">
            <Database size={20} />
            <h2>Start day inventory</h2>
          </div>
          <div className="input-row">
            <CountInput label="Rs 100" name="notes_100" value={openingCounts.notes_100} onChange={updateOpeningCounts} />
            <CountInput label="Rs 200" name="notes_200" value={openingCounts.notes_200} onChange={updateOpeningCounts} />
            <CountInput label="Rs 500" name="notes_500" value={openingCounts.notes_500} onChange={updateOpeningCounts} />
          </div>
          <button disabled={loading} type="submit">
            Start ATM day
          </button>
        </form>

        <form className="panel action-panel" onSubmit={recommendWithdrawal}>
          <div className="panel-heading">
            <Banknote size={20} />
            <h2>Withdrawal request</h2>
          </div>
          <label className="field">
            <span>Amount</span>
            <input
              min="100"
              step="100"
              type="number"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <button disabled={loading || !inventory} type="submit">
            Recommend notes
          </button>
          {!inventory && <p className="helper">Start the ATM day before recommending withdrawals.</p>}
        </form>

        <section className="panel inventory-panel">
          <div className="panel-heading">
            <WalletCards size={20} />
            <h2>Current note stock</h2>
          </div>
          <NoteGrid counts={currentCounts} />
        </section>
      </section>

      <section className="result-layout">
        <section className="panel recommendation-panel">
          <div className="panel-heading">
            <CheckCircle2 size={20} />
            <h2>Recommended denomination</h2>
          </div>
          {recommendation ? (
            <>
              <NoteGrid
                counts={{
                  notes_100: recommendation.notes_100,
                  notes_200: recommendation.notes_200,
                  notes_500: recommendation.notes_500
                }}
              />
              <div className="risk-row">
                <span>Stockout risk</span>
                <strong>{Math.round(recommendation.riskScore * 100)}%</strong>
              </div>
              <div className="risk-bar">
                <span style={{ width: `${Math.max(4, recommendation.riskScore * 100)}%` }} />
              </div>
              <p className="helper">
                {recommendation.aiStatus === 'fallback'
                  ? 'Using local optimizer until the Python AI service is online.'
                  : 'Using Python AI forecast and optimizer.'}
              </p>
              <button disabled={loading} type="button" onClick={confirmWithdrawal}>
                Confirm dispense
              </button>
            </>
          ) : (
            <p className="empty-state">Request a withdrawal to see the balanced denomination plan.</p>
          )}
        </section>

        <section className="panel activity-panel">
          <div className="panel-heading">
            <Activity size={20} />
            <h2>Confirmed withdrawals</h2>
          </div>
          {activity.length === 0 ? (
            <p className="empty-state">No confirmed simulated withdrawals yet.</p>
          ) : (
            <div className="activity-list">
              {activity.map((item, index) => (
                <div className="activity-item" key={`${item.timestamp}-${index}`}>
                  <div>
                    <strong>Rs {Number(item.amount).toLocaleString('en-IN')}</strong>
                    <span>{item.timestamp}</span>
                  </div>
                  <span>
                    100x{item.notes.notes_100} / 200x{item.notes.notes_200} / 500x{item.notes.notes_500}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

export default App;
